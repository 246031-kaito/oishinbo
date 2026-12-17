/**
 * F02 saveMember.js — 家族メンバーの追加・編集・削除
 * 内部設計書 Ver.1.12「F02 saveMember.js」
 */

import { FieldPath } from 'firebase-admin/firestore';
import { db, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest } from '../lib/http.js';
import { requireHost } from '../lib/auth.js';
import { calcAge, calcTargets, defaultBody, bmi } from '../shared/goals.js';
import { todayKey } from '../shared/dateJst.js';

// 目標オブジェクトが前と変わったか比較する
function isTargetsChanged(prev, next) {
  if (!prev && !next) return false;
  if (!prev || !next) return true;
  const keys = ['energy', 'protein', 'fat', 'carbs', 'fiber', 'calcium', 'iron', 'salt'];
  return keys.some((k) => prev[k] !== next[k]);
}

// サブコレクション（meals）の該当メンバー記録を500件ずつ削除
async function deleteMemberRecords(householdRef, collectionName, memberId) {
  while (true) {
    const snap = await householdRef
      .collection(collectionName)
      .where('memberId', '==', memberId)
      .limit(500)
      .get();

    if (snap.empty) break;

    const batch = db.batch();
    snap.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();

    if (snap.size < 500) break;
  }
}

// scores の書類 ID は {date}_{メンバーID}。ID の終わりで見分けて、500件ずつ消す
async function deleteScores(householdRef, memberId) {
  const suffix = `_${memberId}`;
  let last = null;
  for (;;) {
    let q = householdRef.collection('scores').orderBy(FieldPath.documentId()).limit(500);
    if (last) q = q.startAfter(last);
    const snap = await q.get();
    if (snap.empty) return;

    const batch = db.batch();
    snap.docs.filter((d) => d.id.endsWith(suffix)).forEach((d) => batch.delete(d.ref));
    await batch.commit();

    last = snap.docs[snap.docs.length - 1];
    if (snap.size < 500) return;
  }
}

// メンバー配下の goalHistory を500件ずつ削除
async function deleteGoalHistory(memberRef) {
  while (true) {
    const snap = await memberRef.collection('goalHistory').limit(500).get();
    if (snap.empty) break;

    const batch = db.batch();
    snap.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();

    if (snap.size < 500) break;
  }
}

// vacations 配列の形式チェックと整形
function sanitizeVacations(rawList) {
  return rawList.map((v) => {
    if (!v || typeof v.from !== 'string' || typeof v.to !== 'string') {
      throw new ApiError(400, 'E99');
    }
    if (v.to < v.from) {
      throw new ApiError(400, '13.E01');
    }
    return { from: v.from, to: v.to };
  });
}

