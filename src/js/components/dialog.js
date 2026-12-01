/**
 * C15 dialog.js — 確認・お知らせの表示
 * 内部設計書 Ver.1.9「C15 dialog.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：確認のダイアログ（例：献立を作り直しますか？）、画面下に出る短いお知らせ（トースト）、スマホで下から出るシートをまとめる。<dialog> 要素を使う。
 *
 * 使うシート：C10 messages.js
 * 使われているシート：C02 router.js、C08 basePage.js、P02 passwordResetDialog.js、P07 homePage.js、P11 cookedSheet.js、P14 healthPage.js、P15 settingsPage.js、P16 adminMenuPage.js
 * 利用するモジュール（実装するときに import する）：messages.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

export default class Dialog {
  /**
   * 1つを使い回す
   * @type {HTMLDialogElement}
   */
  static #el;

  /**
   * 確認する
   * @param {string} messageId
   * @param {Object} vars
   * @param {Object} labels （OK・キャンセルの文字）
   * @returns {Promise<boolean>}
   * 処理内容詳細：内部設計書 Ver.1.9「C15 dialog.js」
   */
  static async confirm(messageId, vars, labels) {
    throw new Error('未実装：Dialog.confirm');
  }

  /**
   * 短く知らせる
   * @param {string} messageId
   * @param {"info" | "error"} type
   * 処理内容詳細：内部設計書 Ver.1.9「C15 dialog.js」
   */
  static toast(messageId, type) {
    throw new Error('未実装：Dialog.toast');
  }

  /**
   * シート・ダイアログを開く
   * @param {string} html
   * @returns {HTMLElement}
   * 処理内容詳細：内部設計書 Ver.1.9「C15 dialog.js」
   */
  static sheet(html) {
    throw new Error('未実装：Dialog.sheet');
  }
}
