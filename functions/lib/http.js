/**
 * L03 http.js — API の入口・応答・エラーの共通処理（内部設計書 Ver.1.12「L03」）
 *
 * 処理概要：Cloud Functions の HTTP 関数（onRequest）を作り、応答の形（JSON）をそろえ、
 * エラーを「HTTPステータス・コード・メッセージID」にまとめる。wrap で包むと、どの API でも同じ形で動く。
 *   ・POST 以外は 405。CORS（GitHub Pages と開発中の localhost だけ許す）
 *   ・ログインの確認（L02 verifyRequest）。結果は ctx に入る（ctx.uid・ctx.householdId・ctx.isHost など）
 *   ・受付番号（requestId）：処理済みなら前と同じ結果を返し、処理中なら 409（E95）。二重に処理しない
 *   ・持ち時間（ctx.deadline）：20秒で終える
 *   ・1行のログ（Cloud Logging で見られる）
 *
 * API の書き方（api/〇〇.js）：
 *   export async function handler(body, ctx) {
 *     requireHost(ctx);                                   // ホストだけ
 *     const batch = db.batch();
 *     batch.set(…);                                       // 本体の書き込み
 *     finishRequest(batch, ctx, { id });                  // 「処理済み」の記録を同じ書き込みに入れる
 *     await batch.commit();
 *     return { id };                                      // 画面に返す値（{ ok: true, data: { id } } になる）
 *   }
 *   エラーは throw new ApiError(400, '15.E03') のように投げる
 *
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）
 * ★ リーダーが作った共通部品
 */
import { onRequest } from 'firebase-functions/v2/https';
import { createHash } from 'node:crypto';
import { db } from './admin.js';
import { verifyRequest } from './auth.js';

/** API のエラー（status：HTTP のステータス、messageId：画面に出すメッセージ、fields：項目ごとのエラー） */
class ApiError extends Error {
  constructor(status, messageId, { code, fields } = {}) {
    super(messageId);
    this.name = 'ApiError';
    this.status = status;
    this.messageId = messageId;
    this.code = code ?? (/^E9\d$/.test(messageId) ? messageId : `E${status}`);
    this.fields = fields ?? null;
  }
}

