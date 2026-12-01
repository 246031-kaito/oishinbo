/**
 * F01 createHousehold.js — 会員登録（世帯とホストの作成）
 * 内部設計書 Ver.1.9「F01 createHousehold.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：会員登録のステップ1。世帯とホストのメンバーを作り、目標値を計算して保存する。画面：07 会員登録。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js、K03 goals.js
 * 使われているシート：P03 signUpPage.js
 * 利用するモジュール（実装するときに import する）：_lib/admin.js, _lib/auth.js, _lib/http.js, shared/goals.js
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）
 */

/**
 * 世帯とホストを作る
 * @param {Object} event （HTTP リクエスト。body は JSON）
 * @param {Object} context
 * @returns {Promise<{ statusCode, body }>}
 * try - catch：ApiError → http.fail（code・messageId）。それ以外の Error → 500・E99（ログに残す）
 * 処理内容詳細：内部設計書 Ver.1.9「F01 createHousehold.js」
 */
export const handler = async (event, context) => {
  throw new Error('未実装：createHousehold.js handler');
};
