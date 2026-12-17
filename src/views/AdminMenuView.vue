<!--
  P16 AdminMenuView.vue — 管理メニュー
  外部設計書 Ver.1.1「14_管理メニュー」（画面ID：ADMIN_MENU）・URL：#/admin
  内部設計書 Ver.1.12「P16」

  処理概要：通報されたレシピ・コメントを確認し、非表示にするか問題なしにする。管理者（カスタムクレーム admin）だけ。（外部設計書：14 管理メニュー）
  呼ぶ API：F08 community.js、F12 adminTask.js

  読むデータ（管理者だけ読める。セキュリティルール）
    reports/{対象}_{uid}：targetPath・reason・by・status（open・hidden・ok）・createdAt
    targetPath の先：recipes/{id}（title・authorUid・authorName?）、recipes/{id}/comments/{id}（text・authorName）
  ★ レシピには投稿した人の名前（authorName）がまだ保存されていないので、ないときは「投稿した人の ID」の先頭を出す（F07 で保存すると名前が出る）
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, computed, watch, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import * as dateJst from '@shared/dateJst.js';              // 日本時間の日付
import { text } from '@/services/messages.js';             // メッセージ ID から文を作る
import { db } from '@/services/firebaseClient.js';
import { doc, collection, query, where, orderBy, limit, getDoc } from 'firebase/firestore';

const { message, messageType, busy, showInfo, clearMessage, confirm, toast, submit, call, watchFirestore, go } = usePage();

/** タブ（外部設計書の並び） */
const TABS = [
  { key: 'open', label: '未対応' },
  { key: 'hidden', label: '非表示にしたもの' },
  { key: 'ok', label: '問題なしにしたもの' },
];

/** 1回に読む通報の数（同じ対象はまとめるので、表示はこれより少なくなる） */
const LIMIT = 200;

/** 続けて呼んでも進まないときに止める回数 */
const STALL_LIMIT = 3;

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** tab @type {"open" | "hidden" | "ok"} */
const tab = ref('open');

/** 通報の一覧（同じ対象はまとめて件数にする）。表示するデータ：reports[] */
const reportTableList = ref([]);

/** 読み込み中 */
const loading = ref(true);

/** 定期処理の直近の状態（日次7日分・月次3か月分） */
const batchRunList = ref([]);

/** 定期処理の状態を読めなかったか */
const runsError = ref(false);

/** やり直す月（yyyy-MM）と、その選択肢（先月から12か月前まで） */
const monthOptions = computed(() => {
  const today = dateJst.todayKey();
  const [y, m] = today.split('-').map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 2 - i, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  });
});
const rerunMonth = ref(monthOptions.value[0]);

/** 対象の中身の読み込み（同じ対象は1回だけ読む） */
const targetCache = new Map();

// ---- 画面を開いたときの処理
onMounted(() => {
  loadRuns();
});

/** 通報の監視（タブを変えたら読み直す） */
let stopReports = null;
watch(tab, () => load(), { immediate: true });

/**
 * 通報を読む
 */
function load() {
  // 1. reports を status == tab で新しい順に読む（同じ対象への通報は件数にまとめる）
  stopReports?.();
  loading.value = true;
  reportTableList.value = [];
  clearMessage();
  const q = query(collection(db, 'reports'), where('status', '==', tab.value), orderBy('createdAt', 'desc'), limit(LIMIT));
  const current = tab.value;
  stopReports = watchFirestore(q, async (snap) => {
    const groups = new Map();
    for (const d of snap.docs) {
      const r = d.data();
      if (!r.targetPath) continue;
      const g = groups.get(r.targetPath) ?? { targetPath: r.targetPath, count: 0, reasons: new Set(), latest: null };
      g.count += 1;
      if (r.reason) g.reasons.add(r.reason);
      g.latest ??= r.createdAt ?? null; // 新しい順なので、最初のものがいちばん新しい
      groups.set(r.targetPath, g);
    }
    const rows = await Promise.all([...groups.values()].map(async (g) => ({
      ...g,
      reasons: [...g.reasons].join('・') || '（理由なし）',
      time: formatTime(g.latest),
      ...(await describeTarget(g.targetPath)),
    })));
    if (tab.value !== current) return; // 読んでいる間にタブを変えた
    reportTableList.value = rows;
    loading.value = false;
  });
}

/**
 * 通報された対象の種類・投稿した人・内容
 * @param {string} targetPath "recipes/{id}" または "recipes/{id}/comments/{cid}"
 * @returns {Promise<{ kind: string, author: string, content: string, hidden: boolean, exists: boolean }>}
 */
