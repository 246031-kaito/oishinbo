/**
 * C11 publicData.js — 公開データ（JSON）の読み込み
 * 内部設計書 Ver.1.9「C11 publicData.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：/data/ に置く公開データ（食品成分表・g換算表・アレルゲン・単価・祝日・給食の平均・外食の平均）を読み込み、メモリと sessionStorage に保存して使い回す。材料名の候補の検索もここで行う。
 *
 * 使われているシート：P04 memberEditPage.js、P08 swapPage.js、P12 mealLogPage.js、P18 recipePostPage.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

export default class PublicData {
  /**
   * @type {Map<string, Object>}
   */
  static #cache = new Map();

  /**
   * @type {Object}
   * 初期値：{ foods: "foods.json", gram: "gram.json", … }
   * readonly（書きかえない）
   */
  static #FILES;

  /**
   * JSON を読む
   * @param {string} name
   * @returns {Promise<Object>}
   * try - catch：読めなければ ApiError(E99)
   * 処理内容詳細：内部設計書 Ver.1.9「C11 publicData.js」
   */
  static async get(name) {
    throw new Error('未実装：PublicData.get');
  }

  /**
   * 材料名の候補を探す（13 レシピ投稿・14 苦手な食材）
   * @param {string} keyword
   * @param {number} limit （10）
   * @returns {Promise<Array>}
   * 処理内容詳細：内部設計書 Ver.1.9「C11 publicData.js」
   */
  static async searchFoods(keyword, limit) {
    throw new Error('未実装：PublicData.searchFoods');
  }
}
