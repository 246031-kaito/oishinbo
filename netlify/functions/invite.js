/**
 * F03 invite.js — 招待リンク（発行・確認・参加）
 * 内部設計書 Ver.1.9「F03 invite.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：ホストが家族用の招待リンクを作り、家族がリンクから世帯に参加する。コードは推測されにくい文字列にし、24時間で期限切れにする。画面：12 設定・14・08 世帯参加。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js
 * 使われているシート：P04 memberEditPage.js、P06 joinFamilyPage.js、P15 settingsPage.js
 * 利用するモジュール（実装するときに import する）：_lib/admin.js, _lib/auth.js, _lib/http.js, node:crypto
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）
 */

/**
 * @type {number}
 */
const EXPIRE_MS = 24 * 60 * 60 * 1000;

/**
 * 同じ IP からの確認は1時間に5回まで
 * @type {number}
 */
const VERIFY_LIMIT = 5;

/**
 * action（issue・verify・join）で分ける
 * @param {Object} event （HTTP リクエスト。body は JSON）
 * @param {Object} context
 * @returns {Promise<{ statusCode, body }>}
 * try - catch：ApiError → http.fail（code・messageId）。それ以外の Error → 500・E99（ログに残す）
 * 処理内容詳細：内部設計書 Ver.1.9「F03 invite.js」
 */
export const handler = async (event, context) => {
  throw new Error('未実装：invite.js handler');
};

/**
 * リンクを作る
 * @param {Object} ctx
 * @param {string} memberId
 * @returns {Promise<Object>}
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.9「F03 invite.js」
 */
async function issue(ctx, memberId) {
  throw new Error('未実装：issue');
}

/**
 * コードを確認する
 * @param {string} code
 * @param {string} ip
 * @returns {Promise<Object>}
 * @throws ApiError
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.9「F03 invite.js」
 */
async function verify(code, ip) {
  throw new Error('未実装：verify');
}

/**
 * 参加する
 * @param {Object} ctx
 * @param {Object} body
 * @returns {Promise<Object>}
 * @throws ApiError
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.9「F03 invite.js」
 */
async function join(ctx, body) {
  throw new Error('未実装：join');
}
