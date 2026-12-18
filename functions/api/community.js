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

import { auth, db, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest } from '../lib/http.js';
import { requireHost, requireAdmin } from '../lib/auth.js';
import ngWords from '../data/ngWords.json' with { type: 'json' };

const ngList = Array.isArray(ngWords) ? ngWords : ngWords?.words||[];

function hasNgWord(text){
  const lower = String(text || '').toLocaleLowerCase();
  return ngList.some((w) => w && lower.includes(String(w).toLocaleLowerCase()));
}

function isSafeDocId(id) {
  return typeof id === 'string' && id.trim().length > 0 && !id.includes('/');
}

function parseTargetPath(targetPath) {
  if (typeof targetPath !== 'string') throw new ApiError(400, 'E99');
  const parts = targetPath.split('/').filter(Boolean);

  // recipes/{id}
  if (parts.length === 2 && parts[0] === 'recipes' && isSafeDocId(parts[1])) {
    return {
      targetKey: `recipe_${parts[1]}`,
      targetPath: `recipes/${parts[1]}`,
      docRef: db.doc(`recipes/${parts[1]}`),
    };
  }

  // recipes/{id}/comments/{commentId}
  if (
    parts.length === 4 &&
    parts[0] === 'recipes' &&
    parts[2] === 'comments' &&
    isSafeDocId(parts[1]) &&
    isSafeDocId(parts[3])
  ) {
    return {
      targetKey: `comment_${parts[1]}_${parts[3]}`,
      targetPath: `recipes/${parts[1]}/comments/${parts[3]}`,
      docRef: db.doc(`recipes/${parts[1]}/comments/${parts[3]}`),
    };
  }

  throw new ApiError(400, 'E99');
}

//1.comment：200文字まで、NGワードは04.E03。recipes/{id}/commentsに書く。受付の記録（finishRequest）も同じ書き込みに入れる。
async function handleComment(body,ctx) {
 const recipeId = body?.resipeId;
 if(!isSafeDocId(recipeId)){
  throw new ApiError(400,'E99');
 } 

 const text = String(body?.text ?? '').trim();
 if(!text || text.length > 200){
  throw new ApiError(400,'07.E02');
 }
 if(hasNgWord(text)){
  throw new ApiError(400,'04.E03');
 }

 const commentRef = db.collection(`recipes/${recipeId}/comments`).doc();
 const batch = db.batch();

 batch.set(
  commentRef,{
    text,
    authorUid: ctx.uid,
    authorName: ctx.member?.name ?? ctx.member?.displayName ?? null,
    hidden: false,
    createdAt: FieldValue.serverTimestamp(),
  }
 );

 const result = {
  commentId: commentRef.id,
  recipeId,
 };
 finishRequest(batch, ctx, result);
 await batch.commit();

 return result;
}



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
