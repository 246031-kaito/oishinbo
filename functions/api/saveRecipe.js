/**
 * F07 saveRecipe.js — レシピの投稿
 * 内部設計書 Ver.1.12「F07 saveRecipe.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：レシピの新規保存・下書き・編集・削除。成分表と g 換算表から1人前の栄養素・材料費を計算し、アレルゲンと栄養タグを付け、NGワードを確認する。公開範囲に合わせて検索用データを作る。写真は画面が一時フォルダ（tmp）に送ったものを、保存に成功したときだけ正式な場所に移す。画面：13 レシピ投稿・04 レシピ詳細。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js、K02 nutrition.js
 * 使われているシート：P10 RecipeDetailView.vue、P18 RecipePostView.vue
 * 利用するモジュール（実装するときに import する）：../lib/admin.js, ../lib/auth.js, ../lib/http.js, ../shared/nutrition.js, ../shared/data/foods.json・gram.json・allergens.json・prices.json, ../data/ngWords.json
 *   （JSON は  import foods from '../shared/data/foods.json' with { type: 'json' };  のように with を付けて読む）
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）。入口は functions/index.js（L03 wrap で包む）
 */

import { db, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest } from '../lib/http.js';
import { requireHost, requireAdmin } from '../lib/auth.js';

/**
 * action（save・delete）で分ける
 * @param {Object} body 画面から送られた JSON（requestId は L03 wrap が確かめ済み）
 * @param {Object} ctx L03 wrap が作る（uid・householdId・member・isHost・isAdmin・deadline・requestId）
 * @returns {Promise<Object>} 画面に返す値（{ ok: true, data: 返す値 } になる）
 * try - catch：写真のコピーに失敗 → 500（E99）。tmp はそのまま残す（画面は答えが決まった失敗のときだけ消す。残っても F10 が消す）
 * 処理内容詳細：内部設計書 Ver.1.12「F07 saveRecipe.js」
 */
export async function handler(body, ctx) {
  // ログインの確認は L03 wrap が済ませている（ctx.uid・ctx.householdId・ctx.member・ctx.isHost・ctx.isAdmin）
  throw new Error('未実装：saveRecipe.js handler');
}
