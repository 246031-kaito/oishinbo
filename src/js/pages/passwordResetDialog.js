/**
 * P02 passwordResetDialog.js — パスワード再設定・確認メールの再送
 * 内部設計書 Ver.1.9「P02 passwordResetDialog.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：ログイン画面に重なる2種類のダイアログ（パスワード再設定、メールアドレスの確認が済んでいないとき）。（外部設計書：06b パスワード再設定・確認メールの再送）
 *
 * 外部設計書の画面：06b パスワード再設定・確認メールの再送
 * 使うシート：C08 basePage.js（継承）、C05 authService.js、C15 dialog.js
 * 使われているシート：P01 loginPage.js
 * 利用するモジュール（実装するときに import する）：authService.js, dialog.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class PasswordResetDialog extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "public";

  /**
   * @type {"reset" | "verify"}
   */
  #mode;

  /**
   * ダイアログを開く
   * @param {string} mode
   * @param {string} [email] （省略可）
   * 処理内容詳細：内部設計書 Ver.1.9「P02 passwordResetDialog.js」
   */
  open(mode, email) {
    throw new Error('未実装：PasswordResetDialog.open');
  }

  /**
   * 再設定メールを送る
   * @returns {Promise<void>}
   * try - catch：ApiError → E99
   * 処理内容詳細：内部設計書 Ver.1.9「P02 passwordResetDialog.js」
   */
  async #sendReset() {
    throw new Error('未実装：PasswordResetDialog.sendReset');
  }

  /**
   * 確認メールを再送する
   * @returns {Promise<void>}
   * try - catch：ApiError
   * 処理内容詳細：内部設計書 Ver.1.9「P02 passwordResetDialog.js」
   */
  async #resendVerify() {
    throw new Error('未実装：PasswordResetDialog.resendVerify');
  }
}
