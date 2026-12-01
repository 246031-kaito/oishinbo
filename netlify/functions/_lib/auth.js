/**
 * L02 auth.js — ログインと権限の確認
 * 内部設計書 Ver.1.9「L02 auth.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：Functions に送られた ID トークンを確認し、ログイン中の人・世帯・ホストかどうかを返す。すべての Functions（ログイン前の invite.verify を除く）の最初に呼ぶ。メールアドレスの確認が済んでいない人はサーバー側でも断る（画面の C01 だけに任せない）。
 *
 * 使うシート：L01 admin.js、L03 http.js
 * 使われているシート：F01 createHousehold.js、F02 saveMember.js、F03 invite.js、F04 createMenu.js、F05 menuAction.js、F06 recordMeal.js、F07 saveRecipe.js、F08 community.js、F09 deleteAccount.js、F12 adminTask.js
 * 利用するモジュール（実装するときに import する）：admin.js, http.js
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）
 */

/**
 * ログインを確認する
 * @param {Object} event
 * @param {Object} options = { allowUnverified: false | true | "signup" }
 * @returns {Promise<{ uid, householdId, member, isHost, isAdmin, emailVerified }>}
 * @throws ApiError(401, "E90")・ApiError(403, "E92")
 * 処理内容詳細：内部設計書 Ver.1.9「L02 auth.js」
 */
async function verifyRequest(event, options) {
  throw new Error('未実装：verifyRequest');
}

/**
 * ホストだけにする
 * @param {Object} ctx
 * @throws ApiError
 * 処理内容詳細：内部設計書 Ver.1.9「L02 auth.js」
 */
function requireHost(ctx) {
  throw new Error('未実装：requireHost');
}

/**
 * 管理者だけにする
 * @param {Object} ctx
 * @throws ApiError
 * 処理内容詳細：内部設計書 Ver.1.9「L02 auth.js」
 */
function requireAdmin(ctx) {
  throw new Error('未実装：requireAdmin');
}

export { verifyRequest, requireHost, requireAdmin };
