/**
 * L02 auth.js — ログインと権限の確認（内部設計書 Ver.1.12「L02」）
 *
 * 処理概要：画面から送られた ID トークンを確認し、ログイン中の人・世帯・ホストかどうかを返す。
 * L03 wrap が API の最初に呼ぶ（各 API の中で呼ばなくてよい。結果は ctx に入っている）。
 * メールアドレスの確認が済んでいない人はサーバー側でも断る（画面の C01 だけに任せない）。
 *
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）
 * ★ リーダーが作った共通部品
 */
import { db, auth } from './admin.js';
import { ApiError } from './http.js';

/** 会員登録の途中（STEP2）として、メール未確認でも saveMember を通す時間 */
const SIGNUP_GRACE_MS = 24 * 60 * 60 * 1000;

/**
 * ログインを確認する
 * @param {import('firebase-functions/v2/https').Request} req
 * @param {{ allowUnverified?: boolean | 'signup' }} [options]
 * @returns {Promise<{ uid, email, householdId, member, isHost, isAdmin, emailVerified }>}
 * @throws {ApiError} 401 E90（ログインしていない）・403 E92（メール未確認）
 */
async function verifyRequest(req, options = {}) {
  // 1. Authorization: Bearer トークン を確かめる（第2引数 true で、削除・無効にしたアカウントも断る）
  const header = req.get('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new ApiError(401, 'E90');
  let decoded;
  try {
    decoded = await auth.verifyIdToken(token, true);
  } catch {
    throw new ApiError(401, 'E90');
  }
  // 3. users/{uid} から世帯を取り、自分の member を探す
  const uid = decoded.uid;
  const userSnap = await db.doc(`users/${uid}`).get();
  let householdId = userSnap.get('householdId') ?? null;
  let member = null;
  let household = null;
  if (householdId) {
    const [memberSnap, householdSnap] = await Promise.all([
      db.collection(`households/${householdId}/members`).where('uid', '==', uid).limit(1).get(),
      db.doc(`households/${householdId}`).get(),
    ]);
    member = memberSnap.empty ? null : { id: memberSnap.docs[0].id, ...memberSnap.docs[0].data() };
    household = householdSnap.exists ? householdSnap.data() : null;
    // 世帯から外された（自分の member がない）・世帯がもうないときは、世帯に入っていないものとして扱う
    // （users/{uid}.householdId だけが残っていても、その世帯の API を使えないようにする）
    if (!member || !household) {
      householdId = null;
      member = null;
      household = null;
    }
  }
  // 2. メールアドレスの確認（Google でログインした人は確認済み）
  const emailVerified = decoded.email_verified === true;
  if (!emailVerified) {
    const allow = options.allowUnverified;
    const createdAt = household?.createdAt?.toMillis?.() ?? 0;
    const inSignup = allow === 'signup' && createdAt && Date.now() - createdAt < SIGNUP_GRACE_MS;
    if (allow !== true && !inSignup) throw new ApiError(403, 'E92');
  }
  // 4. ホスト・管理者か
  return {
    uid,
    email: decoded.email ?? null,
    emailVerified,
    householdId,
    member,
    isHost: member?.type === 'host',
    isAdmin: decoded.admin === true,
  };
}

/** ホストだけにする（ホストでなければ 403 E91） */
function requireHost(ctx) {
  if (!ctx.isHost) throw new ApiError(403, 'E91');
}

/** 管理者だけにする（管理者でなければ 403 E91） */
function requireAdmin(ctx) {
  if (!ctx.isAdmin) throw new ApiError(403, 'E91');
}

export { verifyRequest, requireHost, requireAdmin };
