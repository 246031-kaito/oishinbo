/**
 * C08 basePage.js — 画面の共通クラス
 * 内部設計書 Ver.1.9「C08 basePage.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：すべての画面クラスの親。表示（render）・イベントの登録・Firestore の監視の解除・読み込み中の表示・エラー表示など、どの画面でも使う処理をまとめる。画面クラスは render と bind を上書きする。
 *
 * 使うシート：C15 dialog.js、C10 messages.js
 * 使われているシート：P01〜P19（すべての画面が継承する）
 * 利用するモジュール（実装するときに import する）：dialog.js, messages.js, firebase/firestore（onSnapshot）
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

export default class BasePage {
  /**
   * 画面を差し込む場所
   * @type {HTMLElement}
   * @protected
   */
  root;

  /**
   * URL の ? 以降
   * @type {URLSearchParams}
   * @protected
   */
  params;

  /**
   * unmount で呼ぶ解除処理
   * @type {Array<Function>}
   * @protected
   */
  cleanups = [];

  /**
   * public / member / host / admin
   * @type {string}
   */
  static access = "member";

  /**
   * @param {HTMLElement} root
   * @param {URLSearchParams} params
   */
  constructor(root, params) {
    this.root = root;
    this.params = params;
  }

  /**
   * 画面を表示する
   * @returns {Promise<void>}
   * try - catch：Error → showError(e.messageId ?? "E99")
   * 処理内容詳細：内部設計書 Ver.1.9「C08 basePage.js」
   */
  async mount() {
    throw new Error('未実装：BasePage.mount');
  }

  /**
   * 画面ごとに上書きする
   * @returns {Promise<void> / string / void}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「C08 basePage.js」
   */
  async load() {
    throw new Error('未実装：BasePage.load');
  }

  /**
   * 画面ごとに上書きする
   * @returns {Promise<void> / string / void}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「C08 basePage.js」
   */
  async render() {
    throw new Error('未実装：BasePage.render');
  }

  /**
   * 画面ごとに上書きする
   * @returns {Promise<void> / string / void}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「C08 basePage.js」
   */
  async bind() {
    throw new Error('未実装：BasePage.bind');
  }

  /**
   * イベントを登録する（解除も自動）
   * @param {string} selector
   * @param {string} type
   * @param {Function} handler handler(e, el) の形で呼ぶ。e：イベント、el：selector に合った要素（押された部品）。
   *   各画面の bind() は「(e, el) => …」で書いているので、この形を守る（docs/画面の書き方.md の 4.）
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「C08 basePage.js」
   */
  on(selector, type, handler) {
    throw new Error('未実装：BasePage.on');
  }

  /**
   * Firestore を監視する（解除も自動）
   * @param {Query | DocumentReference} ref
   * @param {Function} cb
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「C08 basePage.js」
   */
  watch(ref, cb) {
    throw new Error('未実装：BasePage.watch');
  }

  /**
   * 画面を閉じる
   * 処理内容詳細：内部設計書 Ver.1.9「C08 basePage.js」
   */
  unmount() {
    throw new Error('未実装：BasePage.unmount');
  }

  /**
   * メッセージを出す
   * @param {string} messageId
   * @param {Object} [vars] （省略可）
   * @returns {void / Promise<boolean>}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「C08 basePage.js」
   */
  showError(messageId, vars) {
    throw new Error('未実装：BasePage.showError');
  }

  /**
   * メッセージを出す
   * @param {string} messageId
   * @param {Object} [vars] （省略可）
   * @returns {void / Promise<boolean>}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「C08 basePage.js」
   */
  toast(messageId, vars) {
    throw new Error('未実装：BasePage.toast');
  }

  /**
   * メッセージを出す
   * @param {string} messageId
   * @param {Object} [vars] （省略可）
   * @returns {void / Promise<boolean>}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「C08 basePage.js」
   */
  confirm(messageId, vars) {
    throw new Error('未実装：BasePage.confirm');
  }

  /**
   * HTML に入れる文字をエスケープする
   * @param {any} value
   * @returns {string}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「C08 basePage.js」
   */
  esc(value) {
    throw new Error('未実装：BasePage.esc');
  }
}