async function describeTarget(targetPath) {
  if (targetCache.has(targetPath)) return targetCache.get(targetPath);
  const isComment = targetPath.includes('/comments/');
  let info = { kind: isComment ? 'コメント' : 'レシピ', author: '', content: '（削除されています）', hidden: false, exists: false };
  try {
    const snap = await getDoc(doc(db, ...targetPath.split('/')));
    if (snap.exists()) {
      const d = snap.data();
      info = {
        kind: info.kind,
        author: d.authorName || (d.authorUid ? `ID ${String(d.authorUid).slice(0, 6)}…` : ''),
        content: isComment ? (d.text ?? '') : (d.title ?? ''),
        hidden: d.hidden === true,
        exists: !d.deleted,
      };
      if (d.deleted) info.content = `${info.content}（削除されています）`;
    }
  } catch (e) {
    console.error(e);
  }
  targetCache.set(targetPath, info);
  return info;
}

/**
 * 時刻の表示（日本時間の「12/17 10:30」）
 * @param {*} ts
 * @returns {string}
 */
function formatTime(ts) {
  const ms = typeof ts?.toMillis === 'function' ? ts.toMillis() : ts ? new Date(ts).getTime() : NaN;
  if (!Number.isFinite(ms)) return '';
  const t = dateJst.toJst(new Date(ms));
  return `${t.getUTCMonth() + 1}/${t.getUTCDate()} ${t.getUTCHours()}:${String(t.getUTCMinutes()).padStart(2, '0')}`;
}

/**
 * 定期処理の直近の状態を読む
 */
async function loadRuns() {
  // 1. 画面の下の「定期処理」欄に、call("adminTask", { action: "status" }) で受け取った直近の状態（日次7日分・月次3か月分）を出す
  //    読めないとき（F12 がまだない・通信が切れた）は、画面の上には出さずに、この欄に「読み込めていません」と出す
  let result;
  try {
    result = await call('adminTask', { action: 'status' }, { showError: false });
  } catch (e) {
    console.error(e);
    runsError.value = true;
    return;
  }
  runsError.value = false;
  batchRunList.value = (result.runs ?? []).map((r) => ({
    id: r.id ?? r.date ?? r.month ?? '',
    label: runLabel(r.id ?? r.date ?? r.month ?? ''),
    status: r.status ?? '',
    errors: Array.isArray(r.errors) ? r.errors.length : Number(r.errors) || 0,
  }));
}

// ---- ボタンを押したときの動き（関数）
/**
 * 対応する
 * @param {Object} row 通報の一覧の1行
 * @param {"hide" | "ok"} decision
 */
async function onModerate(row, decision) {
  // 1. 非表示にするときは confirm(14.W01)
  if (decision === 'hide' && !(await confirm('14.W01', { '投稿・コメント': row.kind }, { danger: true }))) return;
  // 2. submit("community", { action: "moderate", targetPath, decision })
  const result = await submit('community', { action: 'moderate', targetPath: row.targetPath, decision });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // 3. 問題なしにすると、対象は表示に戻る（F08 が hidden を false にする）。一覧は監視しているので自動で変わる
  targetCache.delete(row.targetPath);
  toast(decision === 'hide' ? '非表示にしました' : '問題なしにしました');
}

/**
 * 月の集計をやり直す（定期処理の失敗のとき）
 * @param {string} month
 */
async function onRerunMonthly(month) {
  if (!month) return;
  // 2. 月を選んで「集計をやり直す」→ confirm → submit("adminTask", { action: "rerunMonthly", month })
  if (!(await confirm('14.W02', { 月: monthLabel(month) }))) return;
  let stalled = 0;
  for (;;) {
    const result = await submit('adminTask', { action: 'rerunMonthly', month });
    if (!result) return; // 失敗したとき（メッセージはもう出ている）
    // 3. remaining が0でなければ「続きを集計しています（残り◯世帯）」を出して、同じ月でもう一度呼ぶ。
    //    processed が0のまま3回続いたら止めて、次の定期起動に任せる
    if (!result.remaining) {
      showInfo('14.I03', { 月: monthLabel(month) });
      break;
    }
    stalled = result.processed ? 0 : stalled + 1;
    if (stalled >= STALL_LIMIT) {
      showInfo('14.I04', {}, 'warn');
      break;
    }
    showInfo('14.I02', { 残り: result.remaining });
  }
  await loadRuns();
}

/**
 * 定期処理の名前："monthly_2026-11" → "2026年11月（月の集計）"、"2026-12-16" → "12/16（毎日の処理）"
 * @param {string} id
 * @returns {string}
 */
function runLabel(id) {
  const m = /^monthly_(\d{4}-\d{2})$/.exec(id);
  if (m) return `${monthLabel(m[1])}（月の集計）`;
  const d = /^\d{4}-(\d{2})-(\d{2})$/.exec(id);
  if (d) return `${Number(d[1])}/${Number(d[2])}（毎日の処理）`;
  return id;
}

