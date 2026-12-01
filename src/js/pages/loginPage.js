/**
 * P01 loginPage.js — ログイン
 * 内部設計書 Ver.1.9「P01 loginPage.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：メールアドレスとパスワードでログインする。確認メールが済んでいないときは再送のダイアログを出す。（外部設計書：06 ログイン画面）
 *
 * 外部設計書の画面：06 ログイン画面
 * 使うシート：C08 basePage.js（継承）、C05 authService.js、C09 validator.js、P02 passwordResetDialog.js
 * 使われているシート：C01 main.js（ROUTES で URL と結び付ける）
 * 利用するモジュール（実装するときに import する）：authService.js, validator.js, passwordResetDialog.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class LoginPage extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "public";

  /**
   * ログイン画面の HTML を返す
   * @returns {string}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「P01 loginPage.js」
   */
  render() {
    throw new Error('未実装：LoginPage.render');
  }

  /**
   * ログインする
   * @param {SubmitEvent} e
   * @returns {Promise<void>}
   * try - catch：ApiError → showError(messageId)。ボタンを戻す
   * 処理内容詳細：内部設計書 Ver.1.9「P01 loginPage.js」
   */
  async #onSubmit(e) {
    throw new Error('未実装：LoginPage.onSubmit');
  }

  /**
   * リンクの処理
   * 処理内容詳細：内部設計書 Ver.1.9「P01 loginPage.js」
   */
  #onForgot() {
    throw new Error('未実装：LoginPage.onForgot');
  }

  /**
   * リンクの処理
   * 処理内容詳細：内部設計書 Ver.1.9「P01 loginPage.js」
   */
  #onJoin() {
    throw new Error('未実装：LoginPage.onJoin');
  }

  /**
   * リンクの処理
   * 処理内容詳細：内部設計書 Ver.1.9「P01 loginPage.js」
   */
  #onSignUp() {
    throw new Error('未実装：LoginPage.onSignUp');
  }
}