export async function handler(body, ctx) {
  const { action } = body ?? {};
  if (!ctx.householdId) throw new ApiError(403, 'E99');

  const householdRef = db.collection('households').doc(ctx.householdId);
  const membersCol = householdRef.collection('members');
  const today = todayKey();

  // =========================================================
  // 1. 権限の確認（ホスト必須。ただし自分の登録情報の変更だけはファミリーも可）
  // =========================================================
  const targetMemberId = body.memberId ?? body.member?.id ?? null;
  const isVacationOnlyUpdate =
    action === 'update' &&
    !body.member &&
    (Array.isArray(body.vacations) || body.lunchType !== undefined || Array.isArray(body.lunchDays));

  const isSelfUpdate =
    action === 'update' &&
    !isVacationOnlyUpdate &&
    Boolean(targetMemberId) &&
    ctx.member?.id === targetMemberId;

  if (!isSelfUpdate) {
    requireHost(ctx);
  }

  // =========================================================
  // 2. action === 'update' かつ長期休み・給食設定だけの更新（13 設定画面）
  // =========================================================
  if (isVacationOnlyUpdate) {
    if (!targetMemberId || typeof targetMemberId !== 'string') {
      throw new ApiError(400, 'E99');
    }

    const memberRef = membersCol.doc(targetMemberId);
    const memberSnap = await memberRef.get();
    if (!memberSnap.exists) {
      throw new ApiError(404, 'E99');
    }

    const patch = { updatedAt: FieldValue.serverTimestamp() };
    if (Array.isArray(body.vacations)) {
      patch.vacations = sanitizeVacations(body.vacations);
    }
    if (body.lunchType !== undefined) {
      patch.lunchType = body.lunchType;
    }
    if (Array.isArray(body.lunchDays)) {
      patch.lunchDays = body.lunchDays;
    }

    const batch = db.batch();
    batch.update(memberRef, patch);
    finishRequest(batch, ctx, { id: targetMemberId });
    await batch.commit();

    return { id: targetMemberId };
  }

  // =========================================================
  // 3. action === 'create' または 'update'（家族の追加・編集）
  // =========================================================
  if (action === 'create' || action === 'update') {
    const input = body.member ?? body;
    const memberId = action === 'update' ? targetMemberId : membersCol.doc().id;

    if (!memberId || typeof memberId !== 'string') {
      throw new ApiError(400, 'E99');
    }

    const memberRef = membersCol.doc(memberId);
    let existingData = null;

    if (action === 'update') {
      const snap = await memberRef.get();
      if (!snap.exists) {
        throw new ApiError(404, 'E99');
      }
      existingData = snap.data();
    }

    const displayName = String(input.displayName ?? existingData?.displayName ?? '').trim();
    if (!displayName) {
      throw new ApiError(400, 'E99');
    }

    // 表示名（displayName）の重複チェック（15.E03）
    const dupSnap = await membersCol.where('displayName', '==', displayName).get();
    const hasDuplicate = dupSnap.docs.some((doc) => doc.id !== memberId);
    if (hasDuplicate) {
      throw new ApiError(409, '15.E03');
    }

    // 年齢・体格・目標のルール確認
    const birthDate = input.birthDate ?? existingData?.birthDate ?? '';
    const sex = input.sex ?? existingData?.sex ?? 'male';
    const age = calcAge(birthDate, today);
    const bodyDef = age !== null ? defaultBody(age, sex) : { height: 0, weight: 0 };

    const height = Number(input.height) > 0 ? Number(input.height) : bodyDef.height;
    const weight = Number(input.weight) > 0 ? Number(input.weight) : bodyDef.weight;

    // 18歳未満は目標を標準（keep）に固定
    let goal = input.goal ?? existingData?.goal ?? 'keep';
    if (age !== null && age < 18) {
      goal = 'keep';
    }

    // BMI 18.5 未満で「体重を減らす（lose）」なら 15.W01 のエラー
    const currentBmi = bmi(height, weight);
    if (goal === 'lose' && currentBmi > 0 && currentBmi < 18.5) {
      throw new ApiError(400, '15.W01');
    }

    // メンバー種別（type）：ファミリーが自分の情報を編集するときは種別（host/family/managed）を変えさせない
    const memberType =
      action === 'update' && !ctx.isHost
        ? (existingData?.type ?? 'family')
        : (input.type ?? existingData?.type ?? 'managed');

    // 保存するメンバーデータを作成（name と displayName は分けて保持）
    const nextMember = {
      ...(existingData ?? {}),
      id: memberId,
      name: String(input.name ?? existingData?.name ?? displayName).trim(),
      displayName,
      type: memberType,
      birthDate,
      sex,
      height,
      weight,
      activityLevel: input.activityLevel ?? existingData?.activityLevel ?? 'normal',
      goal,
      goalWidth: input.goalWidth ?? existingData?.goalWidth ?? 'normal',
      special: input.special ?? existingData?.special ?? '',
      allergens: Array.isArray(input.allergens) ? input.allergens : (existingData?.allergens ?? []),
      dislikes: Array.isArray(input.dislikes) ? input.dislikes : (existingData?.dislikes ?? []),
      lunchType: input.lunchType ?? existingData?.lunchType ?? 'none',
      lunchDays: Array.isArray(input.lunchDays) ? input.lunchDays : (existingData?.lunchDays ?? []),
      vacations: Array.isArray(input.vacations)
        ? sanitizeVacations(input.vacations)
        : (existingData?.vacations ?? []),
      updatedAt: FieldValue.serverTimestamp(),
    };
    if (action === 'create') {
      nextMember.createdAt = FieldValue.serverTimestamp();
    }

    // goals.calcTargets で目標を出し、前と違えば goalHistory/{今日} を足す
    const nextTargets = calcTargets(nextMember, today);
    nextMember.targets = nextTargets;

    const batch = db.batch();
    batch.set(memberRef, nextMember, { merge: true });

    if (nextTargets && isTargetsChanged(existingData?.targets, nextTargets)) {
      const historyRef = memberRef.collection('goalHistory').doc(today);
      batch.set(historyRef, {
        date: today,
        targets: nextTargets,
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    // 受付の記録（finishRequest）を本体と同じ書き込みに入れ、保存した member を返す
    finishRequest(batch, ctx, { member: nextMember });

    await batch.commit();
    return { member: nextMember };
  }

  // =========================================================
  // 4. action === 'delete'（家族の削除）
  // =========================================================
  if (action === 'delete') {
    if (!targetMemberId || typeof targetMemberId !== 'string') {
      throw new ApiError(400, 'E99');
    }

    const memberRef = membersCol.doc(targetMemberId);
    const snap = await memberRef.get();
    if (!snap.exists) {
      throw new ApiError(404, 'E99');
    }

    // ホストは削除できない
    const target = snap.data();
    if (target.type === 'host' || target.uid === ctx.uid) {
      throw new ApiError(403, 'E99');
    }

    // meals・scores・goalHistory のそのメンバーの記録もバッチで消す（500件ずつ）
    await deleteMemberRecords(householdRef, 'meals', targetMemberId);
    await deleteScores(householdRef, targetMemberId);
    await deleteGoalHistory(memberRef);

    const batch = db.batch();
    batch.delete(memberRef);
    // アカウントのある家族を消すときは、users/{uid}.householdId も消す
    if (target.uid) {
      batch.set(db.collection('users').doc(target.uid), { householdId: null }, { merge: true });
    }
    finishRequest(batch, ctx, { deletedId: targetMemberId });

    await batch.commit();
    return { deletedId: targetMemberId };
  }

  throw new ApiError(400, 'E99');
}