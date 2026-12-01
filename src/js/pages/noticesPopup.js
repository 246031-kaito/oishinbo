/**
 * P19 noticesPopup.js — お知らせの一覧
 * 外部設計書 Ver.1.1「16_お知らせの一覧」（画面ID：NOTICES）（URL なし：ほかの画面の中から開く）
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：ヘッダーのベルを押すと開くポップアップ。未入力の家族、作成した献立、健康の変化の更新、バッジ、給食の自動記録などのお知らせを表示する。（外部設計書：16 お知らせの一覧）
 * 呼ぶ API：なし
 */

import BasePage from '../basePage.js';
import AppStore from '../appStore.js';                                // ログイン中の人・世帯・家族
// Firestore を直接読むときは、npm install firebase のあとで次の行の // を外す（書き方の 10.）
// import { doc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';

export default class NoticesPopup extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "member";

  /** #unsub @type {Function | null} */
  static #unsub = null;

  /**
   * 開く・閉じる
   */
  static toggle() {
    // 1. 開くときは notices を新しい順に30件監視する。0件なら 16.I01。
    // 2. 外側を押すと閉じる。

    // ▼ ここに画面の HTML を書く（書き方の 2.〜5.）。外部設計書の項目を見本として並べてある
    //   データを入れるところは ${ }、人が入力した文字は必ずエスケープする（書き方の 3.）
    const html = `
      <div class="stack">
        <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
        <p class="message message--error" data-message></p>
        <div class="stack">
          <!-- No.1 panelTitle：お知らせ -->
          <h2 class="card__title" data-item="panelTitle">お知らせ</h2>

          <!-- No.2 readAllLink：すべて既読にする -->
          <button type="button" class="btn btn-link" data-action="readAllLink">すべて既読にする</button>

          <!-- No.3 noticeList：お知らせの一覧  アイコン・内容・時刻。未読は背景に色  表示するデータ：notices[] -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="noticeList">
            <div class="list-row">お知らせの一覧</div>
          </div>
        </div>
      </div>
    `;
    // TODO html を Dialog.sheet(html) で出し、ボタンに動きをつなぐ（書き方の 9.）
    console.log(html);
  }

  /**
   * お知らせを押す
   * @param {Object} notice
   * @returns {Promise<void>}
   */
  async #onOpenNotice(notice) {
    // 1. readBy に自分の uid を足す（arrayUnion）。
    // 2. location.hash = notice.link（例：#/meal-log）で移動する。Router は import しない（Router 
    //    → Layout → NoticesPopup → Router と import が循環するのを防ぐため）。

    // TODO ここに書く。画面を移るときは location.hash = '#/meal-log'; のように書く（書き方の 8.）
  }

  /**
   * すべて既読にする
   * @returns {Promise<void>}
   */
  async #onReadAll() {
    // 1. 表示中の30件のうち readBy に自分がないものを、writeBatch でまとめて arrayUnion(uid) する。

    // TODO ここに書く
  }
}
