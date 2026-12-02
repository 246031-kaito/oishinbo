/**
 * F08 community.js — コメント・通報・管理
 * 内部設計書 Ver.1.12「F08 community.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：レシピへのコメント、レシピ・コメントの通報、管理者による非表示・問題なしの対応。画面：04・12b。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js
 * 使われているシート：P10 RecipeDetailView.vue、P16 AdminMenuView.vue
 * 利用するモジュール（実装するときに import する）：../lib/admin.js, ../lib/auth.js, ../lib/http.js, ../data/ngWords.json（with { type: 'json' } を付けて import）
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）。入口は functions/index.js（L03 wrap で包む）
 */

import { db, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest } from '../lib/http.js';
import { requireHost, requireAdmin } from '../lib/auth.js';

/**
 * action（comment・report・moderate）で分ける
 * @param {Object} body 画面から送られた JSON（requestId は L03 wrap が確かめ済み）
 * @param {Object} ctx L03 wrap が作る（uid・householdId・member・isHost・isAdmin・deadline・requestId）
 * @returns {Promise<Object>} 画面に返す値（{ ok: true, data: 返す値 } になる）
 * try - catch：ApiError はそのまま投げる（L03 wrap が { code, messageId } の応答にする）。それ以外の Error は wrap が 500・E99 にしてログに残す
 * 処理内容詳細：内部設計書 Ver.1.12「F08 community.js」
 */
export async function handler(body, ctx) {
  // ログインの確認は L03 wrap が済ませている（ctx.uid・ctx.householdId・ctx.member・ctx.isHost・ctx.isAdmin）
  throw new Error('未実装：community.js handler');
}
