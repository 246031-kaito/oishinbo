<!--
  P19 NoticesPopup.vue — お知らせの一覧
  外部設計書 Ver.1.1「16_お知らせの一覧」（画面ID：NOTICES）（URL なし：ほかの画面の中から開く）
  内部設計書 Ver.1.12「P19」

  処理概要：ヘッダーのベルを押すと開くポップアップ。未入力の家族、作成した献立、健康の変化の更新、バッジ、給食の自動記録などのお知らせを表示する。（外部設計書：16 お知らせの一覧）
  呼ぶ API：なし（Firestore を直接読み、readBy に自分の uid を足すだけ。セキュリティルールで「自分の uid を1つ足す」だけを許している）

  お知らせのデータ（households/{id}/notices/{id}）：type・text・link（例：#/home）・createdAt・readBy[]
    書くのはサーバーだけ（F04 の献立・F10 の定期処理など）。type でアイコンを変える（知らない type はベル）

  開き方（親の画面で）：<NoticesPopup v-if="showNoticesPopup" @close="showNoticesPopup = false" />
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import * as dateJst from '@shared/dateJst.js';              // 日本時間の日付
import { db } from '@/services/firebaseClient.js';
import { collection, query, orderBy, limit, doc, updateDoc, writeBatch, arrayUnion } from 'firebase/firestore';

const { message, messageType, busy, showError, showInfo, clearMessage, watchFirestore, go } = usePage();

// ---- 親の画面から受け取る値（props）と、閉じたことを親に知らせる（emit）
const emit = defineEmits(['close']);

/** 表示する件数（新しい順） */
const LIMIT = 30;

/** type ごとのアイコン（知らない type はベル） */
const ICONS = {
  menu: '🍽',       // 献立ができた（F04）
  missing: '✏️',    // 未入力の家族（F10）
  lunch: '🍱',      // 給食の自動記録（F10）
  health: '📈',     // 健康の変化の更新（F11）
  badge: '🏅',      // バッジ（F10）
  streak: '🔥',     // 連続記録（F10）
  recipe: '📝',     // レシピ・コメント（F07・F08）
};

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** お知らせの一覧。新しい順に30件。watchFirestore で監視し、閉じると自動で解除。表示するデータ：notices[] */
const noticeList = ref([]);

/** 読み込み中 */
const loading = ref(true);

/** ポップアップの要素（外側を押したかを見るため） */
const rootEl = ref(null);

/** 自分の uid */
const uid = computed(() => store.authUser?.uid ?? null);

/** 未読があるか（「すべて既読にする」を押せるか） */
const hasUnread = computed(() => noticeList.value.some((n) => n.unread));

// ---- 画面を開いたときの処理
onMounted(() => {
  // 1. 開くときは notices を新しい順に30件監視する。0件なら 16.I01。
  const hid = store.household?.id;
  if (!hid) {
    loading.value = false;
    showInfo('16.I01');
    return;
  }
  const q = query(collection(db, 'households', hid, 'notices'), orderBy('createdAt', 'desc'), limit(LIMIT));
  watchFirestore(q, (snap) => {
    noticeList.value = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        icon: ICONS[data.type] ?? '🔔',
        text: data.text ?? '',
        link: data.link ?? '',
        time: formatTime(data.createdAt),
        unread: !(data.readBy ?? []).includes(uid.value),
      };
    });
    loading.value = false;
    if (noticeList.value.length) clearMessage();
    else showInfo('16.I01');
  });

  // 2. 外側を押すと閉じる（Esc キーでも閉じる）
  document.addEventListener('click', onOutside, true);
  document.addEventListener('keydown', onKey);
});

onUnmounted(() => {
  document.removeEventListener('click', onOutside, true);
  document.removeEventListener('keydown', onKey);
});

/**
 * 外側を押したら閉じる（ベルを押したときは、親の画面が開け閉めするので何もしない）
 * @param {MouseEvent} e
 */
function onOutside(e) {
  if (!rootEl.value || rootEl.value.contains(e.target)) return;
  if (e.target.closest?.('.app-header__bell')) return;
  close();
}

/**
 * Esc キーで閉じる
 * @param {KeyboardEvent} e
 */
function onKey(e) {
  if (e.key === 'Escape') close();
}

/**
 * 時刻の表示（日本時間）。今日は「14:05」、昨日は「昨日 14:05」、それより前は「12/3 14:05」
 * @param {import('firebase/firestore').Timestamp | Date | null} ts
 * @returns {string}
 */
