<!--
  P19 NoticesPopup.vue — お知らせの一覧
  外部設計書 Ver.1.1「16_お知らせの一覧」（画面ID：NOTICES）（URL なし：ほかの画面の中から開く）
  内部設計書 Ver.1.12「P19」

  処理概要：ヘッダーのベルを押すと開くポップアップ。未入力の家族、作成した献立、健康の変化の更新、バッジ、給食の自動記録などのお知らせを表示する。（外部設計書：16 お知らせの一覧）
  呼ぶ API：なし

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く

  開き方（親の画面で）：<NoticesPopup v-if="showNoticesPopup" @close="showNoticesPopup = false" />
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
// Firestore を直接読むときは、次の2行の // を外して、使う関数を { } に書く（ガイドの「Firestore を読む」）
// import { db } from '@/services/firebaseClient.js';
// import { doc, collection, query, where, orderBy, getDoc, getDocs } from 'firebase/firestore';

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, go } = usePage();

// ---- 親の画面から受け取る値（props）と、閉じたことを親に知らせる（emit）
const props = defineProps({
});
const emit = defineEmits(['close']);

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** お知らせの一覧 に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：notices[] */
const noticeList = ref(['お知らせの一覧（見本）']);

// ---- 画面を開いたときの処理
onMounted(async () => {
  // 1. 開くときは notices を新しい順に30件監視する。0件なら 16.I01。
  // 2. 外側を押すと閉じる。
  // TODO ここで画面に出すデータを読む（読んだら ref の .value に入れると、表示が変わる）
});

// ---- ボタンを押したときの動き（関数）
/**
 * お知らせを押す
 * @param {Object} notice
 */
async function onOpenNotice(notice) {
  // 1. readBy に自分の uid を足す（arrayUnion）。
  // 2. 一覧を閉じて（emit('close')）、go(notice.link.replace('#', ''))（例：#/meal-log → /meal-log）で移動する。
  // TODO ここに書く。画面を移るときは go('/meal-log'); のように書く
}

/**
 * すべて既読にする
 */
async function onReadAll() {
  // 1. 表示中の30件のうち readBy に自分がないものを、writeBatch でまとめて arrayUnion(uid) する。
  // TODO ここに書く
}

/** 閉じる（親の画面に知らせる） */
function close() {
  emit('close');
}
</script>

<template>
  <div class="popup stack">
    <!-- 上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <!-- No.1 panelTitle：お知らせ -->
    <h2 class="card__title">お知らせ</h2>

    <!-- No.2 readAllLink：すべて既読にする -->
    <button type="button" class="btn btn-link" @click="onReadAll">すべて既読にする</button>

    <!-- No.3 noticeList：お知らせの一覧  アイコン・内容・時刻。未読は背景に色  表示するデータ：notices[] -->
    <!-- ↓ くり返し：noticeList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
    <div class="list">
      <div v-for="(row, index) in noticeList" :key="index" :class="['list-row' , { 'is-unread' : row && typeof row === 'object' && !(row.readBy || []).includes(store.user?.uid)}]"
      @click = "row && typeof row === 'object' && onOpenNotice(row)"
      >
      <template v-if = "row && typeof row === 'object'">
        <span>{{ row.icon }}</span>
        <span>{{ row.body || row.message || row.title }}</span>
        <span class = "muted">{{ row.createdAtText || row.createdAt }}</span>
      </template>
      <template v-else>{{ row }}</template>
      </div>
    </div>

    <button type="button" class="btn btn-outline btn-sm" @click="close">閉じる</button>
  </div>
</template>
