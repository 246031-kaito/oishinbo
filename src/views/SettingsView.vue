<!--
  P15 SettingsView.vue — 設定
  外部設計書 Ver.1.1「13_設定画面設計書」（画面ID：SETTINGS）・URL：#/settings
  内部設計書 Ver.1.12「P15」

  処理概要：家族管理（追加・招待リンク）、家族と食事の設定、アカウントと通知、ログアウト、アカウント削除を行う。家族管理と健康の変化の設定はホストのみ。（外部設計書：13 設定画面）
  呼ぶ API：F03 invite.js

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, reactive } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import AuthService from '@/services/authService.js';        // ログイン・会員登録
import AccountDeleteDialog from '@/views/AccountDeleteDialog.vue';// AccountDeleteDialog
// Firestore を直接読むときは、次の2行の // を外して、使う関数を { } に書く（ガイドの「Firestore を読む」）
// import { db } from '@/services/firebaseClient.js';
// import { doc, collection, query, where, orderBy, getDoc, getDocs } from 'firebase/firestore';

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, busy, submit, go } = usePage();

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 入力欄の値。テンプレートの v-model で入力欄とつながる */
const form = reactive({
  noticeToggle: true, // お知らせを表示する
  progressChartToggle: true, // 健康の変化を表示する
  includeManagedToggle: false, // 管理メンバーも健康の変化に表示する
});

/** 作った招待リンク @type {Object | null} */
const invite = ref(null);

/** 家族管理 に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：members[] */
const memberCardsList = ref(['家族管理（見本）']);

/** AccountDeleteDialog を開いているか（true にすると開く） */
const showAccountDeleteDialog = ref(false);

// ---- ボタンを押したときの動き（関数）
/**
 * 招待リンクを送る
 * @param {string} memberId
 */
