<!--
  P08 SwapView.vue — 料理の入れ替え
  外部設計書 Ver.1.1「05_料理の入れ替え画面設計書」（画面ID：SWAP）・URL：#/swap?date=yyyy-MM-dd&plan=0〜2&cat=staple|main|side|soup
  内部設計書 Ver.1.12「P08」

  処理概要：選んだ料理と同じ区分で、家族の不足栄養を補いやすい料理を順に表示し、1品だけ入れ替える。AIは使わず、検索用データから画面側で選ぶ。（外部設計書：05 料理の入れ替え画面）
  呼ぶ API：F05 menuAction.js

  ★ 候補の選び方は、献立の候補選び（L05 menuEngine.js）と同じ考え方にしてある
    ・食べる家族：世帯の家族全員（夕食の献立と同じ）
    ・除くもの：下書き・非表示・今の案にすでにある料理・家族のアレルゲン（8品目）を含むもの
      苦手な食材とアレルギーの「その他」は、材料（recipes/{id} の ingredients[].foodId）と比べる。材料が読めないレシピは除く
    ・不足量：直近7日の scores で目標の80%未満の栄養素の、足りない量（1人1日あたり・家族の平均）
      記録がまだないときは、夕食1食分（目標 × 0.4）のたんぱく質・食物繊維・カルシウム・鉄
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, computed, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import PublicData from '@/services/publicData.js';          // 公開データ（食品など）
import * as nutrition from '@shared/nutrition.js';          // 計算（画面とサーバーで同じもの）
import * as dateJst from '@shared/dateJst.js';              // 日本時間の日付
import { calcTargets } from '@shared/goals.js';             // 家族の1日の目標（members に targets がないとき）
import { db } from '@/services/firebaseClient.js';
import { doc, collection, getDoc, getDocs } from 'firebase/firestore';

const { message, messageType, busy, showError, showInfo, submit, go, params } = usePage();

/** 区分の日本語 */
const CATEGORY_LABEL = { staple: '主食', main: '主菜', side: '副菜', soup: '汁物' };

/** 栄養素の日本語 */
const NUTRIENT_LABEL = {
  energy: 'エネルギー', protein: 'たんぱく質', fat: '脂質', carbs: '炭水化物',
  fiber: '食物繊維', calcium: 'カルシウム', iron: '鉄分', salt: '食塩',
};

/** 記録がないときに「足りない」とみなす栄養素と、夕食1食分の割合（L05 と同じ） */
const DEFAULT_LACKING_KEYS = ['protein', 'fiber', 'calcium', 'iron'];
const DINNER_SHARE = 0.4;

/** 1回に足す件数 */
const PAGE_SIZE = 10;

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 補完度の順 @type {Array<Object>} */
const candidates = ref([]);

/** 表示している件数 @type {number} */
const shown = ref(PAGE_SIZE);

/** 読み込み中 */
const loading = ref(true);

/** 入れ替える日・案の番号・区分（URL の ? 以降から） */
const date = String(params.date || dateJst.todayKey());
const planIndex = Number(params.plan ?? 0);
const category = String(params.cat || 'main');

/** 今の料理 { recipeId, name, coverage } */
const targetDish = ref(null);

/** 不足量（1人1日あたり）と、足りない割合（%） */
const lacking = ref({});
const lackingRatio = ref({});

/** 候補の料理 に並べるデータ（表示している分だけ） */
const candidateList = computed(() => candidates.value.slice(0, shown.value));

/** 区分の日本語（「主菜を入れ替える」） */
const targetCategoryLabel = computed(() => CATEGORY_LABEL[category] ?? '料理');

/** 意識する栄養素（足りない割合の大きい順に2つ）：「今日は「鉄分」と「カルシウム」を意識」 */
const lackingText = computed(() => {
  const keys = Object.keys(lackingRatio.value).sort((a, b) => lackingRatio.value[b] - lackingRatio.value[a]).slice(0, 2);
  if (!keys.length) return '';
  return `今日は${keys.map((k) => `「${NUTRIENT_LABEL[k]}」`).join('と')}を意識`;
});

// ---- 画面を開いたときの処理
onMounted(async () => {
  try {
    await load();
  } catch (e) {
    console.error(e);
    showError('E99');
  } finally {
    loading.value = false;
  }
});

/**
 * 候補を作る
 */
