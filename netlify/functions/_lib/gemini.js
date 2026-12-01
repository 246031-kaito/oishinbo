/**
 * L04 gemini.js — Gemini API の呼び出し
 * 内部設計書 Ver.1.9「L04 gemini.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：Gemini API を呼び、決められた JSON の形で答えを受け取る。1回8秒・合計20秒の時間の上限、使用回数の上限（無料枠）の管理、上限に引っかかったときに「使えない」と知らせる処理をまとめる。SDK は @google/genai を使う（以前の @google/generative-ai はサポートが終わっている）。無料枠では送った内容が Google のサービス改善に使われることがあるため、名前・アレルギー・体重などの個人の情報は送らず、食品名・栄養の数値・条件だけを送る。
 *
 * 使うシート：L01 admin.js、L03 http.js
 * 使われているシート：F04 createMenu.js、F06 recordMeal.js、F10 dailyBatch.js
 * 利用するモジュール（実装するときに import する）：@google/genai（Google Gen AI SDK）, admin.js, http.js（log）
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）
 */

export default class GeminiClient {
  /**
   * new GoogleGenAI({ apiKey })
   * @type {GoogleGenAI}
   */
  #ai;

  /**
   * モデル名はコードに書かない。Google AI Studio で無料枠のある Flash・Flash-Lite 系の今のモデルを選んで入れる（モデルは1〜2年で終わるため）
   * @type {string}
   * 初期値：環境変数 GEMINI_MODEL
   */
  #model;

  /**
   * 1日に呼ぶ回数の上限。AI Studio のレート制限の画面に出る1日の回数（RPD）より少なくする
   * @type {number}
   * 初期値：環境変数 GEMINI_DAILY_LIMIT（なければ 200）
   */
  #DAILY_LIMIT;

  /**
   * @type {number}
   * readonly（書きかえない）
   */
  static #TIMEOUT_MS = 8000;

  /**
   * @param {string} apiKey 環境変数 GEMINI_API_KEY
   */
  constructor(apiKey) {
  }

  /**
   * JSON で答えをもらう
   * @param {string} prompt
   * @param {Object} schema （responseSchema）
   * @param {Object} options （timeoutMs・deadline）
   * @returns {Promise<Object>}
   * @throws UnavailableError（AIが使えない）
   * try - catch：GoogleGenerativeAIError・SyntaxError → やり直しまたは UnavailableError
   * 処理内容詳細：内部設計書 Ver.1.9「L04 gemini.js」
   */
  async generateJson(prompt, schema, options) {
    throw new Error('未実装：GeminiClient.generateJson');
  }

  /**
   * 使用回数を確認してから1回分を確保する
   * @returns {Promise<void>}
   * @throws UnavailableError
   * 処理内容詳細：内部設計書 Ver.1.9「L04 gemini.js」
   */
  async #reserve() {
    throw new Error('未実装：GeminiClient.reserve');
  }
}
