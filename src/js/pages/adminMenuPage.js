/**
 * P16 adminMenuPage.js — 管理メニュー
 * 外部設計書 Ver.1.1「14_管理メニュー」（画面ID：ADMIN_MENU）・URL：#/admin
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：通報されたレシピ・コメントを確認し、非表示にするか問題なしにする。管理者（カスタムクレーム admin）だけ。（外部設計書：14 管理メニュー）
 * 呼ぶ API：F08 community.js、F12 adminTask.js
 */

import BasePage from '../basePage.js';
import ApiClient from '../apiClient.js';                              // サーバーの API を呼ぶ
import Dialog from '../components/dialog.js';                         // 確認・トースト・シート
// Firestore を直接読むときは、npm install firebase のあとで次の行の // を外す（書き方の 10.）
// import { doc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';

export default class AdminMenuPage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "admin";

  /** #tab @type {"open" | "hidden" | "ok"} */
  #tab = "open";

  /**
   * 画面の HTML を返す
   * @returns {string}
   */
  render() {
    // ▼ ここに画面の HTML を書く（書き方の 2.〜5.）。外部設計書の項目を見本として並べてある
    //   データを入れるところは ${ }、人が入力した文字は必ずエスケープする（書き方の 3.）
    return `
      <div class="page">
        <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
        <p class="message message--error" data-message></p>
        <section class="card stack">
          <!-- No.1 backButton：‹（戻る）  設定へ -->
          <button type="button" class="btn btn-outline" data-action="backButton">‹（戻る）</button>

          <!-- No.2 statusTabs：未対応・非表示にしたもの・問題なしにしたもの  初期値：未対応 -->
          <div class="tabs" role="tablist">
            <button type="button" class="tab is-active" data-action="statusTabs" data-value="0">未対応</button>
            <button type="button" class="tab" data-action="statusTabs" data-value="1">非表示にしたもの</button>
            <button type="button" class="tab" data-action="statusTabs" data-value="2">問題なしにしたもの</button>
          </div>

          <!-- No.3 reportTable：通報の一覧  種類・投稿した人・内容・通報の理由・通報数  表示するデータ：reports[] -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="reportTable">
            <div class="list-row">通報の一覧</div>
          </div>

          <!-- No.4 hideButton：非表示にする -->
          <button type="button" class="btn btn-outline" data-action="hideButton" data-target-id="" data-decision="">非表示にする</button>

          <!-- No.5 okLink：問題なし -->
          <button type="button" class="btn btn-link" data-action="okLink" data-target-id="" data-decision="">問題なし</button>
        </section>
      </div>
    `;
  }

  /**
   * ボタンなどと、押したときの動きをつなぐ
   */
  bind() {
    // ▼ 「data-action="〇〇"」の部品を押したら、どのメソッドを動かすかを書く（書き方の 4.）
    //   this.on(探す部品, イベントの種類, (e, el) => 動かすメソッド)  e：イベント、el：押された部品
    this.on('[data-action="backButton"]', 'click', () => { location.hash = '#/settings'; }); // ‹（戻る） → 設定画面
    // this.on('[data-action="statusTabs"]', 'click', (e, el) => { /* TODO 「未対応・非表示にしたもの・問題なしにしたもの」を押したときの動き */ });
    this.on('[data-action="hideButton"]', 'click', (e, el) => this.#onModerate(el.dataset.targetId, 'hide')); // 非表示にする
    this.on('[data-action="okLink"]', 'click', (e, el) => this.#onModerate(el.dataset.targetId, 'ok')); // 問題なし
  }

  /**
   * 通報の一覧を読む
   * @returns {Promise<void>}
   */
  async load() {
    // 1. reports を status == #tab で新しい順に読む（同じ対象への通報は件数にまとめる）。

    // TODO ここで画面に出すデータを読む（終わると render() が呼ばれる）
  }

  /**
   * 対応する
   * @param {string} targetId
   * @param {"hide" | "ok"} decision
   * @returns {Promise<void>}
   */
  async #onModerate(targetId, decision) {
    // 1. 非表示にするときは confirm(14.W01)。
    // 2. ApiClient.call("community", { action: "moderate", targetId, decision 
    //    })。
    // 3. 問題なしにすると、対象は表示に戻る（F08 が hidden を false にする）。

    // ▼ サーバーの API「community」を呼ぶ（送る項目は内部設計書「API入出力項目」の community）
    try {
      const result = await ApiClient.call('community', {
        action: 'moderate',
        // targetId,  ← 送る値を入れる
        // decision,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }

  /**
   * 月の集計をやり直す（定期処理の失敗のとき）
   * @param {string} month（yyyy-MM）
   * @returns {Promise<void>}
   */
  async #onRerunMonthly(month) {
    // 1. 画面の下の「定期処理」欄に、ApiClient.call("adminTask", { action: "status" }) で受け取った直近の状態（日次7日分・月次3か月分）
    //    を出す。done でないものは赤で出す。
    // 2. 月を選んで「集計をやり直す」→ confirm → ApiClient.call("adminTask", { action: "rerunMonthly", 
    //    month })。
    // 3. 終わらなかった世帯は次の起動で続きを行う（F11）。

    // ▼ サーバーの API「adminTask」を呼ぶ（送る項目は内部設計書「API入出力項目」の adminTask）
    try {
      const result = await ApiClient.call('adminTask', {
        action: 'status',
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
    // ▼ サーバーの API「adminTask」を呼ぶ（送る項目は内部設計書「API入出力項目」の adminTask）
    try {
      const result = await ApiClient.call('adminTask', {
        action: 'rerunMonthly',
        // month,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }
}
