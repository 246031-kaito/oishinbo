/**
 * L04 gemini.js — Gemini API の呼び出し
 * 内部設計書 Ver.1.12「L04 gemini.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：Gemini API を呼び、決められた JSON の形で答えを受け取る。1回8秒・呼び出し元が決めた締め切り（持ち時間が終わる3秒前）までの時間の上限、使用回数の上限（無料枠）の管理、上限に引っかかったときに「使えない」と知らせる処理をまとめる。SDK は @google/genai を使う（以前の @google/generative-ai はサポートが終わっている）。無料枠では送った内容が Google のサービス改善に使われることがあるため、名前・アレルギー・体重などの個人の情報は送らず、食品名・栄養の数値・条件だけを送る。
 *
 * 使うシート：L01 admin.js、L03 http.js
 * 使われているシート：F04 createMenu.js、F06 recordMeal.js、F10 dailyBatch.js
 * 利用するモジュール（実装するときに import する）：@google/genai（Google Gen AI SDK）, admin.js, http.js（log）
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）
 */

import { defineSecret, defineString, defineInt } from 'firebase-functions/params';

/** Gemini の API キー（シークレット）。index.js で、Gemini を使う関数（F04・F06・F10）の secrets に入れる */
export const GEMINI_API_KEY = defineSecret('GEMINI_API_KEY');
/** モデル名（functions/.env の GEMINI_MODEL） */
export const GEMINI_MODEL = defineString('GEMINI_MODEL');
/** 1日に呼ぶ回数の上限（functions/.env の GEMINI_DAILY_LIMIT） */
export const GEMINI_DAILY_LIMIT = defineInt('GEMINI_DAILY_LIMIT', { default: 200 });
// 使い方：new GeminiClient(GEMINI_API_KEY.value())。.value() は関数が動いている間（handler の中）だけ呼べる

export default class GeminiClient {
  /**
   * new GoogleGenAI({ apiKey })
   * @type {GoogleGenAI}
   */
  #ai;

  /**
   * モデル名はコードに書かない。Google AI Studio で無料枠のある Flash・Flash-Lite 系の今のモデルを選んで入れる（モデルは1〜2年で終わるため）
   * @type {string}
   * 初期値：GEMINI_MODEL（functions/.env。defineString）
   */
  #model;

  /**
   * 1日に呼ぶ回数の上限。AI Studio のレート制限の画面に出る1日の回数（RPD）より少なくする
   * @type {number}
   * 初期値：GEMINI_DAILY_LIMIT（functions/.env。defineInt・なければ 200）
   */
  #DAILY_LIMIT;

  /**
   * 1回の上限。deadline までの残りのほうが短ければそちら
   * @type {number}
   * readonly（書きかえない）
   */
  static #TIMEOUT_MS = 8000;

  /**
   * @param {string} apiKey GEMINI_API_KEY（シークレット。defineSecret）
   */
  constructor(apiKey) {
  }

  /**
   * JSON で答えをもらう
   * @param {string} prompt
   * @param {Object} schema （responseSchema）
   * @param {Object} options （deadline：打ち切る時刻。呼び出し元が ctx.deadline − 3秒を渡す）
   * @returns {Promise<Object>}
   * @throws UnavailableError（AIが使えない）
   * try - catch：GoogleGenerativeAIError・SyntaxError・AbortError（時間切れ）→ やり直しまたは UnavailableError
   * 処理内容詳細：内部設計書 Ver.1.12「L04 gemini.js」
   */
  async generateJson(prompt, schema, options) {
    throw new Error('未実装：GeminiClient.generateJson');
  }

  /**
   * 使用回数を確認してから1回分を確保する
   * @returns {Promise<void>}
   * @throws UnavailableError
   * 処理内容詳細：内部設計書 Ver.1.12「L04 gemini.js」
   */
  async #reserve() {
    throw new Error('未実装：GeminiClient.reserve');
  }
}
