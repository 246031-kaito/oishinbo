/**
 * P09 recipesPage.js — レシピ一覧・検索
 * 外部設計書 Ver.1.1「06_レシピ一覧画面設計書」（画面ID：RECIPES）・URL：#/recipes
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：家族の不足を補える順にレシピを表示する。料理区分・条件を押すとチェックボックスが開き、画面側で絞り込む。検索したときは写真・説明・投稿者・調理時間がわかる1列の一覧に切り替える。（外部設計書：06 レシピ一覧画面）
 * 呼ぶ API：F05 menuAction.js
 */

import BasePage from '../basePage.js';
import ApiClient from '../apiClient.js';                              // サーバーの API を呼ぶ
import AppStore from '../appStore.js';                                // ログイン中の人・世帯・家族
import * as nutrition from '../../shared/nutrition.js';               // 計算・道具
// Firestore を直接読むときは、npm install firebase のあとで次の行の // を外す（書き方の 10.）
// import { doc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';

export default class RecipesPage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "member";

  /** 検索用データ（アレルゲンを除いたもの） @type {Array<Object>} */
  #index = [];

  /** （初期値：{ tab: "recommend", keyword: "", categories: [], conditions: [] }） @type {Object} */
  #filter;

  /** 15分以内・節約・野菜たっぷり・作り置き・和食・洋食・中華・補える栄養素（鉄・カルシウム・たんぱく質・食物繊維） @type {Object} */
  static #CONDITIONS;

  /**
   * 画面の HTML を返す
   * @returns {string}
   */
  render() {
    // ▼ ここに画面の HTML を書く（書き方の 2.〜5.）。外部設計書の項目を見本として並べてある
    //   データを入れるところは ${ }、人が入力した文字は必ずエスケープする（書き方の 3.）
    return `
      <div class="page">
        <header class="page-header">
          <div>
            <!-- No.1 pageTitle：レシピを探す  「家族にぴったりの一皿を見つけよう」 -->
            <h1 class="page-title">レシピを探す</h1>
            <p class="page-lead"><!-- 題名の下の説明・日付をここに書く --></p>
          </div>
        </header>
        <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
        <p class="message message--error" data-message></p>
        <section class="card stack">
          <!-- No.2 listTabs：おすすめ・みんなのレシピ・♥ お気に入り  みんなのレシピは投稿されたレシピの一覧  初期値：おすすめ -->
          <div class="tabs" role="tablist">
            <button type="button" class="tab is-active" data-action="listTabs" data-value="0">おすすめ</button>
            <button type="button" class="tab" data-action="listTabs" data-value="1">みんなのレシピ</button>
            <button type="button" class="tab" data-action="listTabs" data-value="2">♥ お気に入り</button>
          </div>

          <!-- No.3 keywordField：⌕ 料理名・食材で検索  部分一致  0〜50文字 -->
          <label class="field" for="keywordField">
            <span class="field-label">⌕ 料理名・食材で検索</span>
            <input type="search" id="keywordField" name="keywordField" class="input" maxlength="50">
            <p class="field-error" data-error-for="keywordField"></p>
          </label>

          <!-- No.4 searchButton：検索 -->
          <button type="button" class="btn btn-outline" data-action="searchButton">検索</button>

          <!-- No.5 searchHistoryLink：検索履歴  押すと最近の検索語（10件）を表示 -->
          <button type="button" class="btn btn-link" data-action="searchHistoryLink">検索履歴</button>

          <!-- No.6 categoryFilter：料理区分（指定なし）  押すとチェックボックス（主食・主菜・副菜・汁物・その他）を表示。複数選べる  初期値：指定なし／複数選択 -->
          <div class="stack-sm">
            <button type="button" class="btn btn-outline btn-sm" data-action="categoryFilter">料理区分（指定なし）</button>
            <div class="row" data-panel="categoryFilter" hidden>
              <label class="checkbox"><input type="checkbox" name="categoryFilter" value="主食"> 主食</label>
              <label class="checkbox"><input type="checkbox" name="categoryFilter" value="主菜"> 主菜</label>
              <label class="checkbox"><input type="checkbox" name="categoryFilter" value="副菜"> 副菜</label>
              <label class="checkbox"><input type="checkbox" name="categoryFilter" value="汁物"> 汁物</label>
              <label class="checkbox"><input type="checkbox" name="categoryFilter" value="その他"> その他</label>
            </div>
          </div>

          <!-- No.7 conditionFilter：条件（指定なし）  押すとチェックボックス（15分以内・節約・野菜たっぷり・作り置き・和食・洋食・中華・補える栄養素〈鉄・カルシウム・たんぱく質・食物繊維〉）を表示。複数選べる  初期値：指定なし／複数選択 -->
          <div class="stack-sm">
            <button type="button" class="btn btn-outline btn-sm" data-action="conditionFilter">条件（指定なし）</button>
            <div class="row" data-panel="conditionFilter" hidden>
              <label class="checkbox"><input type="checkbox" name="conditionFilter" value="15分以内"> 15分以内</label>
              <label class="checkbox"><input type="checkbox" name="conditionFilter" value="節約"> 節約</label>
              <label class="checkbox"><input type="checkbox" name="conditionFilter" value="野菜たっぷり"> 野菜たっぷり</label>
              <label class="checkbox"><input type="checkbox" name="conditionFilter" value="作り置き"> 作り置き</label>
              <label class="checkbox"><input type="checkbox" name="conditionFilter" value="和食"> 和食</label>
              <label class="checkbox"><input type="checkbox" name="conditionFilter" value="洋食"> 洋食</label>
              <label class="checkbox"><input type="checkbox" name="conditionFilter" value="中華"> 中華</label>
              <label class="checkbox"><input type="checkbox" name="conditionFilter" value="補える栄養素〈鉄"> 補える栄養素〈鉄</label>
              <label class="checkbox"><input type="checkbox" name="conditionFilter" value="カルシウム"> カルシウム</label>
              <label class="checkbox"><input type="checkbox" name="conditionFilter" value="たんぱく質"> たんぱく質</label>
              <label class="checkbox"><input type="checkbox" name="conditionFilter" value="食物繊維〉"> 食物繊維〉</label>
            </div>
          </div>

          <!-- No.8 recipeCard：おすすめレシピ  写真・補える栄養・料理名・調理時間。3列  表示するデータ：recipes[] -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="recipeCard">
            <div class="list-row">おすすめレシピ</div>
          </div>

          <!-- No.9 favoriteButton：お気に入り（ハート）  カードの右上 -->
          <button type="button" class="btn btn-outline" data-action="favoriteButton" data-recipe-id="">お気に入り（ハート）</button>

          <!-- No.10 resultTitle：ハンバーグ（1,254）  検索したとき。検索語と件数  表示するデータ：filter.keyword, results.length -->
          <h2 class="card__title" data-item="resultTitle">ハンバーグ（1,254）</h2>

          <!-- No.11 resultCard：検索結果のレシピ  検索したとき。写真・料理名・ひとこと紹介・投稿者・♡の数・調理時間。1列  表示するデータ：recipes[] -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="resultCard">
            <div class="list-row">検索結果のレシピ</div>
          </div>

          <!-- No.12 addToMenuButton：献立に追加  検索結果のカードごと。今日の夕食の同じ区分の料理と入れ替える（ホストのみ） -->
          <button type="button" class="btn btn-outline" data-action="addToMenuButton" data-recipe-id="">献立に追加</button>
        </section>
      </div>
    `;
  }

  /**
   * ボタンなどと、押したときの動きをつなぐ
   */
  bind() {
    // ▼ 「data-action="〇〇"」の部品を押したら、どのメソッドを動かすかを書く（書き方の 4.）
    //   this.on(探す部品, イベントの種類, (e, el) => 動かすメソッド)  e：イベント、el：押された部品
    // this.on('[data-action="listTabs"]', 'click', (e, el) => { /* TODO 「おすすめ・みんなのレシピ・♥ お気に入り」を押したときの動き */ });
    this.on('[data-action="searchButton"]', 'click', (e, el) => this.#onSearch()); // 検索
    this.on('[data-action="searchHistoryLink"]', 'click', (e, el) => this.#onSearch()); // 検索履歴
    this.on('[data-action="categoryFilter"]', 'click', (e, el) => this.#openFilter('category')); // 料理区分（指定なし）
    this.on('[data-action="conditionFilter"]', 'click', (e, el) => this.#openFilter('condition')); // 条件（指定なし）
    this.on('[data-action="favoriteButton"]', 'click', (e, el) => this.#onFavorite(el.dataset.recipeId)); // お気に入り（ハート）
    this.on('[data-action="addToMenuButton"]', 'click', (e, el) => this.#onAddToMenu(el.dataset.recipeId)); // 献立に追加
  }

  /**
   * 検索用データを読む
   * @returns {Promise<void>}
   */
  async load() {
    // 1. searchIndex と households/{id}/searchIndex を読み、家族のアレルゲンを含むものを除く。
    // 2. 補完度（nutrition.coverage）を足して高い順に並べる。
    // 3. users/{uid}/favorites を読む。

    // TODO ここで画面に出すデータを読む（終わると render() が呼ばれる）
  }

  /**
   * チェックボックスを開く
   * @param {"category" | "condition"} kind
   */
  #openFilter(kind) {
    // 1. 行の下にチェックボックスの一覧を開く（もう一度押すと閉じる）。

    // TODO ここに書く
  }

  /**
   * 絞り込む（通信しない）
   */
  #apply() {
    // 1. タブ・区分（OR）・条件（AND）・キーワード（料理名と材料名の部分一致）で #index を絞る。
    // 2. 行に選んだ項目（例：主菜・15分以内）を表示する。
    // 3. 0件なら 06.I01、お気に入りが0件なら 06.I02。

    // TODO ここに書く
  }

  /**
   * 検索する
   * @returns {Promise<void>}
   */
  async #onSearch() {
    // 1. apply() のあと、検索結果の表示（1列のカード・件数）に切り替える。
    // 2. users/{uid}.searchHistory の先頭に足す（10件まで、同じ語は1つ）。

    // TODO ここに書く
  }

  /**
   * お気に入り
   * @param {string} recipeId
   * @returns {Promise<void>}
   */
  async #onFavorite(recipeId) {
    // 1. users/{uid}/favorites/{recipeId} を作る・消す。

    // TODO ここに書く
  }

  /**
   * ＋献立に追加（ホスト）
   * @param {string} recipeId
   * @returns {Promise<void>}
   */
  async #onAddToMenu(recipeId) {
    // 1. ApiClient.call("menuAction", { action: "addToMenu", date: 今日, recipeId 
    //    })。
    // 2. 06.I03 を出して #/home へ。

    // ▼ サーバーの API「menuAction」を呼ぶ（送る項目は内部設計書「API入出力項目」の menuAction）
    try {
      const result = await ApiClient.call('menuAction', {
        action: 'addToMenu',
        // date: 今日,  ← 送る値を入れる
        // recipeId,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }
}
