/**
 * P02 passwordResetDialog.js — パスワード再設定・確認メールの再送
 * 外部設計書 Ver.1.1「01b_パスワード再設定・確認メールの再送」（画面ID：PASSWORD_RESET）（URL なし：ほかの画面の中から開く）
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：ログイン画面に重なる2種類のダイアログ（パスワード再設定、メールアドレスの確認が済んでいないとき）。（外部設計書：01b パスワード再設定・確認メールの再送）
 * 呼ぶ API：なし
 */

import BasePage from '../basePage.js';
import AuthService from '../authService.js';                          // ログイン・会員登録
import Validator from '../validator.js';                              // 入力チェック
import Dialog from '../components/dialog.js';                         // 確認・トースト・シート

export default class PasswordResetDialog extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "public";

  /** #mode @type {"reset" | "verify"} */
  #mode;

  /**
   * ダイアログを開く
   * @param {string} mode
   * @param {string} email（省略可）
   */
  static open(mode, email) {
    // 1. mode に合う HTML を Dialog.sheet で出す。メールアドレスは引き継ぐ。

    // ▼ ここに画面の HTML を書く（書き方の 2.〜5.）。外部設計書の項目を見本として並べてある
    //   データを入れるところは ${ }、人が入力した文字は必ずエスケープする（書き方の 3.）
    const html = `
      <div class="stack">
        <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
        <p class="message message--error" data-message></p>
        <div class="stack">
          <!-- No.1 resetTitle：パスワードの再設定  ダイアログ1 -->
          <h2 class="card__title" data-item="resetTitle">パスワードの再設定</h2>

          <!-- No.2 resetEmailField：メールアドレス  ログイン画面の入力を初期表示  必須／1〜254文字／初期値：ログイン画面のメールアドレス／メールアドレスの形式であること -->
          <label class="field" for="resetEmailField">
            <span class="field-label">メールアドレス</span>
            <input type="email" id="resetEmailField" name="resetEmailField" class="input" maxlength="254" autocomplete="email">
            <p class="field-error" data-error-for="resetEmailField"></p>
          </label>

          <!-- No.3 sendResetButton：再設定メールを送る -->
          <button type="button" class="btn btn-primary" data-action="sendResetButton">再設定メールを送る</button>

          <!-- No.4 closeButton：閉じる -->
          <button type="button" class="btn btn-outline" data-action="closeButton">閉じる</button>

          <!-- No.5 verifyTitle：メールアドレスの確認が済んでいません  ダイアログ2：未確認でログインしたとき -->
          <h2 class="card__title" data-item="verifyTitle">メールアドレスの確認が済んでいません</h2>

          <!-- No.6 resendVerifyButton：確認メールを再送する  ログインを試したアカウントに再送 -->
          <button type="button" class="btn btn-primary" data-action="resendVerifyButton">確認メールを再送する</button>
        </div>
      </div>
    `;
    // TODO html を Dialog.sheet(html) で出し、ボタンに動きをつなぐ（書き方の 9.）
    console.log(html);
  }

  /**
   * 再設定メールを送る
   * @returns {Promise<void>}
   */
  async #sendReset() {
    // 1. メールアドレスを Validator でチェック（01b.E01）。
    // 2. AuthService.resetPassword。
    // 3. 「メールを送信しました…」（01b.I01）を出す。

    // TODO ここに書く
  }

  /**
   * 確認メールを再送する
   * @returns {Promise<void>}
   */
  async #resendVerify() {
    // 1. AuthService.resendVerify()。
    // 2. 60秒以内なら 01b.E02 を出す。

    // TODO ここに書く
  }
}
