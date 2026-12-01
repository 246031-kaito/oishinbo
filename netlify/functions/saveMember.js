/**
 * F02 saveMember.js — 家族メンバーの追加・編集・削除
 * 内部設計書 Ver.1.9「F02 saveMember.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：家族の追加・編集・削除。年齢やBMIのルールを確認し、目標値を計算して保存する。目標が変わったときは目標履歴を足す（過去の記録はその時点の目標で評価するため）。画面：14 家族メンバー編集・12 設定（長期休み）。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js、K03 goals.js
 * 使われているシート：P04 memberEditPage.js
 * 利用するモジュール（実装するときに import する）：_lib/admin.js, _lib/auth.js, _lib/http.js, shared/goals.js
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）
 */

/**
 * action ごとに処理する
 * @param {Object} event （HTTP リクエスト。body は JSON）
 * @param {Object} context
 * @returns {Promise<{ statusCode, body }>}
 * try - catch：ApiError → http.fail（code・messageId）。それ以外の Error → 500・E99（ログに残す）
 * 処理内容詳細：内部設計書 Ver.1.9「F02 saveMember.js」
 */
export const handler = async (event, context) => {
  throw new Error('未実装：saveMember.js handler');
};
