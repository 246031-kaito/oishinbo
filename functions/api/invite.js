/**
 * F03 invite.js — 招待リンク（発行・確認・参加）
 * 内部設計書 Ver.1.12「F03 invite.js」
 *
 * 処理概要：ホストが家族用の招待リンクを作り、家族がリンクから世帯に参加する。コードは推測されにくい文字列にし、24時間で期限切れにする。画面：12 設定・14・08 世帯参加。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js
 * 使われているシート：P04 MemberEditView.vue、P06 JoinFamilyView.vue、P15 SettingsView.vue
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）。入口は functions/index.js（L03 wrap で包む）
 *   index.js の options：once は verify 以外、auth は verify 以外、allowUnverified は join だけ
 *
 * 送る・返す：
 *   issue  ：{ action, memberId }              → { code, expiresAt（ISO の文字列） }
 *   verify ：{ action, code }                  → { householdName, memberName, displayName, name }
 *   join   ：{ action, code, name?, displayName? } → { householdId, memberId, householdName }（同じ人の2回目も同じ値）
 *
 * ★ 設計書に書いていなかったので決めたこと（チームで違う形にするなら直す）
 *   ・メッセージ ID は messages.js（外部設計書の画面番号 03）にそろえた：ない → 03.E02、期限切れ → 03.E03、使用済み → 03.E04、
 *     表示名が空 → 03.E06、表示名が重なる → 03.E07。確認の回数オーバーは 429（E94）、すでにほかの世帯に入っている人の join は 409（E93）。
 *     （設計書の「08 E05」は、エラーコード一覧では「すでに世帯に入っている」、F03 のシートでは「回数オーバー」になっていて食い違うため）
 *   ・issue できないメンバー（ホスト・もう参加しているファミリー・ない ID）は 400（E91）。
 *   ・verify の回数は rateLimits/{IP の SHA-256} に { count, windowStart } で数える。正しいコードでも1回と数える。
 *   ・verify はメンバーが削除されていれば 03.E02、もう参加していれば 03.E04。
 *   ・join の name・displayName を省略したときは、招待されたメンバーの name・displayName を使う。
 *     文字数は F01 と同じ（お名前 20 文字・表示名 10 文字まで。超えたら 02.E06）。
 *   ・管理メンバー（managed）が参加すると type を family にする（管理メンバーからの切り替え）。
 *   ・ホストへのお知らせは notices/join_{memberId}（type: "join"・link: "#/settings"）。決まった ID なので二重に出ない。
 */

import { randomBytes, createHash } from 'node:crypto';
import { db, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest } from '../lib/http.js';
import { requireHost } from '../lib/auth.js';

/**
 * @type {number}
 */
const EXPIRE_MS = 24 * 60 * 60 * 1000;

/**
 * 同じ IP からの確認は1時間に5回まで
 * @type {number}
 */
const VERIFY_LIMIT = 5;

/** 確認の回数を数える時間 */
const WINDOW_MS = 60 * 60 * 1000;

/** コード（randomBytes(9) を base64url にした12文字） */
const CODE = /^[A-Za-z0-9_-]{12}$/;

/** 名前の文字数（F01 と同じ） */
const NAME_MAX = 20;
const DISPLAY_NAME_MAX = 10;

/**
 * action（issue・verify・join）で分ける
 * @param {Object} body 画面から送られた JSON（requestId は L03 wrap が確かめ済み）
 * @param {Object} ctx L03 wrap が作る（uid・householdId・member・isHost・isAdmin・deadline・requestId）
 * @returns {Promise<Object>} 画面に返す値（{ ok: true, data: 返す値 } になる）
 * try - catch：ApiError はそのまま投げる（L03 wrap が { code, messageId } の応答にする）。それ以外の Error は wrap が 500・E99 にしてログに残す
 * 処理内容詳細：内部設計書 Ver.1.12「F03 invite.js」
 */
export async function handler(body, ctx) {
  // 1. issue → issue、verify → verify（ログイン不要）、join → join
  const action = body?.action;
  if (action === 'issue') return issue(ctx, body.memberId);
  if (action === 'verify') return verify(body.code, ctx.ip);
  if (action === 'join') return join(ctx, body);
  throw new ApiError(400, 'E99', { fields: { action: 'E99' } });
}

/**
 * リンクを作る
 * @param {Object} ctx
 * @param {string} memberId
 * @returns {Promise<Object>}
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.12「F03 invite.js」
 */
