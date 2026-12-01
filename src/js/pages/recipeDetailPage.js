/**
 * P10 recipeDetailPage.js — レシピ詳細
 * 内部設計書 Ver.1.9「P10 recipeDetailPage.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：レシピの写真・説明・材料・作り方・栄養素を表示する。人数の換算、調理モード、今日の献立への追加、「この料理を作った」、コメント・通報、作った人の編集・削除を行う。（外部設計書：04 レシピ詳細画面）
 *
 * 外部設計書の画面：04 レシピ詳細画面
 * 使うシート：C08 basePage.js（継承）、C04 apiClient.js、C06 appStore.js、P11 cookedSheet.js、C03 firebaseClient.js
 * 呼ぶ API：F07 saveRecipe.js、F08 community.js
 * 使われているシート：C01 main.js（ROUTES で URL と結び付ける）
 * 利用するモジュール（実装するときに import する）：apiClient.js, appStore.js, cookedSheet.js, firebaseClient.js（db）, firebase/firestore
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class RecipeDetailPage extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "member";

  /**
   * recipes/{id}
   * @type {Object}
   */
  #recipe;

  /**
   * 人数の換算
   * @type {number}
   * 初期値：家で食べる人数
   */
  #servings;

  /**
   * 調理モード中に画面を消さない
   * @type {WakeLockSentinel | null}
   */
  #wakeLock = null;

  /**
   * レシピとコメントを読む
   * @returns {Promise<void>}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「P10 recipeDetailPage.js」
   */
  async load() {
    throw new Error('未実装：RecipeDetailPage.load');
  }

  /**
   * 人数を変える
   * @param {number} n
   * 処理内容詳細：内部設計書 Ver.1.9「P10 recipeDetailPage.js」
   */
  #onServings(n) {
    throw new Error('未実装：RecipeDetailPage.onServings');
  }

  /**
   * 調理モード
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P10 recipeDetailPage.js」
   */
  async #cookingMode() {
    throw new Error('未実装：RecipeDetailPage.cookingMode');
  }

  /**
   * この料理を作った
   * 処理内容詳細：内部設計書 Ver.1.9「P10 recipeDetailPage.js」
   */
  #onCooked() {
    throw new Error('未実装：RecipeDetailPage.onCooked');
  }

  /**
   * 自分のレシピを編集・削除する（作成者だけ）
   * @returns {Promise<void>}
   * try - catch：ApiError
   * 処理内容詳細：内部設計書 Ver.1.9「P10 recipeDetailPage.js」
   */
  async #onEdit() {
    throw new Error('未実装：RecipeDetailPage.onEdit');
  }

  /**
   * 自分のレシピを編集・削除する（作成者だけ）
   * @returns {Promise<void>}
   * try - catch：ApiError
   * 処理内容詳細：内部設計書 Ver.1.9「P10 recipeDetailPage.js」
   */
  async #onDelete() {
    throw new Error('未実装：RecipeDetailPage.onDelete');
  }

  /**
   * コメント・通報
   * @param {string} text / postId
   * @returns {Promise<void>}
   * try - catch：ApiError（NGワード 04 E03）
   * 処理内容詳細：内部設計書 Ver.1.9「P10 recipeDetailPage.js」
   */
  async #onComment(text) {
    throw new Error('未実装：RecipeDetailPage.onComment');
  }

  /**
   * コメント・通報
   * @param {string} text / postId
   * @returns {Promise<void>}
   * try - catch：ApiError（NGワード 04 E03）
   * 処理内容詳細：内部設計書 Ver.1.9「P10 recipeDetailPage.js」
   */
  async #onReport(text) {
    throw new Error('未実装：RecipeDetailPage.onReport');
  }
}
