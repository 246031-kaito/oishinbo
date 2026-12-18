/**
 * F09 deleteAccount.js — アカウントの削除・ホストの引き継ぎ
 * 内部設計書 Ver.1.12「F09 deleteAccount.js」
 *
 * 処理概要：アカウントを削除する。ホストは、ほかのファミリーにホストを引き継いで
 * 自分だけ削除するか、世帯ごと削除する。画面：12c。
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js
 */

import { db, auth, bucket, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest, log } from '../lib/http.js';
import { requireHost } from '../lib/auth.js';

const BATCH_SIZE = 400;
const DEADLINE_MARGIN_MS = 3000;

/**
 * 世帯配下で一括削除するサブコレクション名
 * ※ members を消すと続きの呼び出しでホスト判定が変わるため、必ず最後に置く
 */
const HOUSEHOLD_SUBCOLLECTIONS = [
  'meals',
  'scores',
  'menus',
  'myMenus',
  'healthSummaries',
  'achievements',
  'goalHistory',
  'notices',
  'searchIndex',
  'invites',
  'shoppingLists',
  'members',
];

function isNearDeadline(ctx) {
  if (!ctx?.deadline) return false;
  return Date.now() >= ctx.deadline - DEADLINE_MARGIN_MS;
}

/**
 * ユーザーを削除する（すでに消えていれば何もしない）
 */
async function safeDeleteAuthUser(uid, ctx) {
  try {
    await auth.deleteUser(uid);
  } catch (e) {
    if (e?.code === 'auth/user-not-found') {
      return;
    }
    log('WARN', {
      fn: 'deleteAccount',
      requestId: ctx?.requestId,
      uid,
      step: 'deleteAuthUser',
      msg: String(e),
    });
    throw e;
  }
}

/**
 * サブコレクションのおおよその残件数を返す
 */
async function countRemaining(hhRef) {
  let total = 0;
  for (const colName of HOUSEHOLD_SUBCOLLECTIONS) {
    try {
      const snap = await hhRef.collection(colName).count().get();
      total += snap.data().count || 0;
    } catch {
      const fallback = await hhRef.collection(colName).limit(BATCH_SIZE).get();
      total += fallback.size;
    }
  }
  return total || 1;
}

/**
 * 1. ホストの引き継ぎ（mode: 'transfer'）
 *    ホストを引き継いだうえで、自分自身のアカウント（member・users・Auth）を削除する
 */
