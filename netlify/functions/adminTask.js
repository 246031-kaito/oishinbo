/**
 * F12 adminTask.js — 管理者の手動の処理（月の集計のやり直し）
 * 内部設計書 Ver.1.9「F12 adminTask.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：管理メニュー（P16）から、定期処理の状態を見る・月の集計をやり直す。F11 は定期処理なので画面から呼べない（POST の body を受け取れない）ため、手動の入口をこのファイルに分ける。画面：12b 管理メニュー。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js、F11 monthlyHealth.js
 * 使われているシート：P16 adminMenuPage.js
 * 利用するモジュール（実装するときに import する）：_lib/admin.js, _lib/auth.js, _lib/http.js, monthlyHealth.js
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）
 */

/**
 * action（status・rerunMonthly）で分ける
 * @param {Object} event （HTTP リクエスト。body は JSON）
 * @param {Object} context
 * @returns {Promise<{ statusCode, body }>}
 * try - catch：ApiError → http.fail（code・messageId）。それ以外の Error → 500・E99（ログに残す）
 * 処理内容詳細：内部設計書 Ver.1.9「F12 adminTask.js」
 */
export const handler = async (event, context) => {
  throw new Error('未実装：adminTask.js handler');
};
