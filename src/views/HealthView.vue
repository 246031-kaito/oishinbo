<!--
  P14 HealthView.vue — わが家の健康の変化・バッジ
  外部設計書 Ver.1.1「12_わが家の健康の変化・バッジ画面設計書」（画面ID：REWARDS）・URL：#/health
  内部設計書 Ver.1.12「P14」

  処理概要：アプリを使い始めてからの食事の変化、研究データにあてはめた病気のリスクの目安、家族がとった栄養の合計、家族ごとの変化、集めたバッジを表示する。計算は月1回の集計（monthlyHealth）で済ませ、画面は読むだけにする。（外部設計書：12 わが家の健康の変化・バッジ画面）
  呼ぶ API：なし

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import * as healthRisk from '@shared/healthRisk.js';        // 計算（画面とサーバーで同じもの）
// Firestore を直接読むときは、次の2行の // を外して、使う関数を { } に書く（ガイドの「Firestore を読む」）
// import { db } from '@/services/firebaseClient.js';
// import { doc, collection, query, where, orderBy, getDoc, getDocs } from 'firebase/firestore';

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType } = usePage();

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** households/{id}/healthSummaries/latest @type {Object} */
const summary = ref(null);

/** achievements @type {Object} */
const achievements = ref(null);

/** 食事の変化（家族の大人・1人1日あたりの平均） に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：scores */
const changeCardsList = ref(['食事の変化（家族の大人・1人1日あたりの平均）（見本）']);

// ---- 画面を開いたときの処理
onMounted(async () => {
  // 1. healthSummaries/latest と achievements を読む。
  // 2. 使い始めて1か月たっていなければ 12.I01 を出し、バッジだけ表示する。
  // 3. household.settings.showProgress が false なら変化の部分を隠す（12 設定）。
  // TODO ここで画面に出すデータを読む（読んだら ref の .value に入れると、表示が変わる）
});

// ---- ボタンを押したときの動き（関数）
/**
 * 根拠を見る
 * @param {string} sourceId
 */
function onSource(sourceId) {
  // 1. healthRisk.SOURCES の研究名・内容・推定のしかたを Dialog.sheet で出す。
  // TODO ここに書く
}
</script>

<template>
  <!--
    表示の決まり（内部設計書の render の処理内容）：
      1. 食事の変化（使い始めた月 → 今月）のカード。
      2. 病気のリスクの目安：healthRisk.estimate(summary.changes) の結果を、注意書き（12.I02）と一緒に出す。大人のみ。
      3. 合計（キャベツ◯玉分など）、家族ごとの表、バッジ（取得はカラー、未取得はグレー）。
    「再表示する」は書かなくてよい（データを変えると、自動で表示が変わる）
  -->
  <div class="page">
    <header class="page-header">
      <div>
        <!-- No.1 pageTitle：わが家の健康の変化・バッジ  「アプリを使い始めてからの食事の変化と、研究データからみた健康への目安です」 -->
        <h1 class="page-title">わが家の健康の変化・バッジ</h1>
        <!-- 題名の下の説明・日付をここに書く。例：<p class="page-lead">{{ today }}</p> -->
      </div>
    </header>
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.2 periodTag：使い始めて4か月（7月〜10月）  使い始めた月から今月まで  表示するデータ：household.createdAt -->
      <p class="muted">使い始めて4か月（7月〜10月）</p>

      <!-- No.3 changeCards：食事の変化（家族の大人・1人1日あたりの平均）  家族の大人の1人1日あたりの平均。使い始めた月と今月の値、差  表示するデータ：scores -->
      <!-- ↓ くり返し：changeCardsList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div class="list">
        <div v-for="(row, index) in changeCardsList" :key="index" class="list-row">{{ row }}</div>
      </div>

      <!-- No.4 riskList：病気のリスクの目安  脳卒中・心臓病・2型糖尿病・大腸がん・高血圧。大人のみ。バーと推定値  表示するデータ：scores -->
      <p class="muted">病気のリスクの目安</p>

      <!-- No.5 sourceLink：根拠：Aune 2017 など ›  押すと研究の名前と内容を表示 -->
      <!-- TODO sourceId に渡す値を入れる -->
      <button type="button" class="btn btn-link" @click="onSource(null)">根拠：Aune 2017 など ›</button>

      <!-- No.6 riskNote：ⓘ 研究にもとづく目安で、病気のなりやすさを診断するものではありません -->
      <p class="muted">ⓘ 研究にもとづく目安で、病気のなりやすさを診断するものではありません</p>

      <!-- No.7 familyTable：家族ごとの変化（7月 → 10月）  野菜・食塩・食物繊維の1日の平均。子どもは成長に合わせた目標で比べる  表示するデータ：scores -->
      <table class="table">
        <tr><th>家族ごとの変化（7月 → 10月）</th></tr>
      </table>

      <!-- No.8 badgeList：集めたバッジ 6 / 12  取得済みはカラー、未取得はグレーで「あと少し」  表示するデータ：achievements.badges -->
      <p class="muted">集めたバッジ 6 / 12</p>
    </section>
  </div>
</template>