async function handleTransfer(body, ctx) {
  requireHost(ctx);
  const { newHostId } = body || {};
  const hid = ctx.householdId;
  if (!hid || !newHostId || typeof newHostId !== 'string') {
    throw new ApiError(400, '12c.E01');
  }

  const hhRef = db.collection('households').doc(hid);
  const newHostRef = hhRef.collection('members').doc(newHostId);
  const myMemberId = ctx.member?.id || ctx.uid;
  const myMemberRef = hhRef.collection('members').doc(myMemberId);
  const result = { transferred: true, deleted: true, newHostId };

  await db.runTransaction(async (tx) => {
    const [hhSnap, newHostSnap, mySnap] = await Promise.all([
      tx.get(hhRef),
      tx.get(newHostRef),
      tx.get(myMemberRef),
    ]);

    if (!hhSnap.exists) throw new ApiError(404, 'E92');
    if (hhSnap.data()?.deleting) throw new ApiError(409, 'E93');

    // newHostId がファミリーのアカウントであることを確認（12c.E01）
    if (!newHostSnap.exists) throw new ApiError(400, '12c.E01');
    const newHostData = newHostSnap.data();
    if (newHostData?.type !== 'family' || !newHostData?.uid) {
      throw new ApiError(400, '12c.E01');
    }

    // type を入れ替え、hostUid を書き換える（自分の member は退会済みにして uid を外す）
    tx.update(newHostRef, {
      type: 'host',
      updatedAt: FieldValue.serverTimestamp(),
    });
    if (mySnap.exists) {
      tx.update(myMemberRef, {
        type: 'family',
        status: 'withdrawn',
        uid: null,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
    tx.update(hhRef, {
      hostUid: newHostData.uid,
      updatedAt: FieldValue.serverTimestamp(),
    });

    // 自分の users/{uid} を削除
    tx.delete(db.collection('users').doc(ctx.uid));

    // 受付の記録も同じトランザクションで書く
    finishRequest(tx, ctx, result);
  });

  // 最後に Auth ユーザーを削除
  await safeDeleteAuthUser(ctx.uid, ctx);

  return result;
}

/**
 * 2. 世帯ごと削除（mode: 'household'）
 */
async function handleHousehold(body, ctx) {
  const hid = ctx.householdId;
  if (!hid) {
    // すでに世帯がない場合（2回目など）は Auth ユーザー削除のみ行う
    await safeDeleteAuthUser(ctx.uid, ctx);
    return { deleted: true, remaining: 0 };
  }

  const hhRef = db.collection('households').doc(hid);

  // T15：deleting: { by, startedAt } を付ける（もう付いていれば同じ人の続きなら許可）
  let isResumingBySameUser = false;
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(hhRef);
    if (!snap.exists) {
      isResumingBySameUser = true;
      return;
    }
    const data = snap.data();
    if (data?.deleting) {
      if (data.deleting.by && data.deleting.by !== ctx.uid) {
        throw new ApiError(409, 'E93');
      }
      isResumingBySameUser = data.deleting.by === ctx.uid;
      return;
    }
    // 初回のみホストであることを確認
    requireHost(ctx);
    tx.update(hhRef, {
      deleting: {
        by: ctx.uid,
        startedAt: FieldValue.serverTimestamp(),
      },
      updatedAt: FieldValue.serverTimestamp(),
    });
  });

  if (!isResumingBySameUser) {
    requireHost(ctx);
  }

  // 世帯のサブコレクションを 400 件ずつ削除（deadline の 3 秒前で中断）
  for (const colName of HOUSEHOLD_SUBCOLLECTIONS) {
    const colRef = hhRef.collection(colName);
    while (true) {
      if (isNearDeadline(ctx)) {
        const remaining = await countRemaining(hhRef);
        return { deleted: false, remaining };
      }

      const snap = await colRef.limit(BATCH_SIZE).get();
      if (snap.empty) break;

      // members を消す前に、ファミリーの users.householdId を null に戻しておく
      const batch = db.batch();
      if (colName === 'members') {
        for (const docSnap of snap.docs) {
          const mData = docSnap.data();
          if (mData?.uid && mData.uid !== ctx.uid) {
            batch.set(
              db.collection('users').doc(mData.uid),
              { householdId: null, updatedAt: FieldValue.serverTimestamp() },
              { merge: true },
            );
          }
          batch.delete(docSnap.ref);
        }
      } else {
        for (const docSnap of snap.docs) {
          batch.delete(docSnap.ref);
        }
      }
      await batch.commit();
    }
  }

  // 世帯内のみのレシピと写真を削除
  const recipesCol = db.collection('recipes');
  while (true) {
    if (isNearDeadline(ctx)) {
      const restSnap = await recipesCol
        .where('householdId', '==', hid)
        .where('visibility', '==', 'household')
        .count()
        .get()
        .catch(() => null);
      const remaining = restSnap?.data()?.count || 1;
      return { deleted: false, remaining };
    }
    const snap = await recipesCol
      .where('householdId', '==', hid)
      .where('visibility', '==', 'household')
      .limit(BATCH_SIZE)
      .get();
    if (snap.empty) break;

    const batch = db.batch();
    for (const docSnap of snap.docs) {
      const rData = docSnap.data();
      if (rData?.authorUid) {
        try {
          await bucket().deleteFiles({
            prefix: `recipeImages/${rData.authorUid}/${docSnap.id}/`,
            force: true,
          });
        } catch (e) {
          log('WARN', {
            fn: 'deleteAccount',
            requestId: ctx.requestId,
            uid: ctx.uid,
            step: 'deleteRecipePhotos',
            msg: String(e),
          });
        }
      }
      batch.delete(docSnap.ref);
    }
    await batch.commit();
  }

  // households/{hid} と自分の users/{uid} を削除し、受付記録を保存
  const result = { deleted: true, remaining: 0 };
  const finalBatch = db.batch();
  finalBatch.delete(hhRef);
  finalBatch.delete(db.collection('users').doc(ctx.uid));
  finishRequest(finalBatch, ctx, result);
  await finalBatch.commit();

  // 最後に Auth ユーザーを削除
  await safeDeleteAuthUser(ctx.uid, ctx);
  return result;
}

/**
 * 3. 自分だけ削除（mode: 'self'）
 */
async function handleSelf(body, ctx) {
  const hid = ctx.householdId;
  const result = { deleted: true };

  // ホストは引き継ぎまたは世帯ごと削除を選ぶ必要がある
  if (ctx.isHost && hid) {
    throw new ApiError(400, '12c.E01');
  }

  const batch = db.batch();

  // ファミリー：自分の member を「退会済み」にして uid を外す（家族の記録は残す）
  if (hid) {
    const membersCol = db.collection('households').doc(hid).collection('members');
    const mySnap = await membersCol.where('uid', '==', ctx.uid).limit(5).get();
    for (const docSnap of mySnap.docs) {
      batch.update(docSnap.ref, {
        status: 'withdrawn',
        uid: null,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
  }

  batch.delete(db.collection('users').doc(ctx.uid));
  finishRequest(batch, ctx, result);
  await batch.commit();

  // 最後に Auth ユーザーを削除
  await safeDeleteAuthUser(ctx.uid, ctx);
  return result;
}

/**
 * mode（self・transfer・household）で分ける
 * @param {Object} body 画面から送られた JSON（requestId は L03 wrap が確かめ済み）
 * @param {Object} ctx L03 wrap が作る（uid・householdId・member・isHost・isAdmin・deadline・requestId）
 * @returns {Promise<Object>} 画面に返す値（{ ok: true, data: 返す値 } になる）
 */
export async function handler(body, ctx) {
  const { mode } = body || {};

  if (mode === 'transfer') return handleTransfer(body, ctx);
  if (mode === 'household') return handleHousehold(body, ctx);
  if (mode === 'self') return handleSelf(body, ctx);

  throw new ApiError(400, '12c.E01');
}