async function load() {
  const hid = store.household?.id;
  if (!hid) return;

  // 0. 今の献立を読み、入れ替える料理（今の案の、同じ区分の料理）を決める
  const menuSnap = await getDoc(doc(db, 'households', hid, 'menus', date));
  const plan = menuSnap.data()?.plans?.[planIndex];
  const dish = plan?.dishes?.find((d) => d.category === category);
  if (!dish) {
    showError('05.E01');
    return;
  }
  const inPlan = new Set((plan.dishes ?? []).map((d) => d.recipeId));

  // 1. searchIndex（全体）と households/{id}/searchIndex（世帯内）を読む。不足量（scores）も一緒に読む
  const [publicSnap, houseSnap] = await Promise.all([
    getDocs(collection(db, 'searchIndex')),
    getDocs(collection(db, 'households', hid, 'searchIndex')),
    loadLacking(hid),
  ]);
  const byId = new Map();
  for (const d of [...publicSnap.docs, ...houseSnap.docs]) {
    const r = d.data();
    if (!r || r.draft || r.hidden || r.deleted || !r.nutrients) continue;
    byId.set(d.id, { id: d.id, ...r, time: Number(r.time) || 0 });
  }

  // 今の料理の補完度（検索用データにあれば）
  const current = byId.get(dish.recipeId);
  targetDish.value = { ...dish, title: dish.name, coverage: current ? coverageOf(current.nutrients) : null };

  // 2. 同じ区分（params.cat）で、家族のアレルゲン・苦手な食材を含むものを除く
  const { allergens, foodIds } = await avoidList();
  let list = [...byId.values()].filter((r) =>
    r.category === category && !inPlan.has(r.id) && !(r.allergens ?? []).some((a) => allergens.has(a)));
  if (foodIds.size) {
    const ingredients = await ingredientsOf(list.map((r) => r.id));
    list = list.filter((r) => {
      const ids = ingredients.get(r.id);
      return ids && !ids.some((id) => foodIds.has(id));
    });
  }

  // 3. 直近の scores から不足している栄養素を求め、nutrition.coverage で補完度を計算して高い順に並べる
  // 並べるのは丸める前の値（丸めた値で並べると、同じ % の料理の順がくずれる）。表示は整数
  for (const r of list) {
    r.coverageRaw = coverageOf(r.nutrients, false);
    r.coverage = Math.round(r.coverageRaw);
  }
  list.sort((a, b) => b.coverageRaw - a.coverageRaw || a.time - b.time);
  candidates.value = list;
  if (!list.length) showInfo('05.I01');
}

/**
 * 不足量を求める（直近7日の scores。記録がなければ夕食1食分の目安）
 * @param {string} hid
 */
async function loadLacking(hid) {
  const people = store.members
    .map((m) => ({ id: m.id, target: targetOf(m) }))
    .filter((p) => p.id && p.target);
  if (!people.length) return;

  const days = Array.from({ length: 7 }, (_, i) => dateJst.addDays(date, -(i + 1)));
  const snaps = await Promise.all(people.flatMap((p) =>
    days.map((d) => getDoc(doc(db, 'households', hid, 'scores', `${d}_${p.id}`)).catch(() => null))));
  const ratiosOf = new Map(people.map((p) => [p.id, []]));
  snaps.forEach((s, i) => {
    if (s?.exists() && s.data()?.ratios) ratiosOf.get(people[Math.floor(i / days.length)].id).push(s.data().ratios);
  });

  const hasRecord = [...ratiosOf.values()].some((list) => list.length);
  const amount = {};
  const ratio = {};
  for (const key of nutrition.NUTRIENTS) {
    if (key === 'salt') continue; // 食塩は上限だけ見る
    let sum = 0;
    let short = 0;
    for (const p of people) {
      const target = Number(p.target[key]) || 0;
      if (!target) continue;
      if (hasRecord) {
        const values = ratiosOf.get(p.id).map((r) => r[key]).filter((v) => typeof v === 'number');
        if (!values.length) continue;
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        if (avg >= 80) continue; // 80% 以上はちょうどよい
        sum += target * (100 - avg) / 100;
        short += 100 - avg;
      } else if (DEFAULT_LACKING_KEYS.includes(key)) {
        sum += target * DINNER_SHARE;
        short += DINNER_SHARE * 100;
      }
    }
    if (sum > 0) {
      amount[key] = Math.round((sum / people.length) * 10) / 10;
      ratio[key] = Math.round(short / people.length);
    }
  }
  lacking.value = amount;
  lackingRatio.value = ratio;
}

/**
 * 家族の1日の目標（members の targets、なければ K03 calcTargets）
 * @param {Object} member
 * @returns {Object|null}
 */
function targetOf(member) {
  if (member.targets) return member.targets;
  try {
    return calcTargets(member, date);
  } catch {
    return null;
  }
}

/**
 * 補完度（%）
 * @param {Object} per1
 * @param {boolean} [round] 整数にするか（省略すると整数）
 * @returns {number}
 */
function coverageOf(per1, round = true) {
  if (!per1 || !Object.keys(lacking.value).length) return 0;
  const value = Number(nutrition.coverage(per1, lacking.value)) || 0;
  return round ? Math.round(value) : value;
}

/**
 * 家族の避けるもの（アレルゲン8品目の名前・苦手な食材とその他のアレルギーの foodId）
 * @returns {Promise<{ allergens: Set<string>, foodIds: Set<string> }>}
 */
async function avoidList() {
  const allergens = new Set();
  const words = new Set();
  for (const m of store.members) {
    for (const a of m.allergens ?? []) {
      allergens.add(a);
      words.add(a);
    }
    for (const d of m.dislikes ?? []) words.add(d);
  }
  const foodIds = new Set();
  if (words.size) {
    const foods = await PublicData.get('foods');
    for (const w of words) {
      const word = String(w).trim().split(/\s+/)[0];
      if (word.length < 2) continue;
      for (const f of foods) {
        if (f.name === w || f.name.split(/\s+/)[0] === word || f.name.startsWith(word)) foodIds.add(f.id);
      }
    }
  }
  return { allergens, foodIds };
}

