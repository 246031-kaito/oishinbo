<!--
  P07 HomeView.vue — ホーム（今日の献立）
  外部設計書 Ver.1.1「04_ホーム画面設計書」（画面ID：HOME）・URL：#/home
  内部設計書 Ver.1.12「P07」

  処理概要：今日の夕食の3つの案（時短・節約・栄養しっかり）と、選んだ案の「今夜はこの献立はいかがですか？」を表示し、料理の入れ替え・作り直し・決定を行う。献立の状態（未作成・作成中・ほかの端末で作成中・簡易献立・上限）ごとに表示を変える。（外部設計書：04 ホーム画面・04b ホーム（状態ごとの表示））
  呼ぶ API：F04 createMenu.js、F05 menuAction.js

  この画面が読む献立（households/{世帯}/menus/{日付}）の形（データ項目定義・F04 が書く）：
    plans[]        3つの案。並びは 0 時短・1 節約・2 栄養しっかり
      .dishes[]      料理 { recipeId, category（staple 主食・main 主菜・side 副菜・soup 汁物）, name, photoUrl }
      .cookTime      調理時間（分）
      .cost          1人前の材料費（円）
      .coverage      栄養充足率（0〜100 の %）
      .fills[]       補える栄養素の名前（例：["鉄", "たんぱく質"]）
    selectedPlan   選んだ案の番号（まだなら null）
    regenerateCount 作り直した回数（0〜3）
    generating     作成中の印 { requestId, expiresAt }（作成中だけある）
    simple         簡易献立なら true
    comment        ひとこと
    breakfast・lunch  朝食・昼食の献立（あれば）{ dishes[] }
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import * as dateJst from '@shared/dateJst.js';              // 日本時間の日付
import { text } from '@/services/messages.js';             // メッセージの文（未入力の注意に出す）
import { db } from '@/services/firebaseClient.js';
import { doc, collection, query, where, getDocs } from 'firebase/firestore';

const { message, messageType, busy, showError, clearMessage, confirm, submit, watchFirestore, go } = usePage();

// ---- 決まった値
/** 1日の作り直しの上限 */
const REGEN_LIMIT = 3;
/** 作成中の印の期限を過ぎても、作成中として扱う時間（端末の時計のずれ） */
const CLOCK_SKEW_MS = 30000;
/** 案の名前と色（並びは F04 が返す順：時短・節約・栄養しっかり） */
const PLAN_TYPES = [
  { label: '時短', tag: 'tag--quick', bar: 'progress__bar--quick' },
  { label: '節約', tag: 'tag--save', bar: 'progress__bar--save' },
  { label: '栄養しっかり', tag: 'tag--health', bar: '' },
];
/** 料理の区分の表示名と並び順 */
const CATEGORY = { staple: '主食', main: '主菜', side: '副菜', soup: '汁物' };
const CATEGORY_ORDER = ['staple', 'main', 'side', 'soup'];
/** 食事の表示名 */
const MEAL_LABEL = { breakfast: '朝食', lunch: '昼食' };

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** households/{id}/menus/{今日} @type {import('vue').Ref<Object|null>} */
const menu = ref(null);

/** おすすめに出している案 */
const planIndex = ref(0);

/** 未入力の家族と食事（例：[{ name: 'けんた', meal: '昼食' }]） */
const missing = ref([]);

/** 自分が送った献立作成の受付番号（状態2と3の区別） @type {import('vue').Ref<string|null>} */
const requestId = ref(null);

/** 「作る」を押してから、サーバーの作成中の印が届くまで（この端末で作成中として出す） */
const sending = ref(false);

/** 今の時刻（作成中の印の期限を見るため、10秒ごとに進める） */
const now = ref(Date.now());
let timer = null;

/** 今日（"yyyy-MM-dd"） */
const today = dateJst.todayKey();

/** 画面の上に出す日付（例：12月5日（土）） */
const todayLabel = (() => {
  const [y, m, d] = today.split('-').map(Number);
  const week = '日月火水木金土'[new Date(y, m - 1, d).getDay()];
  return `${m}月${d}日（${week}）`;
})();

/** ホストか（ホスト以外には操作のボタンを出さない） */
const isHost = computed(() => store.isHost);

/** 3つの案 */
const plans = computed(() => menu.value?.plans ?? []);

/** おすすめに出している案（料理は主食・主菜・副菜・汁物の順に並べる） */
const currentPlan = computed(() => plans.value[planIndex.value] ?? null);
const currentDishes = computed(() => sortDishes(currentPlan.value?.dishes));

/** 作り直しの残り回数 */
const regenLeft = computed(() => Math.max(0, REGEN_LIMIT - (menu.value?.regenerateCount ?? 0)));

