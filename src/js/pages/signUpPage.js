/**
 * P03 signUpPage.js — 会員登録（STEP1）
 * 外部設計書 Ver.1.1「02_会員登録画面設計書」（画面ID：SIGN_UP）・URL：#/signup
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：ホストのアカウントと世帯を作る。身長・体重は任意、活動量・目標は「くわしい設定」に入れて最初は閉じておく。（外部設計書：02 会員登録画面）
 * 呼ぶ API：F01 createHousehold.js
 */

import BasePage from '../basePage.js';
import ApiClient from '../apiClient.js';                              // サーバーの API を呼ぶ
import AppStore from '../appStore.js';                                // ログイン中の人・世帯・家族
import AuthService from '../authService.js';                          // ログイン・会員登録
import Validator from '../validator.js';                              // 入力チェック
import * as goals from '../../shared/goals.js';                       // 計算・道具

export default class SignUpPage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "public";

  /** 外部設計書 07 のデータバリデーション（世帯名20・名前20・表示名10・メール・パスワード・生年月日・身長100〜250・体重20〜300） @type {Object} */
  static #SCHEMA;

  /**
   * フォームを作る
   * @returns {string}
   */
  render() {
    // 1. 生年月日は年・月・日の select（年は今年−120〜今年−18）。
    // 2. くわしい設定（活動量・目標・目標の強さ・妊娠中など）は <details> で閉じておく。

    // ▼ ここに画面の HTML を書く（書き方の 2.〜5.）。外部設計書の項目を見本として並べてある
    //   データを入れるところは ${ }、人が入力した文字は必ずエスケープする（書き方の 3.）
    return `
      <div class="auth-layout">
        <section class="auth-brand">
          <p class="side-nav__logo"><span class="side-nav__logo-mark"></span>おいしん坊</p>
          <!-- No.1 stepIndicator：STEP 1 OF 3  あなたの情報・家族の登録・完了  左側。今のステップを緑で表示 -->
          <p class="steps" data-item="stepIndicator">STEP 1 OF 3  あなたの情報・家族の登録・完了</p>
        </section>
        <form class="card stack" data-form novalidate>
          <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
          <p class="message message--error" data-message></p>
          <!-- No.2 householdNameField：世帯名  家族に表示される  必須／1〜20文字 -->
          <label class="field" for="householdNameField">
            <span class="field-label">世帯名</span>
            <input type="text" id="householdNameField" name="householdNameField" class="input" maxlength="20">
            <p class="field-error" data-error-for="householdNameField"></p>
          </label>

          <!-- No.3 nameField：お名前  本人の氏名  必須／1〜20文字 -->
          <label class="field" for="nameField">
            <span class="field-label">お名前</span>
            <input type="text" id="nameField" name="nameField" class="input" maxlength="20">
            <p class="field-error" data-error-for="nameField"></p>
          </label>

          <!-- No.4 displayNameField：家族内で表示する名前  例：ママ  必須／1〜10文字 -->
          <label class="field" for="displayNameField">
            <span class="field-label">家族内で表示する名前</span>
            <input type="text" id="displayNameField" name="displayNameField" class="input" maxlength="10" placeholder="ママ">
            <p class="field-error" data-error-for="displayNameField"></p>
          </label>

          <!-- No.5 emailField：メールアドレス  必須／1〜254文字／メールアドレスの形式であること -->
          <label class="field" for="emailField">
            <span class="field-label">メールアドレス</span>
            <input type="email" id="emailField" name="emailField" class="input" maxlength="254" autocomplete="email">
            <p class="field-error" data-error-for="emailField"></p>
          </label>

          <!-- No.6 passwordField：パスワード  英字と数字を含む8文字以上  必須／8〜64文字／英字と数字を両方含むこと -->
          <label class="field" for="passwordField">
            <span class="field-label">パスワード</span>
            <input type="password" id="passwordField" name="passwordField" class="input" maxlength="64" autocomplete="new-password">
            <p class="field-error" data-error-for="passwordField"></p>
          </label>

          <!-- No.7 passwordConfirmField：パスワード（確認） -->
          <label class="field" for="passwordConfirmField">
            <span class="field-label">パスワード（確認）</span>
            <input type="password" id="passwordConfirmField" name="passwordConfirmField" class="input" autocomplete="new-password">
            <p class="field-error" data-error-for="passwordConfirmField"></p>
          </label>

          <!-- No.8 ageField：年齢 -->
          <label class="field" for="ageField">
            <span class="field-label">年齢</span>
            <input type="number" id="ageField" name="ageField" class="input">
            <p class="field-error" data-error-for="ageField"></p>
          </label>

          <!-- No.9 sexSelect：性別  プルダウン  必須 -->
          <label class="field" for="sexSelect">
            <span class="field-label">性別</span>
            <select id="sexSelect" name="sexSelect" class="input">
              <option value="">選んでください</option>
              <!-- 選択肢を書く：<option value="値">表示</option> -->
            </select>
            <p class="field-error" data-error-for="sexSelect"></p>
          </label>

          <!-- No.10 heightField：身長（cm）  2〜5文字／入力したときは100〜250（小数1桁まで） -->
          <label class="field" for="heightField">
            <span class="field-label">身長（cm）</span>
            <input type="number" id="heightField" name="heightField" class="input">
            <p class="field-error" data-error-for="heightField"></p>
          </label>

          <!-- No.11 weightField：体重（kg）  2〜5文字／入力したときは20〜300（小数1桁まで） -->
          <label class="field" for="weightField">
            <span class="field-label">体重（kg）</span>
            <input type="number" id="weightField" name="weightField" class="input">
            <p class="field-error" data-error-for="weightField"></p>
          </label>

          <!-- No.12 activitySeg：普段の活動量  低い・ふつう・高い  必須／初期値：ふつう -->
          <div class="field">
            <span class="field-label">普段の活動量</span>
            <div class="segmented">
              <label><input type="radio" name="activitySeg" value="低い"><span>低い</span></label>
              <label><input type="radio" name="activitySeg" value="ふつう" checked><span>ふつう</span></label>
              <label><input type="radio" name="activitySeg" value="高い"><span>高い</span></label>
            </div>
          </div>

          <!-- No.13 goalSeg：目標  体重を減らす・維持する・体重を増やす  必須／初期値：維持する／BMIが18.5未満なら「体重を減らす」を選べない -->
          <div class="field">
            <span class="field-label">目標</span>
            <div class="segmented">
              <label><input type="radio" name="goalSeg" value="体重を減らす"><span>体重を減らす</span></label>
              <label><input type="radio" name="goalSeg" value="維持する" checked><span>維持する</span></label>
              <label><input type="radio" name="goalSeg" value="体重を増やす"><span>体重を増やす</span></label>
            </div>
          </div>

          <!-- No.14 goalWidthSeg：目標の強さ  ゆるめ（80〜120%）・標準（90〜110%）  必須／初期値：ゆるめ -->
          <div class="field">
            <span class="field-label">目標の強さ</span>
            <div class="segmented">
              <label><input type="radio" name="goalWidthSeg" value="ゆるめ（80〜120%）" checked><span>ゆるめ（80〜120%）</span></label>
              <label><input type="radio" name="goalWidthSeg" value="標準（90〜110%）"><span>標準（90〜110%）</span></label>
            </div>
          </div>

          <!-- No.15 specialCheck：妊娠中・授乳中・食事制限がある  オンにすると目標値は参考になる  初期値：オフ -->
          <label class="checkbox">
            <input type="checkbox" id="specialCheck" name="specialCheck">
            妊娠中・授乳中・食事制限がある
          </label>

          <!-- No.16 nextButton：次へ：家族を登録する -->
          <button type="submit" class="btn btn-primary btn-block" data-action="nextButton">次へ：家族を登録する</button>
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
    this.on('[name="ageField"]', 'change', (e, el) => this.#onBirthChange()); // 年齢
    this.on('[name="heightField"]', 'change', (e, el) => this.#onBodyChange()); // 身長（cm）
    this.on('[name="weightField"]', 'change', (e, el) => this.#onBodyChange()); // 体重（kg）
  }

  /**
   * 年齢を表示する
   */
  #onBirthChange() {
    // 1. goals.calcAge(生年月日) を横に「38歳」と出す。

    // TODO ここに書く
  }

  /**
   * BMI の確認
   */
  #onBodyChange() {
    // 1. 身長・体重が両方あれば BMI を計算し、18.5 未満なら「体重を減らす」を押せなくして 02.W01 を出す。

    // TODO ここに書く
  }

  /**
   * 登録して次へ
   * @param {SubmitEvent} e
   * @returns {Promise<void>}
   */
  async #onSubmit(e) {
    // 1. Validator.validate(values, #SCHEMA)。エラーなら showErrors して終わる。
    // 2. AuthService.signUp(email, password)（確認メールも送る）。
    // 3. ApiClient.call("createHousehold", { householdName, name, displayName, 
    //    birthDate, sex, height, weight, activity, goal, goalWidth, special })。
    // 4. AppStore.load(uid) のあと #/member/new?step=2（家族の登録）へ移る。

    // ▼ サーバーの API「createHousehold」を呼ぶ（送る項目は内部設計書「API入出力項目」の createHousehold）
    try {
      const result = await ApiClient.call('createHousehold', {
        // householdName,  ← 送る値を入れる
        // name,  ← 送る値を入れる
        // displayName,  ← 送る値を入れる
        // birthDate,  ← 送る値を入れる
        // sex,  ← 送る値を入れる
        // height,  ← 送る値を入れる
        // weight,  ← 送る値を入れる
        // activity,  ← 送る値を入れる
        // goal,  ← 送る値を入れる
        // goalWidth,  ← 送る値を入れる
        // special,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }
}
