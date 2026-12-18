<!--
  P09 RecipesView.vue — レシピ一覧・検索
  外部設計書 Ver.1.1「06_レシピ一覧画面設計書」（画面ID：RECIPES）・URL：#/recipes
  内部設計書 Ver.1.12「P09」

  処理概要：家族の不足を補える順にレシピを表示する。料理区分・条件を押すとチェックボックスが開き、画面側で絞り込む。検索したときは写真・説明・投稿者・調理時間がわかる1列の一覧に切り替える。（外部設計書：06 レシピ一覧画面）
  呼ぶ API：F05 menuAction.js

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, reactive, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import * as nutrition from '@shared/nutrition.js';          // 計算（画面とサーバーで同じもの）
import FormField from '@/components/FormField.vue';         // 入力欄の枠（見出し・エラー）
import { useAddToMenu } from '@/composables/useAddToMenu.js'; // 「献立に追加」（F05 menuAction の addToMenu）
// Firestore を直接読むときは、次の2行の // を外して、使う関数を { } に書く（ガイドの「Firestore を読む」）
// import { db } from '@/services/firebaseClient.js';
// import { doc, collection, query, where, orderBy, getDoc, getDocs } from 'firebase/firestore';

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, errors, busy, submit, confirm, toast, go } = usePage();
const { addToMenu } = useAddToMenu({ submit, confirm, toast, go });

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 入力欄の値。テンプレートの v-model で入力欄とつながる */
const form = reactive({
  keywordField: '', // ⌕ 料理名・食材で検索
  categoryFilter: [], // 料理区分（指定なし）（選んだものの配列）
  conditionFilter: [], // 条件（指定なし）（選んだものの配列）
});

/** 検索用データ（アレルゲンを除いたもの） @type {Array<Object>} */
const index = ref([]);

/** filter @type {Object} */
const filter = ref({ tab: "recommend", keyword: "", categories: [], conditions: [] });

/** 15分以内・節約・野菜たっぷり・作り置き・和食・洋食・中華・補える栄養素（鉄・カルシウム・たんぱく質・食物繊維） @type {Object} */
const CONDITIONS = null;

/** おすすめ・みんなのレシピ・♥ お気に入り のうち、選んでいるタブの番号（0 から） */
const listTabsIndex = ref(0);

/** 検索履歴 に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：searchHistory[] */
const searchHistoryLinkList = ref(['検索履歴（見本）']);

/** おすすめレシピ に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：recipes[] */
const recipeCardList = ref(['おすすめレシピ（見本）']);

/** 検索結果のレシピ に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：recipes[] */
const resultCardList = ref(['検索結果のレシピ（見本）']);

// ---- 画面を開いたときの処理
onMounted(async () => {
  // 1. searchIndex と households/{id}/searchIndex を読み、家族のアレルゲンを含むものを除く。
  // 2. 補完度（nutrition.coverage）を足して高い順に並べる。
  // 3. users/{uid}/favorites を読む。
  // TODO ここで画面に出すデータを読む（読んだら ref の .value に入れると、表示が変わる）
});

// ---- ボタンを押したときの動き（関数）
/**
 * チェックボックスを開く
 * @param {"category" | "condition"} kind
 */
function openFilter(kind) {
  // 1. 行の下にチェックボックスの一覧を開く（もう一度押すと閉じる）。
  // TODO ここに書く
}

/**
 * 絞り込む（通信しない）
 */
function apply() {
  // 1. タブ・区分（OR）・条件（AND）・キーワード（料理名と材料名の部分一致）で index を絞る。
  // 2. 行に選んだ項目（例：主菜・15分以内）を表示する。
  // 3. 0件なら 06.I01、お気に入りが0件なら 06.I02。
  // TODO ここに書く
}

/**
 * 検索する
 */
async function onSearch() {
  // 1. apply() のあと、検索結果の表示（1列のカード・件数）に切り替える。
  // 2. users/{uid}.searchHistory の先頭に足す（10件まで、同じ語は1つ）。
  // TODO ここに書く
}

/**
 * お気に入り
 * @param {string} recipeId
 */
async function onFavorite(recipeId) {
  // 1. users/{uid}/favorites/{recipeId} を作る・消す。
  // TODO ここに書く
}

/**
 * ＋献立に追加（ホスト）
 * @param {{ id: string, category: string, title?: string }} recipe 検索用データの1件（searchIndex に id を足したもの）
 */