/** 献立が決まっているか */
const decided = computed(() => menu.value?.selectedPlan !== null && menu.value?.selectedPlan !== undefined);

/** 献立の状態（04b）。テンプレートの v-if で出し分ける */
const status = computed(() => state());

// ---- 画面を開いたときの処理
onMounted(async () => {
  const hid = store.household?.id;
  if (!hid) return;
  timer = setInterval(() => { now.value = Date.now(); }, 10000);

  // 1. watchFirestore(menus/{今日}) で menu を最新にし、変わったら自動で表示する（ほかの端末で作った献立も出る）
  watchFirestore(doc(db, 'households', hid, 'menus', today), (snap) => {
    const before = menu.value;
    menu.value = snap.exists() ? snap.data() : null;
    // 作成中の印が消えたら、この端末の「作成中」も終わり
    if (menu.value?.generating === undefined || menu.value?.generating === null) sending.value = false;
    // 作成中だったのに、印が消えても案がない → 作れなかった（04.E01）
    if (isGeneratingMark(before?.generating) && !menu.value?.generating && !(menu.value?.plans?.length)) showError('04.E01');
    // 決まった献立があれば、その案をおすすめに出す
    if (decided.value) planIndex.value = menu.value.selectedPlan;
    if (planIndex.value >= plans.value.length) planIndex.value = 0;
  });

  // 2. 今日の meals を読み、朝食・昼食が未入力の家族を missing にする
  try {
    const snap = await getDocs(query(collection(db, 'households', hid, 'meals'), where('date', '==', today)));
    const done = new Set(snap.docs.map((d) => `${d.get('memberId')}_${d.get('mealType')}`));
    const meals = mealsToCheck();
    missing.value = store.members
      .filter((m) => !m.leftAt)
      .flatMap((m) => meals.filter((meal) => !done.has(`${m.id}_${meal}`)).map((meal) => ({ name: m.displayName, meal: MEAL_LABEL[meal] })));
  } catch {
    missing.value = []; // 読めなくても献立の表示は続ける
  }
});

onUnmounted(() => clearInterval(timer));

// ---- 関数
/**
 * 献立の状態を判定する（04b）
 * @returns {number} 1 未作成・2 この端末で作成中・3 ほかの端末で作成中・4 簡易・5 案を選ぶ前・6 作り直しの上限・7 献立が決まった
 */
function state() {
  // 2. 作成中の印があり、期限（＋30秒）より前なら作成中。受付番号が自分のものなら 2、違えば 3
  const generating = menu.value?.generating;
  if (isGeneratingMark(generating)) return generating.requestId && generating.requestId === requestId.value ? 2 : 3;
  if (sending.value) return 2;
  // 1. menu がない・案がない → 1（未作成）
  if (!plans.value.length) return 1;
  // 3. simple が true → 4（簡易）
  if (menu.value.simple) return 4;
  // 4. selectedPlan がある → 献立が決まった
  if (decided.value) return 7;
  // 5. regenerateCount ≥ 3 → 作り直しの上限（6）。それ以外は案を選ぶ前（5）
  return regenLeft.value <= 0 ? 6 : 5;
}

/** 作成中の印が、まだ有効か（期限を過ぎても30秒は作成中として扱い、それより後の印は無視する） */
function isGeneratingMark(generating) {
  if (!generating) return false;
  const expires = generating.expiresAt?.toMillis?.() ?? Number(new Date(generating.expiresAt));
  return Number.isFinite(expires) && expires + CLOCK_SKEW_MS > now.value;
}

/**
 * 献立を作る
 * @param {"dinner" | "lunch" | "breakfast"} type
 */
async function onCreate(type) {
  clearMessage();
  // 1. 作成中の表示（04b 状態2）にする
  sending.value = true;
  // 2. submit("createMenu", { date, mealType, mode: "create" }, { onRequestId })。結果は watch で届く
  //    （時間切れでも、サーバーが書き終われば watch で表示される）
  const result = await submit('createMenu', { date: today, mealType: type, mode: 'create' }, {
    onRequestId: (id) => { requestId.value = id; },
  });
  // 失敗したとき（メッセージはもう出ている）は状態1に戻す。成功したときも、表示は watch で変わる
  if (!result) sending.value = false;
}

/**
 * 案のカードを押す
 * @param {number} index
 */
function onPlanCard(index) {
  // 1. planIndex を変えて、おすすめの表示だけを描き直す（通信しない）
  planIndex.value = index;
}

/**
 * この献立にする
 */
async function onSelectPlan() {
  clearMessage();
  // 1. submit("menuAction", { action: "select", date, mealType: "dinner", planIndex })
  await submit('menuAction', { action: 'select', date: today, mealType: 'dinner', planIndex: planIndex.value });
  // 成功すると selectedPlan が書かれ、watch で「決まった」表示になる
}

