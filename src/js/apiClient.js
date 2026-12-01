/**
 * C04 apiClient.js — サーバー（Functions）の呼び出し
 * 内部設計書 Ver.1.9「C04 apiClient.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：Netlify Functions（/.netlify/functions/名前）を呼び出す共通処理。ログイン中の ID トークンを付けて送り、時間切れ・通信エラー・サーバーのエラーを ApiError（メッセージID付き）にまとめて返す。
 *
 * 使うシート：C05 authService.js、C10 messages.js
 * 使われているシート：P03 signUpPage.js、P04 memberEditPage.js、P06 joinFamilyPage.js、P07 homePage.js、P08 swapPage.js、P09 recipesPage.js、P10 recipeDetailPage.js、P11 cookedSheet.js、P12 mealLogPage.js、P15 settingsPage.js、P16 adminMenuPage.js、P17 accountDeleteDialog.js、P18 recipePostPage.js
 * 利用するモジュール（実装するときに import する）：authService.js, messages.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

export default class ApiClient {
  /**
   * 献立作成（最大20秒）を待てる長さ
   * @type {number}
   * readonly（書きかえない）
   */
  static #TIMEOUT_MS = 25000;

  /**
   * @type {string}
   * readonly（書きかえない）
   */
  static #BASE = "/.netlify/functions/";

  /**
   * Functions を呼び出して結果を返す
   * @param {string} name
   * @param {Object} body
   * @param {Object} [options] （timeoutMs など・省略可）
   * @returns {Promise<Object>}
   * @throws ApiError（code・messageId・status）
   * try - catch：TypeError（通信エラー）・AbortError（時間切れ）→ ApiError(E99)
   * 処理内容詳細：内部設計書 Ver.1.9「C04 apiClient.js」
   */
  static async call(name, body, options) {
    throw new Error('未実装：ApiClient.call');
  }
}