function formatTime(ts) {
  const ms = typeof ts?.toMillis === 'function' ? ts.toMillis() : ts ? new Date(ts).getTime() : NaN;
  if (!Number.isFinite(ms)) return '';
  const t = dateJst.toJst(new Date(ms));
  const hm = `${t.getUTCHours()}:${String(t.getUTCMinutes()).padStart(2, '0')}`;
  const day = dateJst.todayKey(new Date(ms));
  const today = dateJst.todayKey();
  if (day === today) return hm;
  if (day === dateJst.addDays(today, -1)) return `昨日 ${hm}`;
  return `${t.getUTCMonth() + 1}/${t.getUTCDate()} ${hm}`;
}

/**
 * "#/meal-log?date=2026-12-17" を { path: '/meal-log', query: { date: '2026-12-17' } } にする
 * @param {string} link
 * @returns {{ path: string, query: Object } | null}
 */
function parseLink(link) {
  const s = String(link ?? '').replace(/^#/, '');
  if (!s.startsWith('/')) return null; // ほかのサイトへのリンクは開かない
  const [path, qs = ''] = s.split('?');
  return { path, query: Object.fromEntries(new URLSearchParams(qs)) };
}

// ---- ボタンを押したときの動き（関数）
/**
 * お知らせを押す
 * @param {Object} notice
 */
async function onOpenNotice(notice) {
  // 1. readBy に自分の uid を足す（arrayUnion）。既読のものは書かない（ルールが「1つ増える」ときだけ許すため）
  if (notice.unread && uid.value) {
    try {
      await updateDoc(doc(db, 'households', store.household.id, 'notices', notice.id), { readBy: arrayUnion(uid.value) });
    } catch (e) {
      console.error(e); // 既読にできなくても、移動はする
    }
  }
  // 2. 一覧を閉じて（emit('close')）、go(notice.link.replace('#', ''))（例：#/meal-log → /meal-log）で移動する
  close();
  const to = parseLink(notice.link);
  if (to) await go(to.path, to.query);
}

/**
 * すべて既読にする
 */
async function onReadAll() {
  // 1. 表示中の30件のうち readBy に自分がないものを、writeBatch でまとめて arrayUnion(uid) する
  const unread = noticeList.value.filter((n) => n.unread);
  if (!unread.length || !uid.value) return;
  busy.value = true;
  try {
    const batch = writeBatch(db);
    for (const n of unread) {
      batch.update(doc(db, 'households', store.household.id, 'notices', n.id), { readBy: arrayUnion(uid.value) });
    }
    await batch.commit();
  } catch (e) {
    console.error(e);
    showError('E99');
  } finally {
    busy.value = false;
  }
}

/** 閉じる（親の画面に知らせる） */
function close() {
  emit('close');
}
</script>

<template>
  <div ref="rootEl" class="popup stack" role="dialog" aria-label="お知らせ">
    <div class="notices-head">
      <!-- No.1 panelTitle：お知らせ -->
      <h2 class="card__title">お知らせ</h2>
      <!-- No.2 readAllLink：すべて既読にする -->
      <button type="button" class="btn btn-link btn-sm" :disabled="busy || !hasUnread" @click="onReadAll">すべて既読にする</button>
    </div>

    <!-- 上部のメッセージ（message が空のときは出ない）。0件のときは 16.I01 -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <p v-if="loading" class="muted">読み込んでいます…</p>

    <!-- No.3 noticeList：お知らせの一覧  アイコン・内容・時刻。未読は背景に色  表示するデータ：notices[] -->
    <!-- ↓ くり返し：noticeList の数だけ並べる（v-for）。row が1件分 -->
    <ul v-else-if="noticeList.length" class="notices-list">
      <li v-for="row in noticeList" :key="row.id">
        <button type="button" :class="['notices-row', { 'is-unread': row.unread }]" @click="onOpenNotice(row)">
          <span class="notices-icon" aria-hidden="true">{{ row.icon }}</span>
          <span class="notices-text">{{ row.text }}</span>
          <span class="notices-time muted">{{ row.time }}</span>
          <span v-if="row.unread" class="visually-hidden">未読</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.notices-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.notices-head .card__title {
  margin: 0;
}
.notices-list {
  margin: 0;
  padding: 0;
  list-style: none;
}
.notices-row {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 2px 10px;
  width: 100%;
  padding: 10px 8px;
  border: 0;
  border-bottom: 1px solid var(--color-border);
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.notices-row:hover {
  background: var(--color-bg);
}
.notices-row.is-unread {
  background: var(--color-accent-light);
  font-weight: 600;
}
.notices-icon {
  grid-row: span 2;
  width: 1.5em;
  font-size: 20px;
  text-align: center;
}
.notices-time {
  font-size: 12px;
  font-weight: 400;
}
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
</style>