/**
 * レシピの材料の foodId（recipes/{id} を読む。読めないものは入れない）
 * @param {Array<string>} recipeIds
 * @returns {Promise<Map<string, Array<string>>>}
 */
async function ingredientsOf(recipeIds) {
  const result = new Map();
  const snaps = await Promise.all(recipeIds.map((id) => getDoc(doc(db, 'recipes', id)).catch(() => null)));
  for (const s of snaps) {
    const list = s?.exists() ? s.data()?.ingredients : null;
    if (Array.isArray(list)) result.set(s.id, list.map((x) => x?.foodId).filter(Boolean));
  }
  return result;
}

// ---- ボタンを押したときの動き（関数）
/**
 * もっと見る
 */
function onMore() {
  // 1. shown を10増やして表示し直す
  shown.value += PAGE_SIZE;
}

/**
 * これにする
 * @param {string} recipeId
 */
async function onChoose(recipeId) {
  if (!recipeId || !targetDish.value) return;
  // 1. submit("menuAction", { action: "swap", date, mealType: "dinner", planIndex, category, oldRecipeId, newRecipeId })
  try {
    await submit('menuAction', {
      action: 'swap',
      date,
      mealType: 'dinner',
      planIndex,
      category,
      oldRecipeId: targetDish.value.recipeId,
      newRecipeId: recipeId,
    }, { showError: false });
  } catch (e) {
    // サーバーが理由を返したとき（アレルゲンなど）はそのメッセージ、ほかは 05.E01
    showError(e?.messageId && !/^E9\d$/.test(e.messageId) ? e.messageId : '05.E01');
    return;
  }
  // 2. #/home へ戻る（新しい献立は、ホームの watch で表示される）
  go('/home');
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <!-- No.2 pageTitle：主菜を入れ替える  「家族の栄養を補いやすい順です」  表示するデータ：targetCategory -->
        <h1 class="page-title">{{ targetCategoryLabel }}を入れ替える</h1>
        <p class="page-lead">家族の栄養を補いやすい順です</p>
      </div>
    </header>
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.1 backButton：‹（戻る）  ホームに戻る -->
      <div>
        <button type="button" class="btn btn-link" @click="go('/home')">‹ 戻る</button>
      </div>

      <!-- No.3 focusBanner：今日は「鉄分」と「カルシウム」を意識  不足している栄養素  表示するデータ：lacking -->
      <p v-if="lackingText" class="swap-focus">{{ lackingText }}</p>

      <!-- No.4 currentDish：鮭ときのこの包み蒸し  今の料理と補える量  表示するデータ：targetDish -->
      <div v-if="targetDish" class="swap-current">
        <span class="muted">今の{{ targetCategoryLabel }}</span>
        <strong>{{ targetDish.title }}</strong>
        <span v-if="targetDish.coverage != null" class="muted">補完度 {{ targetDish.coverage }}%</span>
      </div>

      <p v-if="loading" class="muted">候補を探しています…</p>

      <!-- No.5 candidateList：候補の料理  順位・写真・料理名・調理時間。最大10件  表示するデータ：candidates[] -->
      <!-- ↓ くり返し：candidateList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div v-else class="list">
        <div v-for="(row, index) in candidateList" :key="row.id" class="list-row swap-row">
          <span class="swap-rank">{{ index + 1 }}位</span>
          <img v-if="row.photoUrl" :src="row.photoUrl" :alt="row.title" class="swap-thumb">
          <span v-else class="swap-thumb swap-thumb--empty" aria-hidden="true">🍽</span>
          <span class="swap-body">
            <strong>{{ row.title }}</strong>
            <span class="muted">{{ row.time }}分・補完度 {{ row.coverage }}%</span>
          </span>
          <!-- No.6 chooseButton：これにする  候補ごと -->
          <button type="button" class="btn btn-outline btn-sm" :disabled="busy" @click="onChoose(row.id)">これにする</button>
        </div>
      </div>

      <!-- No.7 moreLink：もっと見る  候補を10件ずつ追加で表示する -->
      <button v-if="!loading && candidates.length > shown" type="button" class="btn btn-link" @click="onMore">もっと見る</button>
    </section>
  </div>
</template>

<style scoped>
.swap-focus {
  margin: 0;
  padding: 8px 12px;
  border-radius: 8px;
  background: var(--color-accent-light);
  font-weight: 600;
}
.swap-current {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: baseline;
}
.swap-row {
  display: flex;
  align-items: center;
  gap: 12px;
}
.swap-rank {
  min-width: 2.5em;
  font-weight: 700;
}
.swap-thumb {
  width: 56px;
  height: 56px;
  flex-shrink: 0;
  border-radius: 8px;
  object-fit: cover;
}
.swap-thumb--empty {
  display: grid;
  place-items: center;
  background: var(--color-bg);
  font-size: 24px;
}
.swap-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}
</style>