async function issue(ctx, memberId) {
  // 1. requireHost。メンバーが管理メンバーかファミリー（未参加）であること
  requireHost(ctx);
  if (typeof memberId !== 'string' || !/^[\w-]{1,128}$/.test(memberId)) throw new ApiError(400, 'E99', { fields: { memberId: 'E99' } });
  const hid = ctx.householdId;
  const memberSnap = await db.doc(`households/${hid}/members/${memberId}`).get();
  const member = memberSnap.exists ? memberSnap.data() : null;
  if (!canInvite(member)) throw new ApiError(400, 'E91');

  // 2. crypto.randomBytes(9) を base64url にしてコードを作る
  const code = randomBytes(9).toString('base64url');
  const expiresAt = new Date(Date.now() + EXPIRE_MS);

  // 3. invites/{code} に householdId・memberId・expiresAt・usedAt: null を保存する。古い未使用のコードは消す。受付の記録も同じ書き込みに入れる
  const old = await db.collection('invites')
    .where('householdId', '==', hid)
    .where('memberId', '==', memberId)
    .where('usedAt', '==', null)
    .get();
  const batch = db.batch();
  for (const d of old.docs) batch.delete(db.doc(`invites/${d.id}`));
  batch.set(db.doc(`invites/${code}`), {
    householdId: hid,
    memberId,
    expiresAt,
    usedAt: null,
    usedBy: null,
    createdBy: ctx.uid,
    createdAt: FieldValue.serverTimestamp(),
  });

  // 4. { code, expiresAt } を返す（画面は 13.I01）
  const result = { code, expiresAt: expiresAt.toISOString() };
  finishRequest(batch, ctx, result);
  await batch.commit();
  return result;
}

/**
 * コードを確認する
 * @param {string} code
 * @param {string} ip
 * @returns {Promise<Object>}
 * @throws ApiError
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.12「F03 invite.js」
 */
async function verify(code, ip) {
  // 1. rateLimits/{ip} で1時間の回数を数え、超えたら 429（E94）
  await countVerify(ip);

  // 2. ない → 03.E02、期限切れ → 03.E03、使用済み → 03.E04
  if (typeof code !== 'string' || !CODE.test(code)) throw new ApiError(400, '03.E02');
  const inviteSnap = await db.doc(`invites/${code}`).get();
  const invite = checkInvite(inviteSnap);
  const [houseSnap, memberSnap] = await Promise.all([
    db.doc(`households/${invite.householdId}`).get(),
    db.doc(`households/${invite.householdId}/members/${invite.memberId}`).get(),
  ]);
  if (!houseSnap.exists || !memberSnap.exists) throw new ApiError(400, '03.E02');
  const member = memberSnap.data();
  if (member.uid) throw new ApiError(400, '03.E04');

  // 3. 世帯名とホストが登録した表示名を返す
  return {
    householdName: houseSnap.get('name') ?? '',
    memberName: member.displayName ?? member.name ?? '',
    displayName: member.displayName ?? '',
    name: member.name ?? '',
  };
}

/**
 * 参加する
 * @param {Object} ctx
 * @param {Object} body
 * @returns {Promise<Object>}
 * @throws ApiError
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.12「F03 invite.js」
 */
async function join(ctx, body) {
  // 1. ログインの確認は L03 wrap（{ allowUnverified: true }）が済ませている。verify と同じ確認をトランザクションの中でもう一度行う
  const code = body?.code;
  if (typeof code !== 'string' || !CODE.test(code)) throw new ApiError(400, '03.E02');
  const uid = ctx.uid;
  const inviteRef = db.doc(`invites/${code}`);
  const userRef = db.doc(`users/${uid}`);

  return db.runTransaction(async (tx) => {
    // ---- 読む（トランザクションでは、書く前にすべて読む）
    const inviteSnap = await tx.get(inviteRef);
    if (!inviteSnap.exists) throw new ApiError(400, '03.E02');
    const invite = inviteSnap.data();
    const hid = invite.householdId;
    const houseRef = db.doc(`households/${hid}`);
    const memberRef = db.doc(`households/${hid}/members/${invite.memberId}`);
    const houseSnap = await tx.get(houseRef);
    const householdName = houseSnap.exists ? houseSnap.get('name') ?? '' : '';

    // usedBy が自分なら（2回目の送信）、書かずに同じ結果を返す
    if (invite.usedBy === uid) {
      const same = { householdId: hid, memberId: invite.memberId, householdName };
      finishRequest(tx, ctx, same);
      return same;
    }
    checkInvite(inviteSnap);
    if (!houseSnap.exists) throw new ApiError(400, '03.E02');

    // すでにほかの世帯に入っている人は参加できない
    if (ctx.householdId) throw new ApiError(409, 'E93');
    const userSnap = await tx.get(userRef);
    const currentHid = userSnap.exists ? userSnap.get('householdId') : null;
    if (currentHid) {
      // users に世帯が残っていても、その世帯に自分の member がなければ（外された）入っていないものとして扱う（L02 と同じ）
      const mine = await tx.get(db.collection(`households/${currentHid}/members`).where('uid', '==', uid).limit(1));
      if (!mine.empty) throw new ApiError(409, 'E93');
    }

    const memberSnap = await tx.get(memberRef);
    if (!memberSnap.exists) throw new ApiError(400, '03.E02');
    const member = memberSnap.data();
    if (!canInvite(member)) throw new ApiError(400, '03.E04');

    // 2. 名前を決める。表示名（displayName）の重複は 03.E07
    const { name, displayName } = names(body, member);
    const dup = await tx.get(db.collection(`households/${hid}/members`).where('displayName', '==', displayName));
    if (dup.docs.some((d) => d.id !== invite.memberId)) throw new ApiError(400, '03.E07', { fields: { displayName: '03.E07' } });

    // ---- 書く
    // 3. member に uid・type: "family"・name・displayName を入れ、users/{uid}.householdId を書き、invites に usedAt・usedBy を入れる
    const now = FieldValue.serverTimestamp();
    tx.update(memberRef, { uid, type: 'family', name, displayName, joinedAt: now });
    tx.set(userRef, { householdId: hid, settings: { showNotice: true } }, { merge: true });
    tx.update(inviteRef, { usedAt: now, usedBy: uid });

    // 4. ホストにお知らせを足す
    tx.set(db.doc(`households/${hid}/notices/join_${invite.memberId}`), {
      type: 'join',
      text: `${displayName}さんが世帯に参加しました`,
      link: '#/settings',
      createdAt: now,
      readBy: [],
    });

    // 受付の記録も同じトランザクションで書く
    const result = { householdId: hid, memberId: invite.memberId, householdName };
    finishRequest(tx, ctx, result);
    return result;
  });
}

