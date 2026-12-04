/**
 * F06 recordMeal.js — 食事の記録
 * 内部設計書 Ver.1.12「F06 recordMeal.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：食事記録を保存する。「作った」の記録（食べた人×量）、品名からのAI推定、外食の種類の平均値、いつものメニュー、前回と同じ、修正・削除、給食の取り消し。栄養素の計算をサーバーで行い、ファミリーは自分の記録だけ変えられる。画面：05・09。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js、L04 gemini.js、K02 nutrition.js
 * 使われているシート：P11 CookedSheet.vue、P12 MealLogView.vue
 * 利用するモジュール（実装するときに import する）：../lib/admin.js, ../lib/auth.js, ../lib/http.js, ../lib/gemini.js, ../shared/nutrition.js, ../shared/data/averageMeals.json（with { type: 'json' } を付けて import）
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）。入口は functions/index.js（L03 wrap で包む）
 */

import { db, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest } from '../lib/http.js';
import { requireHost, requireAdmin } from '../lib/auth.js';

/**
 * action で分ける
 * @param {Object} body 画面から送られた JSON（requestId は L03 wrap が確かめ済み）
 * @param {Object} ctx L03 wrap が作る（uid・householdId・member・isHost・isAdmin・deadline・requestId）
 * @returns {Promise<Object>} 画面に返す値（{ ok: true, data: 返す値 } になる）
 * try - catch：ApiError はそのまま投げる（L03 wrap が { code, messageId } の応答にする）。それ以外の Error は wrap が 500・E99 にしてログに残す
 * 処理内容詳細：内部設計書 Ver.1.12「F06 recordMeal.js」
 */
export async function handler(body, ctx) {
  // ログインの確認は L03 wrap が済ませている（ctx.uid・ctx.householdId・ctx.member・ctx.isHost・ctx.isAdmin）
  throw new Error('未実装：recordMeal.js handler');
}

/**
 * 品名から栄養を推定する
 * @param {string} itemName
 * @returns {Promise<Object>}
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.12「F06 recordMeal.js」
 */
async function estimate(itemName) {
  throw new Error('未実装：estimate');
}