async function onSendInvite(memberId) {
  // 1. submit("invite", { action: "issue", memberId })。
  // 2. https://(サイト)/#/join?c=コード を表示し、13.I01（有効期限）を出す。

  // ▼ サーバーの API「invite」を呼ぶ（送る項目は内部設計書「API入出力項目」の invite）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('invite', {
    action: 'issue',
    // memberId: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/**
 * コピー・LINEで送る
 */
async function onCopy() {
  // 1. navigator.clipboard.writeText(リンク) → 13.I02。
  // 2. LINE は https://line.me/R/msg/text/?（案内文＋リンクを encodeURIComponent）を開く。使えなければコピーと同じ。
  // TODO ここに書く
}

/**
 * コピー・LINEで送る
 */
async function onLine() {
  // 1. navigator.clipboard.writeText(リンク) → 13.I02。
  // 2. LINE は https://line.me/R/msg/text/?（案内文＋リンクを encodeURIComponent）を開く。使えなければコピーと同じ。
  // TODO ここに書く
}

/**
 * 切り替えを保存する
 * @param {string} key
 * @param {boolean} value
 */
async function onToggle(key, value) {
  // 1. お知らせを表示する → users/{uid}.settings.showNotice。
  // 2. 健康の変化を表示する・管理メンバーも表示 → households/{id}.settings（ホストのみ。セキュリティルールでも確認）。
  // TODO ここに書く
}

/**
 * 長期休みの期間
 */
async function onVacation() {
  // 1. 終了日が開始日より前なら 13.E01。
  // 2. 対象の家族の vacations に保存する（saveMember）。
  // TODO ここに書く
}

/**
 * ログアウト・アカウント削除
 */
async function onLogout() {
  // 1. confirm(13.W01) → AuthService.logout()。
  // 2. AccountDeleteDialog.open()。
  // AccountDeleteDialog を開くときは showAccountDeleteDialog.value = true; と書く（渡す値は <template> の <AccountDeleteDialog> に書く）
  // TODO ここに書く
}

/**
 * ログアウト・アカウント削除
 */
async function onDeleteAccount() {
  // 1. confirm(13.W01) → AuthService.logout()。
  // 2. AccountDeleteDialog.open()。
  // AccountDeleteDialog を開くときは showAccountDeleteDialog.value = true; と書く（渡す値は <template> の <AccountDeleteDialog> に書く）
  // TODO ここに書く
}
</script>

<template>
  <div class="page">
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.1 addMemberButton：家族を追加  ホストのみ -->
      <button type="button" class="btn btn-outline" @click="go('/member')">家族を追加</button>

      <!-- No.2 sendInviteLinkButton：招待リンクを送る  ホストのみ -->
      <!-- TODO memberId に渡す値を入れる -->
      <button type="button" class="btn btn-primary" :disabled="busy" @click="onSendInvite(null)">招待リンクを送る</button>

      <!-- No.3 memberCards：家族管理  名前・種類（ホスト・ファミリー・管理メンバー）・年齢（生年月日から計算）・目標・アレルギー・給食  表示するデータ：members[] -->
      <!-- ↓ くり返し：memberCardsList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div class="list">
        <div v-for="(row, index) in memberCardsList" :key="index" class="list-row">{{ row }}</div>
      </div>

      <!-- No.4 memberCardLink：家族のカード（›）  家族メンバー編集画面へ -->
      <!-- TODO 「家族のカード（›）」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-link">家族のカード（›）</button>

      <!-- No.5 inviteLinkBox：ゆい用の招待リンク（例：oishinbo.app/j/7QK）  有効期限（24時間）を表示  表示するデータ：invite.code -->
      <p class="muted">ゆい用の招待リンク（例：oishinbo.app/j/7QK）</p>

      <!-- No.6 lineButton：LINEで送る  LINEのアプリを開いてリンクを送る -->
      <button type="button" class="btn btn-outline" @click="onLine">LINEで送る</button>

      <!-- No.7 copyButton：⧉ コピー  リンクをコピーする -->
      <button type="button" class="btn btn-outline" @click="onCopy">⧉ コピー</button>

      <!-- No.8 vacationItem：長期休みの期間  夏休み・冬休みの開始日と終了日 -->
      <button type="button" class="btn btn-outline" @click="onVacation">長期休みの期間</button>

      <!-- No.9 schoolLunchItem：給食の自動記録 -->
      <!-- TODO 「給食の自動記録」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">給食の自動記録</button>

      <!-- No.10 allergyItem：アレルギー食材  家族ごとの設定の一覧。編集は家族メンバー編集画面 -->
      <!-- TODO 「アレルギー食材」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">アレルギー食材</button>

      <!-- No.11 profileItem：登録情報の変更  自分の家族メンバー編集画面へ -->
      <button type="button" class="btn btn-outline" @click="go('/member')">登録情報の変更</button>

      <!-- No.12 noticeToggle：お知らせを表示する  初期値：オン -->
      <label class="checkbox">
        <input id="noticeToggle" v-model="form.noticeToggle" type="checkbox" class="toggle">
        お知らせを表示する
      </label>

      <!-- No.13 progressChartToggle：健康の変化を表示する  ホストのみ。家族全員の画面に表示  初期値：オン -->
      <label class="checkbox">
        <input id="progressChartToggle" v-model="form.progressChartToggle" type="checkbox" class="toggle">
        健康の変化を表示する
      </label>

      <!-- No.14 includeManagedToggle：管理メンバーも健康の変化に表示する  ホストのみ  初期値：オフ -->
      <label class="checkbox">
        <input id="includeManagedToggle" v-model="form.includeManagedToggle" type="checkbox" class="toggle">
        管理メンバーも健康の変化に表示する
      </label>

      <!-- No.15 adminMenuItem：管理メニュー  管理者のみ表示 -->
      <button type="button" class="btn btn-outline" @click="go('/admin')">管理メニュー</button>

      <!-- No.16 logoutLink：ログアウト -->
      <button type="button" class="btn btn-link" @click="onLogout">ログアウト</button>

      <!-- No.17 deleteAccountButton：アカウントを削除  アカウント削除のダイアログを開く -->
      <button type="button" class="btn btn-outline" @click="onDeleteAccount">アカウントを削除</button>
    </section>

    <!-- AccountDeleteDialog（showAccountDeleteDialog が true のときだけ出る） -->
    <AccountDeleteDialog v-if="showAccountDeleteDialog" @close="showAccountDeleteDialog = false" />
  </div>
</template>