/**
 * 招待できるメンバーか（管理メンバー、または未参加のファミリー）
 * @param {Object|null} member
 * @returns {boolean}
 */
function canInvite(member) {
  if (!member) return false;
  if (member.type === 'managed') return !member.uid;
  if (member.type === 'family') return !member.uid;
  return false;
}

/**
 * 招待コードを確かめる（ない・期限切れ・使用済み）
 * @param {FirebaseFirestore.DocumentSnapshot} snap
 * @returns {Object} invites/{code}
 * @throws {ApiError} 400 03.E02・03.E03・03.E04
 */
function checkInvite(snap) {
  if (!snap.exists) throw new ApiError(400, '03.E02');
  const invite = snap.data();
  if (!invite.householdId || !invite.memberId) throw new ApiError(400, '03.E02');
  if (invite.usedAt || invite.usedBy) throw new ApiError(400, '03.E04');
  if (toMillis(invite.expiresAt) <= Date.now()) throw new ApiError(400, '03.E03');
  return invite;
}

/**
 * 確認の回数を数える（同じ IP から1時間に5回まで）
 * @param {string} ip
 * @returns {Promise<void>}
 * @throws {ApiError} 429 E94
 */
async function countVerify(ip) {
  const key = createHash('sha256').update(String(ip || 'unknown')).digest('hex');
  const ref = db.doc(`rateLimits/${key}`);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const now = Date.now();
    const start = snap.exists ? toMillis(snap.get('windowStart')) : 0;
    const count = snap.exists ? Number(snap.get('count')) || 0 : 0;
    if (!start || now - start >= WINDOW_MS) {
      tx.set(ref, { count: 1, windowStart: new Date(now) });
      return;
    }
    if (count >= VERIFY_LIMIT) throw new ApiError(429, 'E94');
    tx.set(ref, { count: count + 1, windowStart: new Date(start) });
  });
}

/**
 * 参加する人の名前（省略したら招待されたメンバーの名前）
 * @param {Object} body
 * @param {Object} member
 * @returns {{ name: string, displayName: string }}
 * @throws {ApiError} 400 03.E06・02.E06
 */
function names(body, member) {
  const text = (v) => (typeof v === 'string' ? v.trim() : '');
  const displayName = text(body.displayName) || text(member.displayName);
  const name = text(body.name) || text(member.name) || displayName;
  if (!displayName) throw new ApiError(400, '03.E06', { fields: { displayName: '03.E06' } });
  const fields = {};
  if (name.length > NAME_MAX) fields.name = { id: '02.E06', vars: { 項目名: 'お名前（文字数）', 最小: 1, 最大: NAME_MAX } };
  if (displayName.length > DISPLAY_NAME_MAX) {
    fields.displayName = { id: '02.E06', vars: { 項目名: '家族内で表示する名前（文字数）', 最小: 1, 最大: DISPLAY_NAME_MAX } };
  }
  if (Object.keys(fields).length) throw new ApiError(400, '02.E06', { fields });
  return { name, displayName };
}

/**
 * Timestamp・Date・数字をミリ秒にする
 * @param {*} v
 * @returns {number}
 */
function toMillis(v) {
  if (!v) return 0;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (v instanceof Date) return v.getTime();
  return Number(v) || 0;
}
