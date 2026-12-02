<!--
  P13 NutritionView.vue — 栄養管理
  外部設計書 Ver.1.1「10_栄養管理画面設計書」（画面ID：NUTRITION）・URL：#/nutrition
  内部設計書 Ver.1.12「P13」

  処理概要：家族全体または家族ごとに、栄養を「日ごと・月ごと」で切り替えて表示する。日ごとはレーダーチャートと今日の摂取栄養素、月ごとは6か月の栄養スコアの推移。📅のカレンダーで日（月）を選べる。（外部設計書：10 栄養管理画面）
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
import ChartView from '@/components/ChartView.vue';         // グラフ
import CalendarPopup from '@/components/CalendarPopup.vue'; // カレンダー
import * as dateJst from '@shared/dateJst.js';              // 計算（画面とサーバーで同じもの）
import * as nutrition from '@shared/nutrition.js';          // 計算（画面とサーバーで同じもの）
// Firestore を直接読むときは、次の2行の // を外して、使う関数を { } に書く（ガイドの「Firestore を読む」）
// import { db } from '@/services/firebaseClient.js';
// import { doc, collection, query, where, orderBy, getDoc, getDocs } from 'firebase/firestore';

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, go } = usePage();

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** period @type {"day" | "month"} */
const period = ref("day");

/** 日ごとは yyyy-MM-dd、月ごとは yyyy-MM（初期値：今日） @type {string} */
const date = ref(null);

/** 家族全体または1人。ファミリーは自分のみ @type {string} */
const memberId = ref("all");

/** FAMILY SCORE（78点・仮） に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：score */
const familyScoreCardList = ref(['FAMILY SCORE（78点・仮）（見本）']);

// ---- ボタンを押したときの動き（関数）
/**
 * 日ごとの栄養
 */
async function loadDay() {
  // 1. その日の meals と scores/{日付_メンバー} を読む。
  // 2. nutrition.sumDay で8項目を合計し、目標（goalHistory のその日の値）で割って％にする。
  // 3. 記録が1食以下なら 10.I01、平均値で補った日は「仮」と 10.I02。
  // 4. ChartView.radar と、8項目のバー（80〜120%を緑、外れたら赤）を描く。
  // TODO ここに書く
}

/**
 * 月ごとの推移
 */
async function loadMonth() {
  // 1. scores を月で集計した値（healthSummaries または日次の平均）を6か月分読む。
  // 2. ChartView.line で推移を描く。
  // TODO ここに書く
}

/**
 * 表示を切り替える
 */
function onPeriod() {
  // 1. 日ごと・月ごとを切り替えたら date の形を直して読み直す。
  // 2. 📅は CalendarPopup（日ごと：1か月、月ごと：12か月）。記録がない日は 10.I04。
  // TODO ここに書く
}

/**
 * 表示を切り替える
 */
function onMember() {
  // 1. 日ごと・月ごとを切り替えたら date の形を直して読み直す。
  // 2. 📅は CalendarPopup（日ごと：1か月、月ごと：12か月）。記録がない日は 10.I04。
  // TODO ここに書く
}

/**
 * 表示を切り替える
 */
function onCalendar() {
  // 1. 日ごと・月ごとを切り替えたら date の形を直して読み直す。
  // 2. 📅は CalendarPopup（日ごと：1か月、月ごと：12か月）。記録がない日は 10.I04。
  // TODO ここに書く
}

/**
 * 不足を補うレシピを探す
 */
function onFindRecipe() {
  // 1. 不足している栄養素を ?lack=iron,calcium にして #/recipes へ。
  // TODO ここに書く。画面を移るときは go('/recipes'); のように書く
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <!-- No.1 pageTitle：栄養管理 -->
        <h1 class="page-title">栄養管理</h1>
        <!-- 題名の下の説明・日付をここに書く。例：<p class="page-lead">{{ today }}</p> -->
      </div>
    </header>
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.2 dateNav：2026年10月20日  ‹ ›  日ごとは前後の日 -->
      <!-- TODO 「2026年10月20日  ‹ ›」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">2026年10月20日  ‹ ›</button>

      <!-- No.3 calendarButton：📅（カレンダー）  日付の横。押すとカレンダーを開く -->
      <button type="button" class="btn btn-outline" @click="onCalendar">📅（カレンダー）</button>

      <!-- No.4 memberChips：家族全体・ママ・パパ・けんた・ゆい  初期値：家族全体 -->
      <button type="button" class="btn btn-outline" @click="onMember">家族全体・ママ・パパ・けんた・ゆい</button>

      <!-- No.5 radarChart：今日の栄養（8項目のレーダーチャート）  エネルギー・たんぱく質・脂質・炭水化物・食物繊維・カルシウム・鉄・食塩相当量  表示するデータ：nutrients -->
      <p class="muted">今日の栄養（8項目のレーダーチャート）</p>

      <!-- No.6 familyScoreCard：FAMILY SCORE（78点・仮）  補った食事を含むときは「仮」  表示するデータ：score -->
      <!-- ↓ くり返し：familyScoreCardList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div class="list">
        <div v-for="(row, index) in familyScoreCardList" :key="index" class="list-row">{{ row }}</div>
      </div>

      <!-- No.7 commentArea：評価コメント  AIが使えないときは定型文  表示するデータ：score.comment -->
      <p class="muted">評価コメント</p>

      <!-- No.8 findRecipeButton：不足を補うレシピを探す ›  不足している栄養素で絞り込んだレシピ一覧へ -->
      <button type="button" class="btn btn-outline" @click="onFindRecipe">不足を補うレシピを探す ›</button>

      <!-- No.9 nutrientBars：今日の摂取栄養素（8項目）  バーと％。ちょうどよい範囲は80〜120%、過不足は赤  表示するデータ：nutrients -->
      <p class="muted">今日の摂取栄養素（8項目）</p>

      <!-- No.10 rangeLabel：ちょうどよい範囲（80〜120%）・過不足  表示するデータ：member.goalWidth -->
      <p class="muted">ちょうどよい範囲（80〜120%）・過不足</p>

      <!-- No.11 dailyNutrientBars：今日の摂取栄養素（8項目）  日ごとのとき。バーと％。ちょうどよい範囲は80〜120%、過不足は赤  表示するデータ：nutrients -->
      <p class="muted">今日の摂取栄養素（8項目）</p>
    </section>
  </div>
</template>
