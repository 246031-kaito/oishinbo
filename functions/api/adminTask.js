/**
 * F12 adminTask.js — 管理者の手動の処理（月の集計のやり直し）
 * 内部設計書 Ver.1.12「F12 adminTask.js」
 *
 * 処理概要：管理メニュー(P16)から、定期処理の状態を見る・月の集計をやり直す。
 * 画面：12b 管理メニュー。
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js、F11 monthlyHealth.js
 */

import { db, FieldValue } from '../lib/admin.js';
import { ApiError, log } from '../lib/http.js';
import { requireAdmin } from '../lib/auth.js';
import { runMonthly } from '../jobs/monthlyHealth.js';

const DAILY_LIMIT = 7;
const MONTHLY_LIMIT = 3;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/**
 * month（yyyy-MM）が過去12か月以内かどうかを確認する
 * @param {string} month
 * @returns {boolean}
 */
function isValidRecentMonth(month) {
  if (typeof month !== 'string' || !MONTH_PATTERN.test(month)) {
    return false;
  }
  const [y, m] = month.split('-').map(Number);
  const now = new Date();
  // 日本時間（UTC+9）基準で現在の年月を取得
  const jstNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const curY = jstNow.getUTCFullYear();
  const curM = jstNow.getUTCMonth() + 1;

  const diffMonths = (curY - y) * 12 + (curM - m);
  return diffMonths >= 0 && diffMonths < 12;
}

/**
 * batchRuns のドキュメントから status と errors の数を整形する
 */
function formatBatchRun(docSnap) {
  const data = docSnap.data() || {};
  const errorsCount = Array.isArray(data.errors)
    ? data.errors.length
    : typeof data.errors === 'number'
      ? data.errors
      : 0;

  return {
    id: docSnap.id,
    status: data.status || 'unknown',
    errors: errorsCount,
  };
}

/**
 * 1. 定期処理の状態を返す（action: 'status'）
 * batchRuns の日次7日分・月次3か月分の status・errors の数を返す。
 */
async function handleStatus(ctx) {
  const batchRunsCol = db.collection('batchRuns');

  // daily_ / monthly_ プレフィックスでドキュメントID降順取得
  const [dailySnap, monthlySnap] = await Promise.all([
    batchRunsCol
      .where('type', '==', 'daily')
      .orderBy('startedAt', 'desc')
      .limit(DAILY_LIMIT)
      .get()
      .catch(() => null),
    batchRunsCol
      .where('type', '==', 'monthly')
      .orderBy('startedAt', 'desc')
      .limit(MONTHLY_LIMIT)
      .get()
      .catch(() => null),
  ]);

  const daily = dailySnap ? dailySnap.docs.map(formatBatchRun) : [];
  const monthly = monthlySnap ? monthlySnap.docs.map(formatBatchRun) : [];

  log('INFO', {
    fn: 'adminTask',
    action: 'status',
    requestId: ctx?.requestId,
    uid: ctx?.uid,
  });

  return { daily, monthly };
}

/**
 * 2. 月の集計をやり直す（action: 'rerunMonthly'）
 */
async function handleRerunMonthly(body, ctx) {
  const { month } = body || {};

  if (!isValidRecentMonth(month)) {
    throw new ApiError(400, 'E90');
  }

  // 最初の呼び出しで batchRuns/monthly_{yyyy-MM}.forcedAt を記録
  const runRef = db.collection('batchRuns').doc(`monthly_${month}`);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(runRef);
    const data = snap.exists ? snap.data() : null;
    if (!data?.forcedAt) {
      tx.set(
        runRef,
        {
          forcedAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      );
    }
  });

  // runMonthly(month, { force: true, deadlineMs: 15000 }) を呼ぶ
  const res = await runMonthly(month, { force: true, deadlineMs: 15000 });

  const result = {
    month,
    status: res?.status ?? 'unknown',
    processed: res?.processed ?? 0,
    remaining: res?.remaining ?? 0,
  };

  log('INFO', {
    fn: 'adminTask',
    action: 'rerunMonthly',
    requestId: ctx?.requestId,
    uid: ctx?.uid,
    month,
    status: result.status,
    processed: result.processed,
    remaining: result.remaining,
  });

  return result;
}

/**
 * action（status・rerunMonthly）で分ける
 * @param {Object} body 画面から送られた JSON
 * @param {Object} ctx L03 wrap が作る（uid・householdId・member・isHost・isAdmin・deadline・requestId）
 * @returns {Promise<Object>} 画面に返す値（L03 wrap が { ok: true, data } にする）
 */
export async function handler(body, ctx) {
  requireAdmin(ctx);

  const { action } = body || {};

  if (action === 'status') return handleStatus(ctx);
  if (action === 'rerunMonthly') return handleRerunMonthly(body, ctx);

  throw new ApiError(400, 'E90');
}