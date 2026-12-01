/**
 * P19 noticesPopup.js — お知らせの一覧
 * 内部設計書 Ver.1.9「P19 noticesPopup.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：ヘッダーのベルを押すと開くポップアップ。未入力の家族、作成した献立、健康の変化の更新、バッジ、給食の自動記録などのお知らせを表示する。（外部設計書：15 お知らせの一覧）
 *
 * 外部設計書の画面：15 お知らせの一覧
 * 使うシート：C08 basePage.js（継承）、C06 appStore.js、C03 firebaseClient.js
 * 使われているシート：C07 layout.js
 * 利用するモジュール（実装するときに import する）：appStore.js, firebaseClient.js（db）, firebase/firestore
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class NoticesPopup extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "member";

  /**
   * @type {Function | null}
   */
  static #unsub = null;

  /**
   * 開く・閉じる
   * 処理内容詳細：内部設計書 Ver.1.9「P19 noticesPopup.js」
   */
  static toggle() {
    throw new Error('未実装：NoticesPopup.toggle');
  }

  /**
   * お知らせを押す
   * @param {Object} notice
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P19 noticesPopup.js」
   */
  async #onOpenNotice(notice) {
    throw new Error('未実装：NoticesPopup.onOpenNotice');
  }

  /**
   * すべて既読にする
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P19 noticesPopup.js」
   */
  async #onReadAll() {
    throw new Error('未実装：NoticesPopup.onReadAll');
  }
}
