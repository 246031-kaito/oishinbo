/**
 * F04 createMenu.js — 献立の作成（AI）
 * 内部設計書 Ver.1.12「F04 createMenu.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：夕食の3つの案（と翌日の朝食・評価コメント）、または昼食・朝食の献立を作る。作成中の印で二重作成を防ぎ、Gemini が使えないときや答えがおかしいときは簡易献立に切り替える。作り直しは世帯で1日3回まで。画面：01 ホーム・01b。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js、L04 gemini.js、L05 menuEngine.js、K01 dateJst.js
 * 使われているシート：P07 HomeView.vue
 * 利用するモジュール（実装するときに import する）：../lib/admin.js, ../lib/auth.js, ../lib/http.js, ../lib/gemini.js, ../lib/menuEngine.js, ../shared/dateJst.js
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）。入口は functions/index.js（L03 wrap で包む）
 */

import { db, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest } from '../lib/http.js';
import { requireHost, requireAdmin } from '../lib/auth.js';

/**
 * 作成中の印の有効時間。関数の上限（60秒。index.js の timeoutSeconds）より長くする（まだ動いている処理の印が切れて、2つ目の作成が始まらないように）。強制終了で外れなくても90秒で切れる
 * @type {number}
 */
const LOCK_MS = 90000;

/**
 * AI を打ち切る時刻を、持ち時間の終わり（ctx.deadline）の何ミリ秒前にするか。書き込みと応答の時間を残す
 * @type {number}
 */
const AI_MARGIN_MS = 3000;

/**
 * @type {number}
 */
const REGEN_LIMIT = 3;

/**
 * 献立を作る
 * @param {Object} body 画面から送られた JSON（requestId は L03 wrap が確かめ済み）
 * @param {Object} ctx L03 wrap が作る（uid・householdId・member・isHost・isAdmin・deadline・requestId）
 * @returns {Promise<Object>} 画面に返す値（{ ok: true, data: 返す値 } になる）
 * try - catch：失敗したら finally で #unlock(token)。Function が強制終了して finally が動かなくても、印は expiresAt（90秒）で切れるので、次の作成で上書きできる。ApiError はそのまま投げる（L03 wrap がエラーの応答にする）
 * 処理内容詳細：内部設計書 Ver.1.12「F04 createMenu.js」
 */
export async function handler(body, ctx) {
  // ログインの確認は L03 wrap が済ませている（ctx.uid・ctx.householdId・ctx.member・ctx.isHost・ctx.isAdmin）
  throw new Error('未実装：createMenu.js handler');
}

/**
 * 作成中の印を付ける
 * @param {string} householdId
 * @param {string} date
 * @param {string} uid
 * @param {string} token
 * @param {string} requestId
 * @returns {Promise<void>}
 * @throws ApiError(409)
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.12「F04 createMenu.js」
 */
async function lock(householdId, date, uid, token, requestId) {
  throw new Error('未実装：lock');
}

/**
 * 作成中の印を外す（自分の印だけ）
 * @param {string} householdId
 * @param {string} date
 * @param {string} token
 * @returns {Promise<void>}
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.12「F04 createMenu.js」
 */
async function unlock(householdId, date, token) {
  throw new Error('未実装：unlock');
}
