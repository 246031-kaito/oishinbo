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

const ngList = Array.isArray(ngWords) ? ngWords : ngWords?.words || [];

function hasNgWord(text) {
  const lower = String(text || '').toLowerCase();
  return ngList.some((w) => w && lower.includes(String(w).toLowerCase()));
}

function isSafeDocId(id) {
  return typeof id === 'string' && id.trim().length > 0 && !id.includes('/');
}

function parseTargetPath(targetPath) {
  if (typeof targetPath !== 'string') throw new ApiError(400, 'E99');
  const parts = targetPath.split('/').filter(Boolean);

  if (parts.length === 2 && parts[0] === 'recipes' && isSafeDocId(parts[1])) {
    return {
      targetKey: `recipe_${parts[1]}`,
      targetPath: `recipes/${parts[1]}`,
      docRef: db.doc(`recipes/${parts[1]}`),
    };
  }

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

async function resolveAuthorName(ctx) {
  const memberName = ctx?.member?.displayName;
  if (typeof memberName === 'string' && memberName.trim()) {
    return memberName.trim();
  }

  try {
    const userRecord = await auth.getUser(ctx.uid);
    if (typeof userRecord?.displayName === 'string' && userRecord.displayName.trim()) {
      return userRecord.displayName.trim();
    }
  } catch {
    // Auth 側に表示名がない場合は null にフォールバック
  }

  return null;
}

//1.comment：200文字まで、NGワードは 04.E03。recipes/{id}/comments に書く。受付の記録（finishRequest）も同じ書き込みに入れる。
async function handleComment(body, ctx) {
  const recipeId = body?.recipeId;
  if (!isSafeDocId(recipeId)) {
    throw new ApiError(400, 'E99');
  }

  const text = String(body?.text ?? '').trim();
  if (!text || text.length > 200) {
    throw new ApiError(400, '07.E02');
  }
  if (hasNgWord(text)) {
    throw new ApiError(400, '04.E03');
  }

  const recipeRef = db.collection('recipes').doc(recipeId);
  const recipeSnap = await recipeRef.get();
  if (!recipeSnap.exists) {
    throw new ApiError(404, 'E99');
  }

  const recipeData = recipeSnap.data() || {};
  if (recipeData.visibility === 'household') {
    requireHost(ctx);
    if (recipeData.householdId && recipeData.householdId !== ctx.householdId) {
      throw new ApiError(403, 'E91');
    }
  }

  const authorName = await resolveAuthorName(ctx);
  const commentRef = recipeRef.collection('comments').doc();
  const batch = db.batch();

  batch.set(commentRef, {
    text,
    authorUid: ctx.uid,
    authorName,
    hidden: false,
    createdAt: FieldValue.serverTimestamp(),
  });

  const result = {
    commentId: commentRef.id,
    recipeId,
  };
  finishRequest(batch, ctx, result);
  await batch.commit();

  return result;
}

//2.report：トランザクション（T09）で reports/{対象}_{uid} を読み、もうあれば書かずに { alreadyReported: true } を返す。なければ { targetPath, reason, by } を書き、3件たまったら自動で非表示にする。
async function handleReport(body, ctx) {
  const { targetKey, targetPath, docRef } = parseTargetPath(body?.targetPath);
  const reason = String(body?.reason ?? '').trim();
  if (!reason) {
    throw new ApiError(400, 'E99');
  }

  const reportRef = db.doc(`reports/${targetKey}_${ctx.uid}`);

  return db.runTransaction(async (tx) => {
    const [existingSnap, targetSnap, reportsSnap] = await Promise.all([
      tx.get(reportRef),
      tx.get(docRef),
      tx.get(db.collection('reports').where('targetPath', '==', targetPath)),
    ]);

    if (existingSnap.exists) {
      const result = { alreadyReported: true };
      finishRequest(tx, ctx, result);
      return result;
    }

    if (!targetSnap.exists) {
      throw new ApiError(404, 'E99');
    }

    tx.set(reportRef, {
      targetPath,
      reason,
      by: ctx.uid,
      status: 'open',
      createdAt: FieldValue.serverTimestamp(),
    });

    const totalReports = reportsSnap.size + 1;
    const reviewedOk = targetSnap.get('reviewedOk') === true;
    let hidden = targetSnap.get('hidden') === true;

    if (!reviewedOk && totalReports >= 3) {
      tx.update(docRef, {
        hidden: true,
        updatedAt: FieldValue.serverTimestamp(),
      });
      hidden = true;
    }

    const result = {
      alreadyReported: false,
      reportCount: totalReports,
      hidden,
    };
    finishRequest(tx, ctx, result);
    return result;
  });
}

//3.moderate：requireAdmin。hide なら対象に hidden: true、reports の status を "hidden"。 ok なら対象の hidden を false に戻し、その対象の reports をすべて status: "ok" にする。同じトランザクションで行う。
async function handleModerate(body, ctx) {
  requireAdmin(ctx);

  const decision = body?.decision;
  if (decision !== 'hide' && decision !== 'ok') {
    throw new ApiError(400, 'E99');
  }

  const { targetPath, docRef } = parseTargetPath(body?.targetPath);

  return db.runTransaction(async (tx) => {
    const [targetSnap, reportsSnap] = await Promise.all([
      tx.get(docRef),
      tx.get(db.collection('reports').where('targetPath', '==', targetPath)),
    ]);

    if (!targetSnap.exists) {
      throw new ApiError(404, 'E99');
    }

    if (decision === 'hide') {
      tx.update(docRef, {
        hidden: true,
        updatedAt: FieldValue.serverTimestamp(),
      });
      for (const doc of reportsSnap.docs) {
        tx.update(doc.ref, {
          status: 'hidden',
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
    } else {
      tx.update(docRef, {
        hidden: false,
        reviewedOk: true,
        updatedAt: FieldValue.serverTimestamp(),
      });
      for (const doc of reportsSnap.docs) {
        tx.update(doc.ref, {
          status: 'ok',
          updatedAt: FieldValue.serverTimestamp(),
        });
      }
    }

    const result = {
      targetPath,
      decision,
      hidden: decision === 'hide',
      reviewedOk: decision === 'ok' ? true : targetSnap.get('reviewedOk') === true,
    };
    finishRequest(tx, ctx, result);
    return result;
  });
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
  //ログインの確認は L03 wrap が済ませている（ctx.uid・ctx.householdId・ctx.member・ctx.isHost・ctx.isAdmin）
  const action = body?.action;
  if (action === 'comment') return handleComment(body, ctx);
  if (action === 'report') return handleReport(body, ctx);
  if (action === 'moderate') return handleModerate(body, ctx);
  throw new ApiError(400, 'E99');
}