/**
 * 別の献立にする
 */
async function onRegenerate() {
  clearMessage();
  // 1. regenerateCount ≥ 3 なら 04.W02 を出して終わる
  if (regenLeft.value <= 0) {
    showError('04.W02');
    return;
  }
  // 2. confirm(04.W01, { 回数 })
  if (!(await confirm('04.W01', { 回数: regenLeft.value }))) return;
  // 3. submit("createMenu", { date, mealType: "dinner", mode: "regenerate" }, { onRequestId })
  sending.value = true;
  const result = await submit('createMenu', { date: today, mealType: 'dinner', mode: 'regenerate' }, {
    onRequestId: (id) => { requestId.value = id; },
  });
  if (!result) sending.value = false;
}

/** ⇄ 入れ替え → #/swap?date&plan&cat */
function onSwap(dish) {
  go('/swap', { date: today, plan: String(planIndex.value), cat: dish.category });
}

/** 自分で選ぶ → #/recipes */
function onChooseSelf() {
  go('/recipes');
}

/** 料理名 → #/recipe?id */
function onDish(dish) {
  if (dish?.recipeId) go('/recipe', { id: dish.recipeId });
}

/** 料理を主食・主菜・副菜・汁物の順に並べる */
function sortDishes(dishes) {
  return [...(dishes ?? [])].sort((a, b) => rank(a.category) - rank(b.category));
}
function rank(category) {
  const i = CATEGORY_ORDER.indexOf(category);
  return i < 0 ? 99 : i;
}

/** 区分の表示名（日本語で入っていればそのまま） */
function categoryLabel(category) {
  return CATEGORY[category] ?? category ?? '';
}

/** 案のカードに出す、主菜と主食・汁物の名前 */
function planSummary(plan) {
  const dishes = sortDishes(plan?.dishes);
  const main = dishes.find((d) => d.category === 'main')?.name ?? '';
  const others = dishes.filter((d) => d.category === 'staple' || d.category === 'soup').map((d) => d.name).join('・');
  return { main, others };
}

/** 栄養充足率（%）。0〜100 におさめる */
function coverage(plan) {
  const value = Number(plan?.coverage ?? 0);
  return Math.max(0, Math.min(100, Math.round(value <= 1 && value > 0 ? value * 100 : value)));
}

