/**
 * F07 saveRecipe.js — レシピの投稿
 * 内部設計書 Ver.1.9「F07 saveRecipe.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：レシピの新規保存・下書き・編集・削除。成分表と g 換算表から1人前の栄養素・材料費を計算し、アレルゲンと栄養タグを付け、NGワードを確認する。公開範囲に合わせて検索用データを作る。写真は画面が一時フォルダ（tmp）に送ったものを、保存に成功したときだけ正式な場所に移す。画面：13 レシピ投稿・04 レシピ詳細。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js、K02 nutrition.js
 * 使われているシート：P10 recipeDetailPage.js、P18 recipePostPage.js
 * 利用するモジュール（実装するときに import する）：_lib/admin.js, _lib/auth.js, _lib/http.js, shared/nutrition.js, /data/foods.json, gram.json, allergens.json, prices.json, _data/ngWords.json
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）
 */

/**
 * action（save・delete）で分ける
 * @param {Object} event （HTTP リクエスト。body は JSON）
 * @param {Object} context
 * @returns {Promise<{ statusCode, body }>}
 * try - catch：写真のコピーに失敗 → 500（E99）。tmp はそのまま残し、画面が消す（残っても F10 が消す）
 * 処理内容詳細：内部設計書 Ver.1.9「F07 saveRecipe.js」
 */
export const handler = async (event, context) => {
  throw new Error('未実装：saveRecipe.js handler');
};
