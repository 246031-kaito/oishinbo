/**
 * F05 menuAction.js — 献立の決定・入れ替え・追加
 * 内部設計書 Ver.1.9「F05 menuAction.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：案を選ぶ（この献立にする）、料理を1品入れ替える、レシピ一覧・詳細から今日の献立に追加する。画面：01・02・03・04。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js
 * 使われているシート：P07 homePage.js、P08 swapPage.js、P09 recipesPage.js
 * 利用するモジュール（実装するときに import する）：_lib/admin.js, _lib/auth.js, _lib/http.js
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）
 */

/**
 * action（select・swap・addToMenu）で分ける
 * @param {Object} event （HTTP リクエスト。body は JSON）
 * @param {Object} context
 * @returns {Promise<{ statusCode, body }>}
 * try - catch：ApiError → http.fail（code・messageId）。それ以外の Error → 500・E99（ログに残す）
 * 処理内容詳細：内部設計書 Ver.1.9「F05 menuAction.js」
 */
export const handler = async (event, context) => {
  throw new Error('未実装：menuAction.js handler');
};
