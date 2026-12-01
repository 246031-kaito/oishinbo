/**
 * F08 community.js — コメント・通報・管理
 * 内部設計書 Ver.1.9「F08 community.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：レシピへのコメント、レシピ・コメントの通報、管理者による非表示・問題なしの対応。画面：04・12b。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js
 * 使われているシート：P10 recipeDetailPage.js、P16 adminMenuPage.js
 * 利用するモジュール（実装するときに import する）：_lib/admin.js, _lib/auth.js, _lib/http.js, _data/ngWords.json
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）
 */

/**
 * action（comment・report・moderate）で分ける
 * @param {Object} event （HTTP リクエスト。body は JSON）
 * @param {Object} context
 * @returns {Promise<{ statusCode, body }>}
 * try - catch：ApiError → http.fail（code・messageId）。それ以外の Error → 500・E99（ログに残す）
 * 処理内容詳細：内部設計書 Ver.1.9「F08 community.js」
 */
export const handler = async (event, context) => {
  throw new Error('未実装：community.js handler');
};
