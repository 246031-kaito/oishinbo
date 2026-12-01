/**
 * F06 recordMeal.js — 食事の記録
 * 内部設計書 Ver.1.9「F06 recordMeal.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：食事記録を保存する。「作った」の記録（食べた人×量）、品名からのAI推定、外食の種類の平均値、いつものメニュー、前回と同じ、修正・削除、給食の取り消し。栄養素の計算をサーバーで行い、ファミリーは自分の記録だけ変えられる。画面：05・09。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js、L04 gemini.js、K02 nutrition.js
 * 使われているシート：P11 cookedSheet.js、P12 mealLogPage.js
 * 利用するモジュール（実装するときに import する）：_lib/admin.js, _lib/auth.js, _lib/http.js, _lib/gemini.js, shared/nutrition.js, /data/averageMeals.json
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）
 */

/**
 * action で分ける
 * @param {Object} event （HTTP リクエスト。body は JSON）
 * @param {Object} context
 * @returns {Promise<{ statusCode, body }>}
 * try - catch：ApiError → http.fail（code・messageId）。それ以外の Error → 500・E99（ログに残す）
 * 処理内容詳細：内部設計書 Ver.1.9「F06 recordMeal.js」
 */
export const handler = async (event, context) => {
  throw new Error('未実装：recordMeal.js handler');
};

/**
 * 品名から栄養を推定する
 * @param {string} itemName
 * @returns {Promise<Object>}
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.9「F06 recordMeal.js」
 */
async function estimate(itemName) {
  throw new Error('未実装：estimate');
}
