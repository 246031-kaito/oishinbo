/**
 * L04 gemini.js — Gemini API の呼び出し
 * 内部設計書 Ver.1.12「L04 gemini.js」の実装。
 *
 * 処理概要：Gemini API を呼び、決められた JSON の形で答えを受け取る。1回8秒の呼び出しと、呼び出し元が決めため切り（持ち時間が終わる3秒前）までの時間の上限、使用回数の上限（無料枠）の管理、上限に引っかかったときに「使えない」と知らせる処理をまとめる。SDK は @google/genai を使う（以前の @google/generative-ai はサポートが終わっている）。無料枠では送った内容が Google のサービス改善に使われることがあるため、個人情報は呼び出し元も守る（名前・アレルギー・体重などは送らず、食品名・栄養の数値・条件だけを送る）。日付の取得は K01（dateJst.js）を使う。
 *
 * 使うシート：L01 admin.js、L03 http.js、K01 dateJst.js
 * 使われているシート：F04 createMenu.js、F06 recordMeal.js、F10 dailyBatch.js
 * 利用するモジュール：@google/genai（Google Gen AI SDK）, admin.js, http.js（log）, ../shared/dateJst.js（todayKey）
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）
 */

import { GoogleGenAI } from '@google/genai';
import { defineSecret, defineString, defineInt } from 'firebase-functions/params';
import { db, FieldValue } from './admin.js';
import { log } from './http.js';
import { todayKey } from '../shared/dateJst.js';

/** Gemini の API キー（シークレット）。index.js で、Gemini を使う関数（F04・F06・F10）の secrets に入れる */
export const GEMINI_API_KEY = defineSecret('GEMINI_API_KEY');
/** モデル名（functions/.env の GEMINI_MODEL） */
export const GEMINI_MODEL = defineString('GEMINI_MODEL');
/** 1日に呼ぶ回数の上限（functions/.env の GEMINI_DAILY_LIMIT） */
export const GEMINI_DAILY_LIMIT = defineInt('GEMINI_DAILY_LIMIT', { default: 200 });

/** AI が使えないときのエラー（呼び出し元は簡易献立・後で計算に切り替える） */
export class UnavailableError extends Error {
  constructor(message = 'Gemini API is unavailable') {
    super(message);
    this.name = 'UnavailableError';
  }
}

export default class GeminiClient {
  /** @type {GoogleGenAI} */
  #ai;
  /** 1回の上限（ミリ秒） */
  static #TIMEOUT_MS = 8000;
  /** 初回呼び出しに必要な最低残り時間（ミリ秒） */
  static #MIN_CALL_MS = 3000;
  /** リトライに必要な最低残り時間（ミリ秒） */
  static #MIN_RETRY_MS = 4000;

  /**
   * @param {string} apiKey GEMINI_API_KEY（シークレット、defineSecret）
   */
  constructor(apiKey) {
    this.#ai = new GoogleGenAI({ apiKey });
  }

