/**
 * F09 deleteAccount.js — アカウントの削除・ホストの引き継ぎ
 * 内部設計書 Ver.1.9「F09 deleteAccount.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：アカウントを削除する。ホストは、ほかのファミリーにホストを引き継いで自分だけ削除するか、世帯ごと削除する。画面：12c。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js
 * 使われているシート：P17 accountDeleteDialog.js
 * 利用するモジュール（実装するときに import する）：_lib/admin.js, _lib/auth.js, _lib/http.js
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）
 */

/**
 * mode（self・transfer・household）で分ける
 * @param {Object} event （HTTP リクエスト。body は JSON）
 * @param {Object} context
 * @returns {Promise<{ statusCode, body }>}
 * try - catch：ApiError → http.fail（code・messageId）。それ以外の Error → 500・E99（ログに残す）
 * 処理内容詳細：内部設計書 Ver.1.9「F09 deleteAccount.js」
 */
export const handler = async (event, context) => {
  throw new Error('未実装：deleteAccount.js handler');
};
