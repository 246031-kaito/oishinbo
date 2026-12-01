/**
 * P06 joinFamilyPage.js — 世帯への参加
 * 外部設計書 Ver.1.1「03_世帯参加画面設計書」（画面ID：JOIN_FAMILY）・URL：#/join?c=
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：ホストから送られた招待リンク（#/join?c=コード）を開き、ファミリーアカウントとして世帯に参加する。（外部設計書：03 世帯参加画面）
 * 呼ぶ API：F03 invite.js
 */

import BasePage from '../basePage.js';
import ApiClient from '../apiClient.js';                              // サーバーの API を呼ぶ
import AuthService from '../authService.js';                          // ログイン・会員登録
import Validator from '../validator.js';                              // 入力チェック

export default class JoinFamilyPage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "public";

  /** URL のコード @type {string} */
  #code;

  /** { householdName, displayName } @type {Object} */
  #invite;

  /**
   * 画面の HTML を返す
   * @returns {string}
   */
  render() {
    // ▼ ここに画面の HTML を書く（書き方の 2.〜5.）。外部設計書の項目を見本として並べてある
    //   データを入れるところは ${ }、人が入力した文字は必ずエスケープする（書き方の 3.）
    return `
      <div class="auth-layout">
        <section class="auth-brand">
          <p class="side-nav__logo"><span class="side-nav__logo-mark"></span>おいしん坊</p>
          <!-- No.1 brandArea：家族の食卓に参加しよう。  左側 -->
          <p class="auth-brand__copy" data-item="brandArea">家族の食卓に参加しよう。</p>
        </section>
        <form class="card stack" data-form novalidate>
          <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
          <p class="message message--error" data-message></p>
          <!-- No.2 inviteLinkNotice：✓ 招待リンクから開いたので、田中家への参加コードは入力済みです  リンクのコードから世帯名を表示  表示するデータ：invite.code -->
          <p class="message message--warn" data-item="inviteLinkNotice">✓ 招待リンクから開いたので、田中家への参加コードは入力済みです</p>

          <!-- No.3 nameField：お名前  本人の氏名  必須／1〜20文字 -->
          <label class="field" for="nameField">
            <span class="field-label">お名前</span>
            <input type="text" id="nameField" name="nameField" class="input" maxlength="20">
            <p class="field-error" data-error-for="nameField"></p>
          </label>

          <!-- No.4 displayNameField：家族内で表示する名前  ホストが登録した名前が入っている（変更できる）  必須／1〜10文字／初期値：ホストが登録した名前／世帯の中で重複しないこと -->
          <label class="field" for="displayNameField">
            <span class="field-label">家族内で表示する名前</span>
            <input type="text" id="displayNameField" name="displayNameField" class="input" maxlength="10">
            <p class="field-error" data-error-for="displayNameField"></p>
          </label>

          <!-- No.5 emailField：メールアドレス  必須／1〜254文字／メールアドレスの形式であること -->
          <label class="field" for="emailField">
            <span class="field-label">メールアドレス</span>
            <input type="email" id="emailField" name="emailField" class="input" maxlength="254" autocomplete="email">
            <p class="field-error" data-error-for="emailField"></p>
          </label>

          <!-- No.6 passwordField：パスワード  必須／8〜64文字／英字と数字を両方含むこと -->
          <label class="field" for="passwordField">
            <span class="field-label">パスワード</span>
            <input type="password" id="passwordField" name="passwordField" class="input" maxlength="64" autocomplete="new-password">
            <p class="field-error" data-error-for="passwordField"></p>
          </label>

          <!-- No.7 joinButton：参加する  コードを確認した後、世帯名を表示 -->
          <button type="submit" class="btn btn-primary btn-block" data-action="joinButton">参加する</button>

          <!-- No.8 helpText：コードがわからない場合は、世帯の管理者に確認してください -->
          <p class="muted" data-item="helpText">コードがわからない場合は、世帯の管理者に確認してください</p>

          <!-- No.9 backLink：ログインに戻る -->
          <button type="button" class="btn btn-link" data-action="backLink">ログインに戻る</button>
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
      this.#onSubmit();
    });
    this.on('[data-action="backLink"]', 'click', () => { location.hash = '#/login'; }); // ログインに戻る → ログイン画面
  }

  /**
   * リンクのコードを確認する
   * @returns {Promise<void>}
   */
  async load() {
    // 1. params.get("c") を #code にする。なければ 03.E02。
    // 2. ApiClient.call("invite", { action: "verify", code }, { public: true 
    //    })。
    // 3. 世帯名と、ホストが登録した表示名を #invite に入れる。

    // ▼ サーバーの API「invite」を呼ぶ（送る項目は内部設計書「API入出力項目」の invite）
    try {
      const result = await ApiClient.call('invite', {
        action: 'verify',
        // code,  ← 送る値を入れる
      }, { public: true });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }

  /**
   * 参加する
   * @returns {Promise<void>}
   */
  async #onSubmit() {
    // 1. Validator.validate（名前・表示名・メール・パスワード）。
    // 2. AuthService.signUp(email, password)。
    // 3. ApiClient.call("invite", { action: "join", code, name, displayName 
    //    })（メール確認の前でも呼べる）。
    // 4. 03.I01 を出し、確認メールを送ったことを伝えて #/login?verify=1 へ（確認が済んだらログインして #/home）
    //    。

    // ▼ サーバーの API「invite」を呼ぶ（送る項目は内部設計書「API入出力項目」の invite）
    try {
      const result = await ApiClient.call('invite', {
        action: 'join',
        // code,  ← 送る値を入れる
        // name,  ← 送る値を入れる
        // displayName,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }
}
