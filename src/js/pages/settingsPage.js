/**
 * P15 settingsPage.js — 設定
 * 外部設計書 Ver.1.1「13_設定画面設計書」（画面ID：SETTINGS）・URL：#/settings
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：家族管理（追加・招待リンク）、家族と食事の設定、アカウントと通知、ログアウト、アカウント削除を行う。家族管理と健康の変化の設定はホストのみ。（外部設計書：13 設定画面）
 * 呼ぶ API：F03 invite.js
 */

import BasePage from '../basePage.js';
import ApiClient from '../apiClient.js';                              // サーバーの API を呼ぶ
import AppStore from '../appStore.js';                                // ログイン中の人・世帯・家族
import AuthService from '../authService.js';                          // ログイン・会員登録
import Dialog from '../components/dialog.js';                         // 確認・トースト・シート
import AccountDeleteDialog from './accountDeleteDialog.js';           // アカウント削除
// Firestore を直接読むときは、npm install firebase のあとで次の行の // を外す（書き方の 10.）
// import { doc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';

export default class SettingsPage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "member";

  /** 作った招待リンク @type {Object | null} */
  #invite = null;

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
          <!-- No.1 addMemberButton：家族を追加  ホストのみ -->
          <button type="button" class="btn btn-outline" data-action="addMemberButton">家族を追加</button>

          <!-- No.2 sendInviteLinkButton：招待リンクを送る  ホストのみ -->
          <button type="button" class="btn btn-primary" data-action="sendInviteLinkButton" data-member-id="">招待リンクを送る</button>

          <!-- No.3 memberCards：家族管理  名前・種類（ホスト・ファミリー・管理メンバー）・年齢（生年月日から計算）・目標・アレルギー・給食  表示するデータ：members[] -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="memberCards">
            <div class="list-row">家族管理</div>
          </div>

          <!-- No.4 memberCardLink：家族のカード（›）  家族メンバー編集画面へ -->
          <button type="button" class="btn btn-link" data-action="memberCardLink">家族のカード（›）</button>

          <!-- No.5 inviteLinkBox：ゆい用の招待リンク（例：oishinbo.app/j/7QK）  有効期限（24時間）を表示  表示するデータ：invite.code -->
          <p class="muted" data-item="inviteLinkBox">ゆい用の招待リンク（例：oishinbo.app/j/7QK）</p>

          <!-- No.6 lineButton：LINEで送る  LINEのアプリを開いてリンクを送る -->
          <button type="button" class="btn btn-outline" data-action="lineButton">LINEで送る</button>

          <!-- No.7 copyButton：⧉ コピー  リンクをコピーする -->
          <button type="button" class="btn btn-outline" data-action="copyButton">⧉ コピー</button>

          <!-- No.8 vacationItem：長期休みの期間  夏休み・冬休みの開始日と終了日 -->
          <button type="button" class="btn btn-outline" data-action="vacationItem">長期休みの期間</button>

          <!-- No.9 schoolLunchItem：給食の自動記録 -->
          <button type="button" class="btn btn-outline" data-action="schoolLunchItem">給食の自動記録</button>

          <!-- No.10 allergyItem：アレルギー食材  家族ごとの設定の一覧。編集は家族メンバー編集画面 -->
          <button type="button" class="btn btn-outline" data-action="allergyItem">アレルギー食材</button>

          <!-- No.11 profileItem：登録情報の変更  自分の家族メンバー編集画面へ -->
          <button type="button" class="btn btn-outline" data-action="profileItem">登録情報の変更</button>

          <!-- No.12 noticeToggle：お知らせを表示する  初期値：オン -->
          <label class="checkbox">
            <input type="checkbox" id="noticeToggle" name="noticeToggle" class="toggle">
            お知らせを表示する
          </label>

          <!-- No.13 progressChartToggle：健康の変化を表示する  ホストのみ。家族全員の画面に表示  初期値：オン -->
          <label class="checkbox">
            <input type="checkbox" id="progressChartToggle" name="progressChartToggle" class="toggle">
            健康の変化を表示する
          </label>

          <!-- No.14 includeManagedToggle：管理メンバーも健康の変化に表示する  ホストのみ  初期値：オフ -->
          <label class="checkbox">
            <input type="checkbox" id="includeManagedToggle" name="includeManagedToggle" class="toggle">
            管理メンバーも健康の変化に表示する
          </label>

          <!-- No.15 adminMenuItem：管理メニュー  管理者のみ表示 -->
          <button type="button" class="btn btn-outline" data-action="adminMenuItem">管理メニュー</button>

          <!-- No.16 logoutLink：ログアウト -->
          <button type="button" class="btn btn-link" data-action="logoutLink">ログアウト</button>

          <!-- No.17 deleteAccountButton：アカウントを削除  アカウント削除のダイアログを開く -->
          <button type="button" class="btn btn-outline" data-action="deleteAccountButton">アカウントを削除</button>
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
    this.on('[data-action="addMemberButton"]', 'click', () => { location.hash = '#/member'; }); // 家族を追加 → 家族メンバー編集画面
    this.on('[data-action="sendInviteLinkButton"]', 'click', (e, el) => this.#onSendInvite(el.dataset.memberId)); // 招待リンクを送る
    // this.on('[data-action="memberCardLink"]', 'click', (e, el) => { /* TODO 「家族のカード（›）」を押したときの動き */ });
    this.on('[data-action="lineButton"]', 'click', (e, el) => this.#onLine()); // LINEで送る
    this.on('[data-action="copyButton"]', 'click', (e, el) => this.#onCopy()); // ⧉ コピー
    this.on('[data-action="vacationItem"]', 'click', (e, el) => this.#onVacation()); // 長期休みの期間
    // this.on('[data-action="schoolLunchItem"]', 'click', (e, el) => { /* TODO 「給食の自動記録」を押したときの動き */ });
    // this.on('[data-action="allergyItem"]', 'click', (e, el) => { /* TODO 「アレルギー食材」を押したときの動き */ });
    this.on('[data-action="profileItem"]', 'click', () => { location.hash = '#/member'; }); // 登録情報の変更 → 家族メンバー編集画面
    this.on('[data-action="adminMenuItem"]', 'click', () => { location.hash = '#/admin'; }); // 管理メニュー → 管理メニュー
    this.on('[data-action="logoutLink"]', 'click', (e, el) => this.#onLogout()); // ログアウト
    this.on('[data-action="deleteAccountButton"]', 'click', (e, el) => this.#onDeleteAccount()); // アカウントを削除
  }

  /**
   * 招待リンクを送る
   * @param {string} memberId
   * @returns {Promise<void>}
   */
  async #onSendInvite(memberId) {
    // 1. ApiClient.call("invite", { action: "issue", memberId })。
    // 2. https://(サイト)/#/join?c=コード を表示し、13.I01（有効期限）を出す。

    // ▼ サーバーの API「invite」を呼ぶ（送る項目は内部設計書「API入出力項目」の invite）
    try {
      const result = await ApiClient.call('invite', {
        action: 'issue',
        // memberId,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }

  /**
   * コピー・LINEで送る
   * @returns {Promise<void>}
   */
  async #onCopy() {
    // 1. navigator.clipboard.writeText(リンク) → 13.I02。
    // 2. LINE は https://line.me/R/msg/text/?（案内文＋リンクを encodeURIComponent）を開く。
    //    使えなければコピーと同じ。

    // TODO ここに書く
  }

  /**
   * コピー・LINEで送る
   * @returns {Promise<void>}
   */
  async #onLine() {
    // 1. navigator.clipboard.writeText(リンク) → 13.I02。
    // 2. LINE は https://line.me/R/msg/text/?（案内文＋リンクを encodeURIComponent）を開く。
    //    使えなければコピーと同じ。

    // TODO ここに書く
  }

  /**
   * 切り替えを保存する
   * @param {string} key
   * @param {boolean} value
   * @returns {Promise<void>}
   */
  async #onToggle(key, value) {
    // 1. お知らせを表示する → users/{uid}.settings.showNotice。
    // 2. 健康の変化を表示する・管理メンバーも表示 → households/{id}.settings（ホストのみ。セキュリティルールでも確認）
    //    。

    // TODO ここに書く
  }

  /**
   * 長期休みの期間
   * @returns {Promise<void>}
   */
  async #onVacation() {
    // 1. 終了日が開始日より前なら 13.E01。
    // 2. 対象の家族の vacations に保存する（saveMember）。

    // TODO ここに書く
  }

  /**
   * ログアウト・アカウント削除
   * @returns {Promise<void>}
   */
  async #onLogout() {
    // 1. confirm(13.W01) → AuthService.logout()。
    // 2. AccountDeleteDialog.open()。

    // TODO ここに書く
  }

  /**
   * ログアウト・アカウント削除
   * @returns {Promise<void>}
   */
  async #onDeleteAccount() {
    // 1. confirm(13.W01) → AuthService.logout()。
    // 2. AccountDeleteDialog.open()。

    // TODO ここに書く
  }
}
