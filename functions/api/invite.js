/**
 * F03 invite.js — 招待リンク（発行・確認・参加）
 * 内部設計書 Ver.1.12「F03 invite.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：ホストが家族用の招待リンクを作り、家族がリンクから世帯に参加する。コードは推測されにくい文字列にし、24時間で期限切れにする。画面：12 設定・14・08 世帯参加。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js
 * 使われているシート：P04 MemberEditView.vue、P06 JoinFamilyView.vue、P15 SettingsView.vue
 * 利用するモジュール（実装するときに import する）：../lib/admin.js, ../lib/auth.js, ../lib/http.js, node:crypto
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）。入口は functions/index.js（L03 wrap で包む）
 */

import { db, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest } from '../lib/http.js';
import { requireHost, requireAdmin } from '../lib/auth.js';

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
 * @param {Object} body 画面から送られた JSON（requestId は L03 wrap が確かめ済み）
 * @param {Object} ctx L03 wrap が作る（uid・householdId・member・isHost・isAdmin・deadline・requestId）
 * @returns {Promise<Object>} 画面に返す値（{ ok: true, data: 返す値 } になる）
 * try - catch：ApiError はそのまま投げる（L03 wrap が { code, messageId } の応答にする）。それ以外の Error は wrap が 500・E99 にしてログに残す
 * 処理内容詳細：内部設計書 Ver.1.12「F03 invite.js」
 */
export async function handler(body, ctx) {
  // ログインの確認は L03 wrap が済ませている（ctx.uid・ctx.householdId・ctx.member・ctx.isHost・ctx.isAdmin）
  throw new Error('未実装：invite.js handler');
}

/**
 * リンクを作る
 * @param {Object} ctx
 * @param {string} memberId
 * @returns {Promise<Object>}
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.12「F03 invite.js」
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
 * 処理内容詳細：内部設計書 Ver.1.12「F03 invite.js」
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
 * 処理内容詳細：内部設計書 Ver.1.12「F03 invite.js」
 */
async function join(ctx, body) {
  throw new Error('未実装：join');
}
