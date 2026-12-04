/**
 * C04 apiClient.js — サーバー（Cloud Functions）の呼び出し（内部設計書 Ver.1.12「C04」）
 *
 * 処理概要：Cloud Functions（VITE_API_BASE/名前）を呼び出す共通処理。ログイン中の ID トークンを付けて送り、
 * 時間切れ・通信エラー・サーバーのエラーを ApiError（メッセージID付き）にまとめて返す。
 *
 * 画面からは直接使わず、usePage() の submit（書き込み）・call（読むだけ）を使う。
 *
 * ★ リーダーが作った共通部品。メンバーは中身を変えない
 */
import AuthService from './authService.js';

/** エラーの内容（status：HTTP のステータス、code：サーバーのコード、messageId：画面に出すメッセージ） */
export class ApiError extends Error {
  constructor(messageId, { status = 0, code = '', fields = null } = {}) {
    super(messageId);
    this.name = 'ApiError';
    this.messageId = messageId;
    this.status = status;
    this.code = code;
    /** 項目ごとのエラー { 項目名: messageId }（サーバーが入力の誤りを返したとき） */
    this.fields = fields;
  }
}

export default class ApiClient {
  /** 待ち時間。サーバーの持ち時間（20秒）＋通信の余裕（10秒） */
  static #TIMEOUT_MS = 30000;

  /** API の住所（例：https://asia-northeast1-oishinbo-xxxxx.cloudfunctions.net）。最後の / は付けない */
  static #BASE = String(import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '');

  /**
   * Functions を呼び出して結果を返す
   * @param {string} name 関数の名前（例：'createMenu'）
   * @param {Object} body 送る内容
   * @param {{ timeoutMs?: number, requestId?: string, public?: boolean }} [options]
   * @returns {Promise<Object>}
   * @throws {ApiError}
   */
  static async call(name, body = {}, options = {}) {
    // 1. ID トークンを取る（ログイン前の処理は options.public を true にして付けない）
    const headers = { 'Content-Type': 'application/json' };
    if (!options.public) {
      const token = await AuthService.getIdToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }
    // 2. タイマーを付けて POST する。requestId があれば body に入れる
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? ApiClient.#TIMEOUT_MS);
    const payload = options.requestId ? { ...body, requestId: options.requestId } : body;
    let res;
    try {
      res = await fetch(`${ApiClient.#BASE}/${name}`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
    } catch {
      // 4. 通信に失敗した・時間切れ。ここではやり直さない（受付番号があれば usePage の submit が確かめる）
      throw new ApiError(options.requestId ? 'E98' : 'E99');
    } finally {
      clearTimeout(timer);
    }
    // 3. ok なら中身（{ ok: true, data } の data）を返す。ok でなければ { code, messageId, fields } で ApiError を作って投げる
    const json = await res.json().catch(() => ({}));
    if (res.ok) return json.data ?? {};
    throw new ApiError(json.messageId ?? 'E99', { status: res.status, code: json.code ?? '', fields: json.fields ?? null });
  }
}