async function onAddToMenu(recipe) {
  // 1. 今日の夕食の同じ区分の料理と入れ替える（あれば 07.W02 で確認）。submit("menuAction", { action: "addToMenu", 
  //    date: 今日, mealType: "dinner", category, newRecipeId })。
  // 2. 06.I03 を出して #/home へ。
  // ▼ 中身は共通部品 useAddToMenu（レシピ詳細と同じ動き）
  await addToMenu(recipe);
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <!-- No.1 pageTitle：レシピを探す  「家族にぴったりの一皿を見つけよう」 -->
        <h1 class="page-title">レシピを探す</h1>
        <!-- 題名の下の説明・日付をここに書く。例：<p class="page-lead">{{ today }}</p> -->
      </div>
    </header>
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.2 listTabs：おすすめ・みんなのレシピ・♥ お気に入り  みんなのレシピは投稿されたレシピの一覧  初期値：おすすめ -->
      <div class="tabs" role="tablist">
        <button
          v-for="(tab, i) in ['おすすめ', 'みんなのレシピ', '♥ お気に入り']"
          :key="i"
          type="button"
          :class="['tab', { 'is-active': listTabsIndex === i }]"
          @click="listTabsIndex = i"
        >
          {{ tab }}
        </button>
      </div>

      <!-- No.3 keywordField：⌕ 料理名・食材で検索  部分一致  0〜50文字 -->
      <FormField label="⌕ 料理名・食材で検索" for-id="keywordField" :error="errors.keywordField">
        <input id="keywordField" v-model="form.keywordField" type="search" class="input" maxlength="50">
      </FormField>

      <!-- No.4 searchButton：検索 -->
      <button type="button" class="btn btn-outline" @click="onSearch">検索</button>

      <!-- No.5 searchHistoryLink：検索履歴  押すと最近の検索語（10件）を表示 -->
      <!-- ↓ くり返し：searchHistoryLinkList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div
        v-for="(row, index) in searchHistoryLinkList"
        :key="index"
        class="card card--clickable"
        @click="onSearch"
      >
        {{ row }}
      </div>

      <!-- No.6 categoryFilter：料理区分（指定なし）  押すとチェックボックス（主食・主菜・副菜・汁物・その他）を表示。複数選べる  初期値：指定なし／複数選択 -->
      <details class="stack-sm">
        <summary class="btn btn-outline btn-sm">料理区分（指定なし）</summary>
        <div class="row">
          <label class="checkbox"><input v-model="form.categoryFilter" type="checkbox" value="主食" @change="openFilter('category')"> 主食</label>
          <label class="checkbox"><input v-model="form.categoryFilter" type="checkbox" value="主菜" @change="openFilter('category')"> 主菜</label>
          <label class="checkbox"><input v-model="form.categoryFilter" type="checkbox" value="副菜" @change="openFilter('category')"> 副菜</label>
          <label class="checkbox"><input v-model="form.categoryFilter" type="checkbox" value="汁物" @change="openFilter('category')"> 汁物</label>
          <label class="checkbox"><input v-model="form.categoryFilter" type="checkbox" value="その他" @change="openFilter('category')"> その他</label>
        </div>
      </details>

      <!-- No.7 conditionFilter：条件（指定なし）  押すとチェックボックス（15分以内・節約・野菜たっぷり・作り置き・和食・洋食・中華・補える栄養素〈鉄・カルシウム・たんぱく質・食物繊維〉）を表示。複数選べる  初期値：指定なし／複数選択 -->
      <details class="stack-sm">
        <summary class="btn btn-outline btn-sm">条件（指定なし）</summary>
        <div class="row">
          <label class="checkbox"><input v-model="form.conditionFilter" type="checkbox" value="15分以内" @change="openFilter('condition')"> 15分以内</label>
          <label class="checkbox"><input v-model="form.conditionFilter" type="checkbox" value="節約" @change="openFilter('condition')"> 節約</label>
          <label class="checkbox"><input v-model="form.conditionFilter" type="checkbox" value="野菜たっぷり" @change="openFilter('condition')"> 野菜たっぷり</label>
          <label class="checkbox"><input v-model="form.conditionFilter" type="checkbox" value="作り置き" @change="openFilter('condition')"> 作り置き</label>
          <label class="checkbox"><input v-model="form.conditionFilter" type="checkbox" value="和食" @change="openFilter('condition')"> 和食</label>
          <label class="checkbox"><input v-model="form.conditionFilter" type="checkbox" value="洋食" @change="openFilter('condition')"> 洋食</label>
          <label class="checkbox"><input v-model="form.conditionFilter" type="checkbox" value="中華" @change="openFilter('condition')"> 中華</label>
          <label class="checkbox"><input v-model="form.conditionFilter" type="checkbox" value="補える栄養素〈鉄" @change="openFilter('condition')"> 補える栄養素〈鉄</label>
          <label class="checkbox"><input v-model="form.conditionFilter" type="checkbox" value="カルシウム" @change="openFilter('condition')"> カルシウム</label>
          <label class="checkbox"><input v-model="form.conditionFilter" type="checkbox" value="たんぱく質" @change="openFilter('condition')"> たんぱく質</label>
          <label class="checkbox"><input v-model="form.conditionFilter" type="checkbox" value="食物繊維〉" @change="openFilter('condition')"> 食物繊維〉</label>
        </div>
      </details>

      <!-- No.8 recipeCard：おすすめレシピ  写真・補える栄養・料理名・調理時間。3列  表示するデータ：recipes[] -->
      <!-- ↓ くり返し：recipeCardList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div class="list">
        <div v-for="(row, index) in recipeCardList" :key="index" class="list-row">{{ row }}</div>
      </div>

      <!-- No.9 favoriteButton：お気に入り（ハート）  カードの右上 -->
      <!-- TODO recipeId に渡す値を入れる -->
      <button type="button" class="btn btn-outline" @click="onFavorite(null)">お気に入り（ハート）</button>

      <!-- No.10 resultTitle：ハンバーグ（1,254）  検索したとき。検索語と件数  表示するデータ：filter.keyword, results.length -->
      <h2 class="card__title">ハンバーグ（1,254）</h2>

      <!-- No.11 resultCard：検索結果のレシピ  検索したとき。写真・料理名・ひとこと紹介・投稿者・♡の数・調理時間。1列  表示するデータ：recipes[] -->
      <!-- ↓ くり返し：resultCardList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div class="list">
        <div v-for="(row, index) in resultCardList" :key="index" class="list-row">{{ row }}</div>
      </div>

      <!-- No.12 addToMenuButton：献立に追加  検索結果のカードごと。今日の夕食の同じ区分の料理と入れ替える（ホストのみ） -->
      <!-- TODO recipe に渡す値を入れる（検索結果のカードの v-for の中に移し、row を渡す。row は { id, category, title } を持つこと） -->
      <button v-if="store.isHost" type="button" class="btn btn-outline" :disabled="busy" @click="onAddToMenu(null)">献立に追加</button>
    </section>
  </div>
</template>
