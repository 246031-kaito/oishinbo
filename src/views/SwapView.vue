<!--
  P08 SwapView.vue — 料理の入れ替え
  外部設計書 Ver.1.1「05_料理の入れ替え画面設計書」（画面ID：SWAP）・URL：#/swap
  内部設計書 Ver.1.12「P08」

  処理概要：選んだ料理と同じ区分で、家族の不足栄養を補いやすい料理を順に表示し、1品だけ入れ替える。AIは使わず、検索用データから画面側で選ぶ。（外部設計書：05 料理の入れ替え画面）
  呼ぶ API：F05 menuAction.js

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
import PublicData from '@/services/publicData.js';          // 公開データ（食品など）
import * as nutrition from '@shared/nutrition.js';          // 計算（画面とサーバーで同じもの）
// Firestore を直接読むときは、次の2行の // を外して、使う関数を { } に書く（ガイドの「Firestore を読む」）
// import { db } from '@/services/firebaseClient.js';
// import { doc, collection, query, where, orderBy, getDoc, getDocs } from 'firebase/firestore';

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, busy, submit, go } = usePage();

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 補完度の順 @type {Array<Object>} */
const candidates = ref([]);

/** 表示している件数 @type {number} */
const shown = ref(10);

/** 候補の料理 に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：candidates[] */
const candidateList = ref(['候補の料理（見本）']);

// ---- 画面を開いたときの処理
onMounted(async () => {
  // 1. searchIndex（全体）と households/{id}/searchIndex（世帯内）を読む。
  // 2. 同じ区分（params.cat）で、家族のアレルゲン・苦手な食材を含むものを除く。
  // 3. 直近の scores から不足している栄養素を求め、nutrition.coverage で補完度を計算して高い順に並べる。
  // TODO ここで画面に出すデータを読む（読んだら ref の .value に入れると、表示が変わる）
});

// ---- ボタンを押したときの動き（関数）
/**
 * もっと見る
 */
function onMore() {
  // 1. shown を10増やして表示し直す。
  // TODO ここに書く
}

/**
 * これにする
 * @param {string} recipeId
 */
async function onChoose(recipeId) {
  // 1. submit("menuAction", { action: "swap", date, mealType: "dinner", planIndex, 
  //    category, oldRecipeId, newRecipeId })。
  // 2. #/home へ戻る。

  // ▼ サーバーの API「menuAction」を呼ぶ（送る項目は内部設計書「API入出力項目」の menuAction）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('menuAction', {
    action: 'swap',
    // date: ,  ← 送る値を入れる
    mealType: 'dinner',
    // planIndex: ,  ← 送る値を入れる
    // category: ,  ← 送る値を入れる
    // oldRecipeId: ,  ← 送る値を入れる
    // newRecipeId: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <!-- No.2 pageTitle：主菜を入れ替える  「家族の栄養を補いやすい順です」  表示するデータ：targetCategory -->
        <h1 class="page-title">主菜を入れ替える</h1>
        <p class="page-lead">{{ targetCategoryLabel }}を入れ替える（家族の栄養を補いやすい順です）</p>
        <!-- 題名の下の説明・日付をここに書く。例：<p class="page-lead">{{ today }}</p> -->
      </div>
    </header>
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.1 backButton：‹（戻る）  ホームに戻る -->
      <button type="button" class="btn btn-outline" @click="go('/home')">‹（戻る）</button>

      <!-- No.3 focusBanner：今日は「鉄分」と「カルシウム」を意識  不足している栄養素  表示するデータ：lacking -->
      <p class="muted">今日は「鉄分」と「カルシウム」を意識</p>

      <p class="muted">{{ lackingText }}</p>

      <!-- No.4 currentDish：鮭ときのこの包み蒸し  今の料理と補える量  表示するデータ：targetDish -->
      <p class="muted">鮭ときのこの包み蒸し</p>

      <p class="muted" v-if="targetDish">{{ targetDish.title || targetDish.name }}(補完度{{ targetDish.coverage }}%)</p>

      <!-- No.5 candidateList：候補の料理  順位・写真・料理名・調理時間。最大10件  表示するデータ：candidates[] -->
      <!-- ↓ くり返し：candidateList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div class="list">
        <div v-for="(row, index) in candidateList" :key="index" class="list-row">{{ row }}
          <span v-if="row && typeof row === 'object'">
            {{ index + 1 }}位 <img v-if="row.imagePath" :src="row.imagePath" :alt="row.title" class="thumb" />
            {{ row.title }}
            <span v-if="row.coverage != null">補完度 {{ row.coverage }}%</span>
            <button type="button" class="btn btn-outline" :disabled="busy" @click="onChoose(row.id)">これにする</button>
          </span>
        </div>
      </div>

      <!-- No.6 chooseButton：これにする  候補ごと -->
      <!-- TODO recipeId に渡す値を入れる -->
      <button type="button" class="btn btn-outline" :disabled="busy" @click="onChoose(null)">これにする</button>

      <!-- No.7 moreLink：もっと見る  候補を10件ずつ追加で表示する -->
      <button type="button" class="btn btn-link" @click="onMore">もっと見る</button>
    </section>
  </div>
</template>
