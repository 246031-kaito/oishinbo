/**
 * F04 createMenu.js — 献立の作成（AI）
 * 内部設計書 Ver.1.9「F04 createMenu.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：夕食の3つの案（と翌日の朝食・評価コメント）、または昼食・朝食の献立を作る。作成中の印で二重作成を防ぎ、Gemini が使えないときや答えがおかしいときは簡易献立に切り替える。作り直しは世帯で1日3回まで。画面：01 ホーム・01b。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js、L04 gemini.js、L05 menuEngine.js、K01 dateJst.js
 * 使われているシート：P07 homePage.js
 * 利用するモジュール（実装するときに import する）：_lib/admin.js, _lib/auth.js, _lib/http.js, _lib/gemini.js, _lib/menuEngine.js, shared/dateJst.js
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）
 */

/**
 * 作成中の印の有効時間。AI にかける時間（合計20秒）と画面の待ち時間（25秒）より長くし、強制終了で外れなくても60秒で切れる
 * @type {number}
 */
const LOCK_MS = 60000;

/**
 * AIにかける時間の合計
 * @type {number}
 */
const DEADLINE_MS = 20000;

/**
 * @type {number}
 */
const REGEN_LIMIT = 3;

/**
 * 献立を作る
 * @param {Object} event （HTTP リクエスト。body は JSON）
 * @param {Object} context
 * @returns {Promise<{ statusCode, body }>}
 * try - catch：失敗したら finally で #unlock(token)。Function が強制終了して finally が動かなくても、印は expiresAt（60秒）で切れるので、次の作成で上書きできる。ApiError → http.fail
 * 処理内容詳細：内部設計書 Ver.1.9「F04 createMenu.js」
 */
export const handler = async (event, context) => {
  throw new Error('未実装：createMenu.js handler');
};

/**
 * 作成中の印を付ける
 * @param {string} householdId
 * @param {string} date
 * @param {string} uid
 * @param {string} token
 * @returns {Promise<void>}
 * @throws ApiError(409)
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.9「F04 createMenu.js」
 */
async function lock(householdId, date, uid, token) {
  throw new Error('未実装：lock');
}

/**
 * 作成中の印を外す（自分の印だけ）
 * @param {string} householdId
 * @param {string} date
 * @param {string} token
 * @returns {Promise<void>}
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.9「F04 createMenu.js」
 */
async function unlock(householdId, date, token) {
  throw new Error('未実装：unlock');
}
