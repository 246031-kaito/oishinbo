/**
 * F12 adminTask.js — 管理者の手動の処理（月の集計のやり直し）
 * 内部設計書 Ver.1.12「F12 adminTask.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：管理メニュー（P16）から、定期処理の状態を見る・月の集計をやり直す。F11 は定期処理なので画面から呼べない（POST の body を受け取れない）ため、手動の入口をこのファイルに分ける。画面：12b 管理メニュー。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js、F11 monthlyHealth.js
 * 使われているシート：P16 AdminMenuView.vue
 * 利用するモジュール（実装するときに import する）：../lib/admin.js, ../lib/auth.js, ../lib/http.js, ../jobs/monthlyHealth.js（runMonthly）
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）。入口は functions/index.js（L03 wrap で包む）
 */

import { db, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest } from '../lib/http.js';
import { requireHost, requireAdmin } from '../lib/auth.js';
import { runMonthly } from '../jobs/monthlyHealth.js';

/**
 * action（status・rerunMonthly）で分ける
 * @param {Object} body 画面から送られた JSON（requestId は L03 wrap が確かめ済み）
 * @param {Object} ctx L03 wrap が作る（uid・householdId・member・isHost・isAdmin・deadline・requestId）
 * @returns {Promise<Object>} 画面に返す値（{ ok: true, data: 返す値 } になる）
 * try - catch：ApiError はそのまま投げる（L03 wrap が { code, messageId } の応答にする）。それ以外の Error は wrap が 500・E99 にしてログに残す
 * 処理内容詳細：内部設計書 Ver.1.12「F12 adminTask.js」
 */
export async function handler(body, ctx) {
  // ログインの確認は L03 wrap が済ませている（ctx.uid・ctx.householdId・ctx.member・ctx.isHost・ctx.isAdmin）
  throw new Error('未実装：adminTask.js handler');
}
