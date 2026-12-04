<!--
  P05 SignUpDoneView.vue — 会員登録の完了（STEP3）
  外部設計書 Ver.1.1「02b_会員登録の完了画面」（画面ID：SIGN_UP_DONE）・URL：#/signup/done
  内部設計書 Ver.1.12「P05」

  処理概要：登録した家族を確認し、家族を招待するかホームへ進む。（外部設計書：02b 会員登録の完了画面）
  呼ぶ API：なし

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, go } = usePage();

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 登録した家族 に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：members[] */
const memberList = ref(['登録した家族（見本）']);

// ---- ボタンを押したときの動き（関数）
</script>

<template>
  <!--
    表示の決まり（内部設計書の render の処理内容）：
      1. store.members を並べる。ファミリーには「招待リンクを送って参加してもらう」を出す。
      2. 確認メールを送ったこと（02b.I01）を出す。Google で登録した人（emailVerified が true）には出さない。
    「再表示する」は書かなくてよい（データを変えると、自動で表示が変わる）
  -->
  <div class="page">
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.1 stepIndicator：1 あなたの情報・2 家族の登録・3 完了  3つとも緑 -->
      <p class="muted">1 あなたの情報・2 家族の登録・3 完了</p>

      <!-- No.2 doneTitle：田中家の登録が完了しました  表示するデータ：household.name -->
      <h2 class="card__title">田中家の登録が完了しました</h2>

      <!-- No.3 memberList：登録した家族  名前と種類。ファミリーには「招待コードを送って参加してもらう」  表示するデータ：members[] -->
      <!-- ↓ くり返し：memberList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div class="list">
        <div v-for="(row, index) in memberList" :key="index" class="list-row">{{ row }}</div>
      </div>

      <!-- No.4 verifyNote：確認メールを送りました  表示するデータ：email -->
      <p class="muted">確認メールを送りました</p>

      <!-- No.5 inviteButton：家族を招待する  設定画面（招待コードの発行）へ -->
      <button type="button" class="btn btn-outline" @click="go('/settings')">家族を招待する</button>

      <!-- No.6 homeButton：ホームへ進む  確認メールで確認が認証されるとボタンが押せるようになる -->
      <button type="button" class="btn btn-outline" @click="go('/home')">ホームへ進む</button>
    </section>
  </div>
</template>
