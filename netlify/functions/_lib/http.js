/**
 * L03 http.js — 応答とエラーの共通処理
 * 内部設計書 Ver.1.9「L03 http.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：Functions の応答の形（JSON）をそろえ、エラーを「HTTPステータス・コード・メッセージID」にまとめる。wrap で包むと、どの Functions でも同じ形でエラーを返せる。
 *
 * 使われているシート：L02 auth.js、L04 gemini.js、F01 createHousehold.js、F02 saveMember.js、F03 invite.js、F04 createMenu.js、F05 menuAction.js、F06 recordMeal.js、F07 saveRecipe.js、F08 community.js、F09 deleteAccount.js、F10 dailyBatch.js、F11 monthlyHealth.js、F12 adminTask.js
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）
 */

/**
 * Error を継承。status・code・messageId を持つ
 * @type {ApiError}
 */
class ApiError extends Error {}

/**
 * handler を包む
 * @param {Function} fn
 * @returns {Function}
 * 処理内容詳細：内部設計書 Ver.1.9「L03 http.js」
 */
function wrap(fn) {
  throw new Error('未実装：wrap');
}

/**
 * ログを1行出す
 * @param {"INFO" | "WARN" | "ERROR"} level
 * @param {Object} fields
 * 処理内容詳細：内部設計書 Ver.1.9「L03 http.js」
 */
function log(level, fields) {
  throw new Error('未実装：log');
}

/**
 * JSON を読む
 * @param {string} body
 * @returns {Object}
 * @throws ApiError
 * 処理内容詳細：内部設計書 Ver.1.9「L03 http.js」
 */
function parse(body) {
  throw new Error('未実装：parse');
}

/**
 * ok（設計書の公開（export）にある。メソッド設計にはないので、ほかのシートを見て作る）
 */
function ok() {
  throw new Error('未実装：ok');
}

export { ApiError, wrap, ok, parse, log };