/**
 * "2026-11" → "2026年11月"
 * @param {string} month
 * @returns {string}
 */
function monthLabel(month) {
  const [y, m] = month.split('-');
  return `${y}年${Number(m)}月`;
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1 class="page-title">管理メニュー</h1>
    </header>
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.1 backButton：‹（戻る）  設定へ -->
      <div>
        <button type="button" class="btn btn-link" @click="go('/settings')">‹ 戻る</button>
      </div>

      <!-- No.2 statusTabs：未対応・非表示にしたもの・問題なしにしたもの  初期値：未対応 -->
      <div class="tabs" role="tablist">
        <button
          v-for="t in TABS"
          :key="t.key"
          type="button"
          role="tab"
          :aria-selected="tab === t.key"
          :class="['tab', { 'is-active': tab === t.key }]"
          @click="tab = t.key"
        >
          {{ t.label }}
        </button>
      </div>

      <p v-if="loading" class="muted">読み込んでいます…</p>
      <!-- 0件のとき（未対応は 14.I01）。上のメッセージに出すと、submit の成功で消えてしまうので、一覧の場所に出す -->
      <p v-else-if="!reportTableList.length" class="muted">{{ tab === 'open' ? text('14.I01') : 'ありません。' }}</p>

      <!-- No.3 reportTable：通報の一覧  種類・投稿した人・内容・通報の理由・通報数  表示するデータ：reports[] -->
      <!-- ↓ くり返し：reportTableList の数だけ並べる（v-for）。row が1件分 -->
      <div v-else class="list">
        <div v-for="row in reportTableList" :key="row.targetPath" class="list-row admin-row">
          <div class="admin-row__body">
            <p class="admin-row__meta">
              <span class="chip">{{ row.kind }}</span>
              <span class="muted">{{ row.author }}</span>
              <span class="muted">通報 {{ row.count }}件</span>
              <span class="muted">{{ row.time }}</span>
              <span v-if="row.hidden && tab === 'open'" class="muted">（自動で非表示中）</span>
            </p>
            <p class="admin-row__content">{{ row.content }}</p>
            <p class="muted">理由：{{ row.reasons }}</p>
          </div>
          <div class="admin-row__actions">
            <!-- No.4 hideButton：非表示にする -->
            <button v-if="tab !== 'hidden'" type="button" class="btn btn-outline btn-sm" :disabled="busy" @click="onModerate(row, 'hide')">非表示にする</button>
            <!-- No.5 okLink：問題なし -->
            <button v-if="tab !== 'ok'" type="button" class="btn btn-link btn-sm" :disabled="busy" @click="onModerate(row, 'ok')">問題なし</button>
          </div>
        </div>
      </div>
    </section>

    <!-- 定期処理の状態・月の集計のやり直し -->
    <section class="card stack">
      <h2 class="card__title">定期処理</h2>
      <p v-if="runsError" class="muted">状態を読み込めていません。</p>
      <p v-else-if="!batchRunList.length" class="muted">まだ記録がありません。</p>
      <ul v-else class="admin-runs">
        <li v-for="run in batchRunList" :key="run.id" :class="{ 'is-error': run.status !== 'done' }">
          <span>{{ run.label }}</span>
          <span>{{ run.status === 'done' ? '完了' : run.status === 'running' ? '実行中' : run.status || '未実行' }}</span>
          <span v-if="run.errors" class="muted">エラー {{ run.errors }}件</span>
        </li>
      </ul>
      <div class="admin-rerun">
        <label for="rerunMonth">集計をやり直す月</label>
        <select id="rerunMonth" v-model="rerunMonth" class="input" :disabled="busy">
          <option v-for="m in monthOptions" :key="m" :value="m">{{ monthLabel(m) }}</option>
        </select>
        <button type="button" class="btn btn-outline" :disabled="busy" @click="onRerunMonthly(rerunMonth)">集計をやり直す</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.admin-row {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  justify-content: space-between;
}
.admin-row__body {
  min-width: 0;
}
.admin-row__body p {
  margin: 2px 0;
}
.admin-row__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.admin-row__content {
  font-weight: 600;
  overflow-wrap: anywhere;
}
.admin-row__actions {
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  gap: 4px;
  align-items: flex-end;
}
.admin-runs {
  margin: 0;
  padding: 0;
  list-style: none;
}
.admin-runs li {
  display: flex;
  gap: 12px;
  padding: 4px 0;
}
.admin-runs li.is-error {
  color: var(--color-danger);
}
.admin-rerun {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}
.admin-rerun .input {
  width: auto;
}
</style>
