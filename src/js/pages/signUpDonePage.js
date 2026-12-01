/**
 * P05 signUpDonePage.js — 会員登録の完了（STEP3）
 * 外部設計書 Ver.1.1「02b_会員登録の完了画面」（画面ID：SIGN_UP_DONE）・URL：#/signup/done
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：登録した家族を確認し、家族を招待するかホームへ進む。（外部設計書：02b 会員登録の完了画面）
 * 呼ぶ API：なし
 */

import BasePage from '../basePage.js';
import AppStore from '../appStore.js';                                // ログイン中の人・世帯・家族

export default class SignUpDonePage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "host";

  /**
   * 完了の画面を作る
   * @returns {string}
   */
  render() {
    // 1. AppStore.members を並べる。ファミリーには「招待リンクを送って参加してもらう」を出す。
    // 2. 確認メールを送ったこと（02b.I01）を出す。

    // ▼ ここに画面の HTML を書く（書き方の 2.〜5.）。外部設計書の項目を見本として並べてある
    //   データを入れるところは ${ }、人が入力した文字は必ずエスケープする（書き方の 3.）
    return `
      <div class="page">
        <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
        <p class="message message--error" data-message></p>
        <section class="card stack">
          <!-- No.1 stepIndicator：1 あなたの情報・2 家族の登録・3 完了  3つとも緑 -->
          <p class="muted" data-item="stepIndicator">1 あなたの情報・2 家族の登録・3 完了</p>

          <!-- No.2 doneTitle：田中家の登録が完了しました  表示するデータ：household.name -->
          <h2 class="card__title" data-item="doneTitle">田中家の登録が完了しました</h2>

          <!-- No.3 memberList：登録した家族  名前と種類。ファミリーには「招待コードを送って参加してもらう」  表示するデータ：members[] -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="memberList">
            <div class="list-row">登録した家族</div>
          </div>

          <!-- No.4 verifyNote：確認メールを送りました  表示するデータ：email -->
          <p class="muted" data-item="verifyNote">確認メールを送りました</p>

          <!-- No.5 inviteButton：家族を招待する  設定画面（招待コードの発行）へ -->
          <button type="button" class="btn btn-outline" data-action="inviteButton">家族を招待する</button>

          <!-- No.6 homeButton：ホームへ進む  確認メールで確認が認証されるとボタンが押せるようになる -->
          <button type="button" class="btn btn-outline" data-action="homeButton">ホームへ進む</button>
        </section>
      </div>
    `;
  }

  /**
   * ボタン
   */
  bind() {
    // 1. 家族に招待リンクを送る → #/settings。ホームへ進む → #/home。

    // ▼ 「data-action="〇〇"」の部品を押したら、どのメソッドを動かすかを書く（書き方の 4.）
    //   this.on(探す部品, イベントの種類, (e, el) => 動かすメソッド)  e：イベント、el：押された部品
    this.on('[data-action="inviteButton"]', 'click', () => { location.hash = '#/settings'; }); // 家族を招待する → 設定画面
    this.on('[data-action="homeButton"]', 'click', () => { location.hash = '#/home'; }); // ホームへ進む → ホーム画面
  }
}
