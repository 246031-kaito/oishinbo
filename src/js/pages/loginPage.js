/**
 * P01 loginPage.js — ログイン
 * 外部設計書 Ver.1.1「01_ログイン画面設計書」（画面ID：LOGIN）・URL：#/login
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：メールアドレスとパスワードでログインする。確認メールが済んでいないときは再送のダイアログを出す。（外部設計書：01 ログイン画面）
 * 呼ぶ API：なし
 */

import BasePage from '../basePage.js';
import AuthService from '../authService.js';                          // ログイン・会員登録
import Validator from '../validator.js';                              // 入力チェック
import Dialog from '../components/dialog.js';                         // 確認・トースト・シート
import PasswordResetDialog from './passwordResetDialog.js';           // パスワード再設定

export default class LoginPage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "public";

  /**
   * ログイン画面の HTML を返す
   * @returns {string}
   */
  render() {
    // 1. 左にブランドの文、右にログインのカード（メール・パスワード・ログイン状態を保持・ボタン）を作る。

    // ▼ ここに画面の HTML を書く（書き方の 2.〜5.）。外部設計書の項目を見本として並べてある
    //   データを入れるところは ${ }、人が入力した文字は必ずエスケープする（書き方の 3.）
    return `
      <div class="auth-layout">
        <section class="auth-brand">
          <p class="side-nav__logo"><span class="side-nav__logo-mark"></span>おいしん坊</p>
          <!-- No.1 brandArea：家族の毎日に、おいしい安心を。  左側のキャッチコピー -->
          <p class="auth-brand__copy" data-item="brandArea">家族の毎日に、おいしい安心を。</p>
        </section>
        <form class="card stack" data-form novalidate>
          <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
          <p class="message message--error" data-message></p>
          <!-- No.2 emailField：メールアドレス  必須／1〜254文字／メールアドレスの形式であること -->
          <label class="field" for="emailField">
            <span class="field-label">メールアドレス</span>
            <input type="email" id="emailField" name="emailField" class="input" maxlength="254" autocomplete="email">
            <p class="field-error" data-error-for="emailField"></p>
          </label>

          <!-- No.3 passwordField：パスワード  伏せ字  必須／8〜64文字 -->
          <label class="field" for="passwordField">
            <span class="field-label">パスワード</span>
            <input type="password" id="passwordField" name="passwordField" class="input" maxlength="64" autocomplete="current-password">
            <p class="field-error" data-error-for="passwordField"></p>
          </label>

          <!-- No.4 keepLoginCheck：ログイン状態を保持 -->
          <label class="checkbox">
            <input type="checkbox" id="keepLoginCheck" name="keepLoginCheck">
            ログイン状態を保持
          </label>

          <!-- No.5 passwordResetLink：パスワードを忘れた  パスワード再設定ダイアログを開く -->
          <button type="button" class="btn btn-link" data-action="passwordResetLink">パスワードを忘れた</button>

          <!-- No.6 keepLoginNote：共有の端末ではオフにしてください  学校・家族のパソコンなど -->
          <p class="muted" data-item="keepLoginNote">共有の端末ではオフにしてください</p>

          <!-- No.7 loginButton：ログイン -->
          <button type="submit" class="btn btn-primary btn-block" data-action="loginButton">ログイン</button>

          <!-- No.8 joinButton：世帯参加でつづける  世帯参加画面へ -->
          <button type="button" class="btn btn-outline btn-block" data-action="joinButton">世帯参加でつづける</button>

          <!-- No.9 registerLink：無料で新規登録  会員登録画面へ -->
          <button type="button" class="btn btn-link" data-action="registerLink">無料で新規登録</button>
        </form>
      </div>
    `;
  }

  /**
   * ボタンなどと、押したときの動きをつなぐ
   */
  bind() {
    // ▼ 「data-action="〇〇"」の部品を押したら、どのメソッドを動かすかを書く（書き方の 4.）
    //   this.on(探す部品, イベントの種類, (e, el) => 動かすメソッド)  e：イベント、el：押された部品
    this.on('form[data-form]', 'submit', (e) => {
      e.preventDefault(); // 画面が読み直されないようにする
      this.#onSubmit(e);
    });
    this.on('[data-action="passwordResetLink"]', 'click', (e, el) => this.#onForgot()); // パスワードを忘れた
    this.on('[data-action="joinButton"]', 'click', (e, el) => this.#onJoin()); // 世帯参加でつづける
    this.on('[data-action="registerLink"]', 'click', (e, el) => this.#onSignUp()); // 無料で新規登録
  }

  /**
   * ログインする
   * @param {SubmitEvent} e
   * @returns {Promise<void>}
   */
  async #onSubmit(e) {
    // 1. Validator.validate（メール：必須・形式、パスワード：必須）。エラーなら 01.E01 を出して終わる。
    // 2. ボタンを押せなくして AuthService.login(email, password, keep)。
    // 3. emailVerified が false なら PasswordResetDialog.open("verify", email)。
    // 4. 成功したら main.js の onAuthChanged がホームへ移す。

    // TODO ここに書く
  }

  /**
   * リンクの処理
   */
  #onForgot() {
    // 1. パスワードを忘れた → PasswordResetDialog.open("reset")。
    // 2. 世帯参加でつづける → #/join。無料で新規登録 → #/signup。

    // TODO ここに書く。画面を移るときは location.hash = '#/join'; のように書く（書き方の 8.）
  }

  /**
   * リンクの処理
   */
  #onJoin() {
    // 1. パスワードを忘れた → PasswordResetDialog.open("reset")。
    // 2. 世帯参加でつづける → #/join。無料で新規登録 → #/signup。

    // TODO ここに書く。画面を移るときは location.hash = '#/join'; のように書く（書き方の 8.）
  }

  /**
   * リンクの処理
   */
  #onSignUp() {
    // 1. パスワードを忘れた → PasswordResetDialog.open("reset")。
    // 2. 世帯参加でつづける → #/join。無料で新規登録 → #/signup。

    // TODO ここに書く。画面を移るときは location.hash = '#/join'; のように書く（書き方の 8.）
  }
}
