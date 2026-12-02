/**
 * F02 saveMember.js — 家族メンバーの追加・編集・削除
 * 内部設計書 Ver.1.12「F02 saveMember.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：家族の追加・編集・削除。年齢やBMIのルールを確認し、目標値を計算して保存する。目標が変わったときは目標履歴を足す（過去の記録はその時点の目標で評価するため）。画面：14 家族メンバー編集・12 設定（長期休み）。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js、K03 goals.js
 * 使われているシート：P04 MemberEditView.vue
 * 利用するモジュール（実装するときに import する）：../lib/admin.js, ../lib/auth.js, ../lib/http.js, ../shared/goals.js
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）。入口は functions/index.js（L03 wrap で包む）
 */

import { db, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest } from '../lib/http.js';
import { requireHost, requireAdmin } from '../lib/auth.js';

/**
 * action ごとに処理する
 * @param {Object} body 画面から送られた JSON（requestId は L03 wrap が確かめ済み）
 * @param {Object} ctx L03 wrap が作る（uid・householdId・member・isHost・isAdmin・deadline・requestId）
 * @returns {Promise<Object>} 画面に返す値（{ ok: true, data: 返す値 } になる）
 * try - catch：ApiError はそのまま投げる（L03 wrap が { code, messageId } の応答にする）。それ以外の Error は wrap が 500・E99 にしてログに残す
 * 処理内容詳細：内部設計書 Ver.1.12「F02 saveMember.js」
 */
export async function handler(body, ctx) {
  // ログインの確認は L03 wrap が済ませている（ctx.uid・ctx.householdId・ctx.member・ctx.isHost・ctx.isAdmin）
  throw new Error('未実装：saveMember.js handler');
}
