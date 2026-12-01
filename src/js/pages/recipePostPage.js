/**
 * P18 recipePostPage.js — レシピ投稿
 * 内部設計書 Ver.1.9「P18 recipePostPage.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：わが家のレシピを登録する。材料名は成分表の候補から選ぶ。料理・材料・作り方の写真を縮小して送る。投稿するとサーバーで1人分の栄養素・アレルゲン・栄養タグを計算する（材料費は画面に出さず、献立の節約に使う）。下書きの続き・投稿済みレシピの編集（?id=）、下書き・レシピの削除もこの画面で行う。写真は一時フォルダに送り、保存に成功したときだけサーバーが正式な場所に移す。（外部設計書：13 レシピ投稿画面）
 *
 * 外部設計書の画面：13 レシピ投稿画面
 * 使うシート：C08 basePage.js（継承）、C04 apiClient.js、C11 publicData.js、C14 imageResize.js、C09 validator.js、C03 firebaseClient.js
 * 呼ぶ API：F07 saveRecipe.js
 * 使われているシート：C01 main.js（ROUTES で URL と結び付ける）
 * 利用するモジュール（実装するときに import する）：apiClient.js, publicData.js, imageResize.js, validator.js, firebaseClient.js（db・storage）, firebase/firestore, firebase/storage
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class RecipePostPage extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "member";

  /**
   * 入力中か（戻るときの確認）
   * @type {boolean}
   */
  #dirty = false;

  /**
   * { foodId, name, amount, photo }
   * @type {Array<Object>}
   */
  #ingredients = [];

  /**
   * { text, photo }
   * @type {Array<Object>}
   */
  #steps = [];

  /**
   * 外部設計書 13 のデータバリデーション
   * @type {Object}
   * readonly（書きかえない）
   */
  static #SCHEMA;

  /**
   * 編集するレシピ（新規は null）
   * @type {string | null}
   */
  #recipeId = null;

  /**
   * 今回送った一時ファイル（失敗したら消す）
   * @type {Array<string>}
   */
  #tmpPaths = [];

  /**
   * 下書き・投稿済みレシピを読み込む
   * @returns {Promise<void>}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「P18 recipePostPage.js」
   */
  async load() {
    throw new Error('未実装：RecipePostPage.load');
  }

  /**
   * 写真を選ぶ
   * @param {File} file
   * @param {string} target
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P18 recipePostPage.js」
   */
  async #onPhoto(file, target) {
    throw new Error('未実装：RecipePostPage.onPhoto');
  }

  /**
   * 材料名の候補
   * @param {InputEvent} e
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P18 recipePostPage.js」
   */
  async #onIngredientInput(e) {
    throw new Error('未実装：RecipePostPage.onIngredientInput');
  }

  /**
   * 写真を一時フォルダに送る
   * @returns {Promise<Array<string>>}
   * 処理内容詳細：内部設計書 Ver.1.9「P18 recipePostPage.js」
   */
  async #upload() {
    throw new Error('未実装：RecipePostPage.upload');
  }

  /**
   * 下書き保存・投稿
   * @param {boolean} draft
   * @returns {Promise<void>}
   * try - catch：ApiError（13 E05 NGワードなど）→ 一時ファイルを消してから showError
   * 処理内容詳細：内部設計書 Ver.1.9「P18 recipePostPage.js」
   */
  async #onSubmit(draft) {
    throw new Error('未実装：RecipePostPage.onSubmit');
  }

  /**
   * 下書き・レシピを削除する
   * @returns {Promise<void>}
   * try - catch：ApiError
   * 処理内容詳細：内部設計書 Ver.1.9「P18 recipePostPage.js」
   */
  async #onDeleteDraft() {
    throw new Error('未実装：RecipePostPage.onDeleteDraft');
  }

  /**
   * 戻る
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P18 recipePostPage.js」
   */
  async #onBack() {
    throw new Error('未実装：RecipePostPage.onBack');
  }
}