/** 今の時間に、入力が済んでいるはずの食事（朝食は10時から、昼食は14時から確かめる） */
function mealsToCheck() {
  const hour = new Date(Date.now() + 9 * 3600 * 1000).getUTCHours(); // 日本時間の「時」
  return [...(hour >= 10 ? ['breakfast'] : []), ...(hour >= 14 ? ['lunch'] : [])];
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <!-- No.1 pageTitle：今日の献立  日付と「夕食は家で◯人」 -->
        <h1 class="page-title">今日の献立</h1>
        <p class="page-lead">{{ todayLabel }}・夕食は家で{{ store.members.filter((m) => !m.leftAt).length }}人</p>
      </div>
      <!-- No.2 createLunchButton：昼食の献立を作る ›  ホストのみ -->
      <button v-if="isHost" type="button" class="btn btn-ghost" :disabled="busy || status === 2" @click="onCreate('lunch')">昼食の献立を作る ›</button>
    </header>

    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>

    <!-- No.3 missingMealWarning：未入力の家族がいるときだけ。押すと食事記録へ -->
    <p v-for="(m, i) in missing.slice(0, 3)" :key="i" class="message message--warn card--clickable" role="button" @click="go('/meal-log')">
      {{ text('04.I01', { 名前: m.name, 食事: m.meal }) }}
    </p>

    <!-- ===== 状態1：献立がまだない ===== -->
    <section v-if="status === 1" class="card stack text-center">
      <p class="muted">今日の夕食の献立はまだありません</p>
      <p v-if="missing.length" class="muted">未入力：{{ missing.map((m) => `${m.name}（${m.meal}）`).join('、') }}</p>
      <button v-if="isHost" type="button" class="btn btn-primary" :disabled="busy" @click="onCreate('dinner')">夕食の献立を作る</button>
      <p v-else class="muted">ホストが献立を作ると、ここに表示されます</p>
    </section>

    <!-- ===== 状態2・3：作成中 ===== -->
    <section v-else-if="status === 2 || status === 3" class="card stack text-center">
      <p class="loading">{{ status === 2 ? '献立を作成しています…（20秒ほどかかります）' : 'ほかの端末で献立を作成中です' }}</p>
      <p v-if="status === 3" class="muted">作成が終わると、同じ献立を自動で表示します</p>
    </section>

    <!-- ===== 状態4〜7：案がある ===== -->
    <template v-else>
      <p v-if="status === 4" class="message message--info">現在は簡易提案を表示しています</p>
      <p v-if="menu?.comment" class="muted">{{ menu.comment }}</p>

      <!-- No.4 planCard：時短・節約・栄養しっかり。押すと下の「おすすめ」に表示 -->
      <div class="plan-grid">
        <div
          v-for="(plan, index) in plans"
          :key="index"
          :class="['card', 'card--clickable', 'stack-sm', { 'card--selected': index === planIndex }]"
          role="button"
          @click="onPlanCard(index)"
        >
          <p class="row-between">
            <span :class="['tag', PLAN_TYPES[index]?.tag]">{{ PLAN_TYPES[index]?.label ?? `案${index + 1}` }}</span>
            <span v-if="decided && index === menu.selectedPlan" class="tag tag--accent">決定</span>
          </p>
          <p class="muted">
            <template v-if="plan.cookTime">{{ plan.cookTime }}分</template>
            <template v-if="plan.cost">・1人前 {{ plan.cost }}円</template>
          </p>
          <p class="bold">{{ planSummary(plan).main }}</p>
          <p class="muted">{{ planSummary(plan).others }}</p>
          <div class="progress" :aria-label="`栄養充足率 ${coverage(plan)}%`">
            <div :class="['progress__bar', PLAN_TYPES[index]?.bar]" :style="{ width: `${coverage(plan)}%` }" />
          </div>
          <p class="muted text-right">栄養充足率 {{ coverage(plan) }}%</p>
        </div>
      </div>

      <!-- No.5 recommendedPanel：おすすめ  今夜はこの献立はいかがですか？ -->
      <section v-if="currentPlan" class="card stack">
        <p class="eyebrow">{{ decided ? '今夜の献立' : 'おすすめ' }}</p>
        <h2 class="card__title">{{ decided ? 'この献立に決まりました' : '今夜はこの献立はいかがですか？' }}</h2>
        <p v-if="currentPlan.fills?.length" class="muted">家族に足りない「{{ currentPlan.fills.join('」と「') }}」を補えます</p>

        <!-- No.6 dishRow：主食・主菜・副菜（写真・料理名）。押すとレシピ詳細へ -->
        <div class="list">
          <div v-for="dish in currentDishes" :key="`${dish.category}_${dish.recipeId}`" class="list-row row-between">
            <div class="row card--clickable" role="button" @click="onDish(dish)">
              <img v-if="dish.photoUrl" :src="dish.photoUrl" alt="" class="thumb">
              <div v-else class="thumb" />
              <div>
                <p class="muted">{{ categoryLabel(dish.category) }}</p>
                <p class="bold">{{ dish.name }}</p>
              </div>
            </div>
            <!-- No.7 swapButton：⇄ 入れ替え（ホストのみ） -->
            <button v-if="isHost" type="button" class="btn btn-outline btn-sm" @click="onSwap(dish)">⇄ 入れ替え</button>
          </div>
        </div>

        <!-- 操作のボタン（ホストのみ） -->
        <div v-if="isHost" class="row-between">
          <div class="row">
            <!-- No.8 regenerateButton：別の献立にする（残り◯回）。0回になったら押せない（状態6） -->
            <button type="button" class="btn btn-outline" :disabled="busy || regenLeft <= 0" @click="onRegenerate">別の献立にする（残り{{ regenLeft }}回）</button>
            <!-- No.9 chooseSelfButton：自分で選ぶ -->
            <button type="button" class="btn btn-ghost" @click="onChooseSelf">自分で選ぶ</button>
          </div>
          <!-- No.10 selectPlanButton：この献立にする -->
          <button v-if="!decided || planIndex !== menu.selectedPlan" type="button" class="btn btn-primary" :disabled="busy" @click="onSelectPlan">この献立にする</button>
        </div>
        <!-- 状態6：作り直しの上限 -->
        <p v-if="isHost && status === 6" class="muted">今日の作り直しは3回までです</p>
      </section>
    </template>

    <!-- 状態5：朝食の献立がない（前日に夕食の献立を作らなかった）とき。ホストのみ -->
    <section v-if="isHost && status !== 2 && status !== 3 && !menu?.breakfast" class="card row-between">
      <p class="muted">今日の朝食の献立はありません</p>
      <button type="button" class="btn btn-outline btn-sm" :disabled="busy" @click="onCreate('breakfast')">朝食の献立を作る</button>
    </section>
  </div>
</template>

<style scoped>
/* 3つの案のカードを横に並べる（せまい画面では縦） */
.plan-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: var(--space-3);
}
</style>