/** 持ち時間。すべての API はこの時間で終える（画面の待ち時間30秒より短く） */
const SERVER_BUDGET_MS = 20000;
/** 受付の記録（running）の期限。関数の上限（60秒）より長くする */
const REQUEST_TTL_MS = 90000;
/** 画面を置く場所（ここからの呼び出しだけを許す） */
const ORIGINS = ['https://246031-kaito.github.io', 'http://localhost:5173', 'http://127.0.0.1:5173'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 値か「body を受け取って値を返す関数」を、値にする */
const pick = (option, body) => (typeof option === 'function' ? option(body) : option);

/**
 * API を作る（index.js が使う）
 * @param {string} name 関数の名前（ログに出す）
 * @param {(body: Object, ctx: Object) => Promise<Object>} fn 本体（api/〇〇.js の handler）
 * @param {Object} [options]
 * @param {boolean | Function} [options.once] 書き込みの API なら true（受付番号を確かめる）
 * @param {boolean | Function} [options.auth] ログインが要るか（初めは true）
 * @param {boolean | 'signup' | Function} [options.allowUnverified] メール未確認でも通すか
 * @param {Array} [options.secrets] 使うシークレット（Gemini のキーなど）
 */
function wrap(name, fn, options = {}) {
  const { secrets = [], timeoutSeconds = 60 } = options;
  return onRequest({ cors: ORIGINS, timeoutSeconds, secrets, memory: '256MiB', maxInstances: 10 }, async (req, res) => {
    const started = Date.now();
    const ctx = { deadline: started + SERVER_BUDGET_MS, requestId: null, ip: req.ip, finished: false };
    let status = 200;
    let code = '';
    let begun = false;
    let action = '';
    try {
      // 1. POST 以外は 405
      if (req.method !== 'POST') throw new ApiError(405, 'E99');
      // 2. JSON を読む
      const body = parse(req);
      action = body.action ?? body.mode ?? '';
      ctx.requestId = body.requestId ?? null;
      // ログインの確認（結果を ctx に足す）
      if (pick(options.auth ?? true, body)) {
        Object.assign(ctx, await verifyRequest(req, { allowUnverified: pick(options.allowUnverified ?? false, body) }));
      }
      // 3. 書き込みの API は受付番号を確かめる。処理済みなら前の結果を返す
      if (pick(options.once ?? false, body)) {
        if (!UUID.test(String(ctx.requestId)) || !ctx.uid) throw new ApiError(400, 'E99');
        const done = await beginRequest(ctx, name);
        if (done) {
          res.status(200).json(ok(done));
          return;
        }
        begun = true;
      }
      // 4. 本体を動かす
      const data = (await fn(body, ctx)) ?? {};
      // 本体が finishRequest を呼ばなかったときは、ここで「処理済み」にする（本体と同じ書き込みに入れるのが正しい）
      if (begun && !ctx.finished) await db.doc(requestPath(ctx)).set({ status: 'done', result: data, doneAt: new Date() });
      res.status(200).json(ok(data));
    } catch (e) {
      // 5. 受付の記録（running）を消す（同じ番号で送り直せる）。本体が done を書き終えていれば消さない
      //    ctx.finished は「done を書く予定に入れた」だけで、commit が失敗したときも true なので、記録そのものを読んで決める
      if (begun) await releaseRequest(ctx);
      if (e instanceof ApiError) {
        status = e.status;
        code = e.code;
        res.status(e.status).json({ ok: false, code: e.code, messageId: e.messageId, ...(e.fields ? { fields: e.fields } : {}) });
      } else {
        status = 500;
        code = 'E99';
        log('ERROR', { fn: name, requestId: ctx.requestId, uid: ctx.uid, msg: String(e?.stack ?? e) });
        res.status(500).json({ ok: false, code: 'E99', messageId: 'E99' });
      }
    } finally {
      // 6. 1行のログ。持ち時間を過ぎて終わったときは WARN
      const durationMs = Date.now() - started;
      log(durationMs > SERVER_BUDGET_MS ? 'WARN' : 'INFO', {
        fn: name, requestId: ctx.requestId, uid: ctx.uid, householdId: ctx.householdId, action, status, code, durationMs,
      });
    }
  });
}

/** 正常の応答の形 */
function ok(data) {
  return { ok: true, data };
}

/**
 * JSON を読む
 * @throws {ApiError} 400 E99
 */
function parse(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  try {
    const value = JSON.parse(req.rawBody?.toString('utf8') || '{}');
    if (value && typeof value === 'object') return value;
  } catch { /* 下で 400 */ }
  throw new ApiError(400, 'E99');
}

/**
 * ログを1行出す（Cloud Logging で level ごとに絞り込める）
 * 名前・メールアドレス・体重などの値・レシピやコメントの本文・トークンは出さない
 * @param {'INFO' | 'WARN' | 'ERROR'} level
 * @param {Object} fields
 */
function log(level, fields) {
  const { uid, ...rest } = fields;
  const line = {
    severity: level === 'WARN' ? 'WARNING' : level,
    time: new Date().toISOString(),
    level,
    ...rest,
    uidHash: uid ? createHash('sha256').update(uid).digest('hex').slice(0, 12) : undefined,
  };
  (level === 'ERROR' ? console.error : console.log)(JSON.stringify(line));
}

function requestPath(ctx) {
  return `requests/${ctx.uid}_${ctx.requestId}`;
}

/**
 * 受付の記録を確かめて、処理中の印を付ける
 * @returns {Promise<Object|null>} 処理済みなら前の結果、まだなら null
 * @throws {ApiError} 409 E95（同じ番号の処理が動いている）
 */
async function beginRequest(ctx, name) {
  const ref = db.doc(requestPath(ctx));
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const now = Date.now();
    if (snap.exists && snap.get('status') === 'done') return snap.get('result') ?? {};
    if (snap.exists && snap.get('status') === 'running' && snap.get('expiresAt')?.toMillis() > now) throw new ApiError(409, 'E95');
    tx.set(ref, { fn: name, status: 'running', startedAt: new Date(now), expiresAt: new Date(now + REQUEST_TTL_MS) });
    return null;
  });
}

/**
 * 受付の記録を「処理済み」にする（本体の書き込みと同じトランザクション・batch に入れる）
 * @param {FirebaseFirestore.Transaction | FirebaseFirestore.WriteBatch} txOrBatch
 * @param {Object} ctx
 * @param {Object} result 画面に返す値のうち小さいもの（ID・件数・状態）
 */
function finishRequest(txOrBatch, ctx, result) {
  if (!ctx.requestId || !ctx.uid) return;
  txOrBatch.set(db.doc(requestPath(ctx)), { status: 'done', result: result ?? {}, doneAt: new Date() });
  ctx.finished = true; // 成功したときに wrap が done を二重に書かないための印（失敗したときは releaseRequest が記録を読んで決める）
}

/**
 * 失敗したときに受付の記録を片付ける（running なら消す。done なら残して、送り直しに前の結果を返す）
 * 読めなかったときは消さない（二重に処理するより、90秒（REQUEST_TTL_MS）待って送り直してもらう方が安全）
 * @param {Object} ctx
 * @returns {Promise<void>}
 */
async function releaseRequest(ctx) {
  try {
    const ref = db.doc(requestPath(ctx));
    const snap = await ref.get();
    if (snap.exists && snap.get('status') !== 'done') await ref.delete();
  } catch (e) {
    log('WARN', { fn: 'releaseRequest', requestId: ctx.requestId, uid: ctx.uid, msg: '受付の記録を片付けられなかった（90秒で切れる）', error: String(e?.message ?? e) });
  }
}

/** 残りの持ち時間（ミリ秒） */
function remaining(ctx) {
  return ctx.deadline - Date.now();
}

export { ApiError, wrap, ok, parse, log, beginRequest, finishRequest, remaining, SERVER_BUDGET_MS, REQUEST_TTL_MS };
