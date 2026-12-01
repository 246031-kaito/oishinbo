/**
 * P05 signUpDonePage.js — 会員登録の完了（STEP3）
 * 内部設計書 Ver.1.9「P05 signUpDonePage.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：登録した家族を確認し、家族を招待するかホームへ進む。（外部設計書：07b 会員登録の完了画面）
 *
 * 外部設計書の画面：07b 会員登録の完了画面
 * 使うシート：C08 basePage.js（継承）、C06 appStore.js
 * 使われているシート：C01 main.js（ROUTES で URL と結び付ける）
 * 利用するモジュール（実装するときに import する）：appStore.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class SignUpDonePage extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "host";

  /**
   * 完了の画面を作る
   * @returns {string}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「P05 signUpDonePage.js」
   */
  render() {
    throw new Error('未実装：SignUpDonePage.render');
  }

  /**
   * ボタン
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「P05 signUpDonePage.js」
   */
  bind() {
    throw new Error('未実装：SignUpDonePage.bind');
  }
}
