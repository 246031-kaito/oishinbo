<!--
  P17 AccountDeleteDialog.vue — アカウントの削除
  外部設計書 Ver.1.1「14b_アカウント削除（ホストの引き継ぎ）」（画面ID：ACCOUNT_DELETE）（URL なし：ほかの画面の中から開く）
  内部設計書 Ver.1.12「P17」

  処理概要：アカウントを削除する前の確認。ホストは、ホストを引き継いで自分だけ削除するか、世帯ごと削除するかを選ぶ。（外部設計書：14b アカウント削除（ホストの引き継ぎ））
  呼ぶ API：F09 deleteAccount.js

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く

  開き方（親の画面で）：<AccountDeleteDialog v-if="showAccountDeleteDialog" @close="showAccountDeleteDialog = false" />
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import AuthService from '@/services/authService.js';        // ログイン・会員登録

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, busy, submit, go } = usePage();

// ---- 親の画面から受け取る値（props）と、閉じたことを親に知らせる（emit）
const props = defineProps({
});
const emit = defineEmits(['close']);

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** <dialog> の要素（ref="dialogEl" でつながる） */
const dialogEl = ref(null);

// ---- 画面を開いたときの処理
onMounted(async () => {
  dialogEl.value.showModal(); // ダイアログを出す
  // 1. ホストでファミリーがいれば、引き継ぐ人の選択と「世帯ごと削除」を出す。ホスト以外は確認だけ。
  // TODO ここで画面に出すデータを読む（読んだら ref の .value に入れると、表示が変わる）
});

// ---- ボタンを押したときの動き（関数）
/**
 * 削除する
 */
async function onDelete() {
  // 1. 引き継ぎを選んで新しいホストがいなければ 14b.E01。
  // 2. submit("deleteAccount", { mode: "transfer" | "household" | "self", newHostId 
  //    })。household は remaining が0になるまで「削除しています…」を出して続けて呼ぶ（1回は20秒以内）。
  // 3. deleted が true になったら AuthService.logout() → #/login。削除を始めたあとに E90 が返ったときも、
  //    削除が済んだものとしてログイン画面へ。

  // ▼ サーバーの API「deleteAccount」を呼ぶ（送る項目は内部設計書「API入出力項目」の deleteAccount）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('deleteAccount', {
    mode: 'transfer',  // ほかに "household" ・ "self"
    // newHostId: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/** 閉じる（親の画面に知らせる） */
function close() {
  dialogEl.value.close();
  emit('close');
}
</script>

<template>
  <!-- @cancel.prevent：Esc キーで閉じたときも close() を通す -->
  <dialog ref="dialogEl" class="dialog stack" @cancel.prevent="close">
    <!-- 上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <!-- No.1 dialogTitle：アカウントを削除する前に -->
    <h2 class="card__title">アカウントを削除する前に</h2>

    <!-- No.2 handoverOption：ホストを引き継いで、自分だけ削除する -->
    <!-- TODO 「ホストを引き継いで、自分だけ削除する」を押したときの動き（@click）を書く -->
    <button type="button" class="btn btn-outline">ホストを引き継いで、自分だけ削除する</button>

    <!-- No.3 newHostChips：新しいホスト  ファミリーアカウントから選ぶ  必須（引き継ぐとき）／ファミリーアカウントがいないときは引き継ぎを選べない -->
    <!-- TODO 「新しいホスト」を押したときの動き（@click）を書く -->
    <button type="button" class="btn btn-outline">新しいホスト</button>

    <!-- No.4 deleteHouseholdOption：世帯ごと削除する  家族全員の記録・レシピ・投稿を削除 -->
    <button type="button" class="btn btn-outline" :disabled="busy" @click="onDelete">世帯ごと削除する</button>

    <!-- No.5 warning：削除した記録は元に戻せません -->
    <p class="muted">削除した記録は元に戻せません</p>

    <!-- No.6 cancelButton：キャンセル -->
    <button type="button" class="btn btn-outline" @click="go('/settings')">キャンセル</button>

    <!-- No.7 deleteButton：引き継いで削除する  選んだ方法に合わせて文言を変える -->
    <button type="button" class="btn btn-outline" :disabled="busy" @click="onDelete">引き継いで削除する</button>
  </dialog>
</template>