  /** @returns {string} */
  get #model() {
    return GEMINI_MODEL.value();
  }

  /** @returns {number} */
  get #DAILY_LIMIT() {
    return GEMINI_DAILY_LIMIT.value();
  }

  /**
   * JSON で答えをもらう
   * @param {string} prompt
   * @param {Object} schema （responseSchema）
   * @param {Object} [options] （deadline：打ち切る時刻。呼び出し元が ctx.deadline − 3秒を渡す）
   * @returns {Promise<Object>}
   * @throws {UnavailableError}
   */
  async generateJson(prompt, schema, options = {}) {
    const deadline = options.deadline ?? Date.now() + GeminiClient.#TIMEOUT_MS;

    // 最大2回試行（初回 + deadlineまで MIN_RETRY_MS 以上残っていれば1回だけリトライ）
    for (let attempt = 0; attempt < 2; attempt++) {
      // 1. 時間の確認を先に行う（呼ばないときに回数を消費しないため）
      const remainingBeforeReserve = deadline - Date.now();

      // 2回目（やり直し）のとき、残りが MIN_RETRY_MS 未満なら WARN を出して打ち切る
      if (attempt === 1 && remainingBeforeReserve < GeminiClient.#MIN_RETRY_MS) {
        log('WARN', {
          fn: 'GeminiClient.generateJson',
          msg: `Insufficient remaining time for retry (remainingMs=${remainingBeforeReserve})`,
        });
        throw new UnavailableError('Gemini API timeout (insufficient remaining time)');
      }
      // 初回でも残り時間が MIN_CALL_MS 未満なら呼ばずに打ち切る
      if (remainingBeforeReserve < GeminiClient.#MIN_CALL_MS) {
        log('WARN', {
          fn: 'GeminiClient.generateJson',
          msg: `Deadline exceeded before call (remainingMs=${remainingBeforeReserve})`,
        });
        throw new UnavailableError('Gemini API timeout (deadline exceeded)');
      }

      // 2. 回数上限の確認と確保（呼ぶ前に数える。やり直しの前にも呼ぶ）
      await this.#reserve();

      // #reserve の分だけ時間が進んでいるため、残り時間を数え直す
      const remainingMs = deadline - Date.now();
      if (remainingMs <= 0) {
        throw new UnavailableError('Gemini API timeout (deadline exceeded)');
      }

      const timeoutMs = Math.min(GeminiClient.#TIMEOUT_MS, remainingMs);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const response = await this.#ai.models.generateContent({
          model: this.#model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: schema,
            abortSignal: controller.signal,
          },
        });

        // 3. 結果を JSON.parse する
        const text = response?.text ?? '';
        return JSON.parse(text);
      } catch (e) {
        const status = e?.status ?? e?.code;

        // 4. 429（回数制限）・503（混雑/停止）は即座に UnavailableError
        if (status === 429 || status === 503) {
          log('WARN', {
            fn: 'GeminiClient.generateJson',
            status,
            msg: String(e?.message ?? e),
          });
          throw new UnavailableError(`Gemini API rate limit or unavailable (${status})`);
        }

        // JSONの形が違う（SyntaxError）または時間切れ（AbortError）はリトライ対象（時間判定は次の周回の先頭で行う）
        const isRetryable = e instanceof SyntaxError || e?.name === 'AbortError' || controller.signal.aborted;
        if (isRetryable && attempt === 0) {
          log('WARN', {
            fn: 'GeminiClient.generateJson',
            status,
            msg: `Retrying Gemini API call: ${String(e?.message ?? e)}`,
          });
          continue;
        }

        log('ERROR', {
          fn: 'GeminiClient.generateJson',
          status,
          msg: String(e?.message ?? e),
        });
        throw new UnavailableError(`Gemini API failed: ${e?.message ?? e}`);
      } finally {
        clearTimeout(timer);
      }
    }

    throw new UnavailableError('Gemini API failed after retry');
  }

  /**
   * 使用回数を確認してから1回分を確保する
   * @returns {Promise<void>}
   * @throws {UnavailableError}
   */
  async #reserve() {
    const ref = db.collection('usage').doc(todayKey());
    const limit = this.#DAILY_LIMIT;

    try {
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const count = snap.exists ? (snap.data()?.count ?? 0) : 0;

        if (count >= limit) {
          log('WARN', {
            fn: 'GeminiClient.reserve',
            msg: `Daily Gemini API limit reached (count=${count}, limit=${limit})`,
          });
          throw new UnavailableError('Daily Gemini API limit reached');
        }

        tx.set(
          ref,
          {
            count: count + 1,
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
      });
    } catch (e) {
      if (e instanceof UnavailableError) {
        throw e;
      }
      log('ERROR', {
        fn: 'GeminiClient.reserve',
        msg: String(e?.message ?? e),
      });
      throw new UnavailableError(`Failed to reserve Gemini API usage: ${e?.message ?? e}`);
    }
  }
}