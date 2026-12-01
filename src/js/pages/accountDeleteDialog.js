/**
 * P17 accountDeleteDialog.js — アカウントの削除
 * 内部設計書 Ver.1.9「P17 accountDeleteDialog.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：アカウントを削除する前の確認。ホストは、ホストを引き継いで自分だけ削除するか、世帯ごと削除するかを選ぶ。（外部設計書：12c アカウント削除（ホストの引き継ぎ））
 *
 * 外部設計書の画面：12c アカウント削除（ホストの引き継ぎ）
 * 使うシート：C08 basePage.js（継承）、C04 apiClient.js、C05 authService.js、C06 appStore.js
 * 呼ぶ API：F09 deleteAccount.js
 * 使われているシート：P15 settingsPage.js
 * 利用するモジュール（実装するときに import する）：apiClient.js, authService.js, appStore.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class AccountDeleteDialog extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "member";

  /**
   * ダイアログを開く
   * 処理内容詳細：内部設計書 Ver.1.9「P17 accountDeleteDialog.js」
   */
  open() {
    throw new Error('未実装：AccountDeleteDialog.open');
  }

  /**
   * 削除する
   * @returns {Promise<void>}
   * try - catch：ApiError（12c E02 など）
   * 処理内容詳細：内部設計書 Ver.1.9「P17 accountDeleteDialog.js」
   */
  async #onDelete() {
    throw new Error('未実装：AccountDeleteDialog.onDelete');
  }
}
