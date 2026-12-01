/**
 * P17 accountDeleteDialog.js — アカウントの削除
 * 外部設計書 Ver.1.1「14b_アカウント削除（ホストの引き継ぎ）」（画面ID：ACCOUNT_DELETE）（URL なし：ほかの画面の中から開く）
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：アカウントを削除する前の確認。ホストは、ホストを引き継いで自分だけ削除するか、世帯ごと削除するかを選ぶ。（外部設計書：14b アカウント削除（ホストの引き継ぎ））
 * 呼ぶ API：F09 deleteAccount.js
 */

import BasePage from '../basePage.js';
import ApiClient from '../apiClient.js';                              // サーバーの API を呼ぶ
import AppStore from '../appStore.js';                                // ログイン中の人・世帯・家族
import AuthService from '../authService.js';                          // ログイン・会員登録

export default class AccountDeleteDialog extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "member";

  /**
   * ダイアログを開く
   */
  static open() {
    // 1. ホストでファミリーがいれば、引き継ぐ人の選択と「世帯ごと削除」を出す。ホスト以外は確認だけ。

    // ▼ ここに画面の HTML を書く（書き方の 2.〜5.）。外部設計書の項目を見本として並べてある
    //   データを入れるところは ${ }、人が入力した文字は必ずエスケープする（書き方の 3.）
    const html = `
      <div class="stack">
        <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
        <p class="message message--error" data-message></p>
        <div class="stack">
          <!-- No.1 dialogTitle：アカウントを削除する前に -->
          <h2 class="card__title" data-item="dialogTitle">アカウントを削除する前に</h2>

          <!-- No.2 handoverOption：ホストを引き継いで、自分だけ削除する -->
          <button type="button" class="btn btn-outline" data-action="handoverOption">ホストを引き継いで、自分だけ削除する</button>

          <!-- No.3 newHostChips：新しいホスト  ファミリーアカウントから選ぶ  ファミリーアカウントがいないときは引き継ぎを選べない -->
          <button type="button" class="btn btn-outline" data-action="newHostChips">新しいホスト</button>

          <!-- No.4 deleteHouseholdOption：世帯ごと削除する  家族全員の記録・レシピ・投稿を削除 -->
          <button type="button" class="btn btn-outline" data-action="deleteHouseholdOption">世帯ごと削除する</button>

          <!-- No.5 warning：削除した記録は元に戻せません -->
          <p class="muted" data-item="warning">削除した記録は元に戻せません</p>

          <!-- No.6 cancelButton：キャンセル -->
          <button type="button" class="btn btn-outline" data-action="cancelButton">キャンセル</button>

          <!-- No.7 deleteButton：引き継いで削除する  選んだ方法に合わせて文言を変える -->
          <button type="button" class="btn btn-outline" data-action="deleteButton">引き継いで削除する</button>
        </div>
      </div>
    `;
    // TODO html を Dialog.sheet(html) で出し、ボタンに動きをつなぐ（書き方の 9.）
    console.log(html);
  }

  /**
   * 削除する
   * @returns {Promise<void>}
   */
  async #onDelete() {
    // 1. 引き継ぎを選んで新しいホストがいなければ 14b.E01。
    // 2. ApiClient.call("deleteAccount", { mode: "transfer" | "household" | 
    //    "self", newHostId })。
    // 3. AuthService.logout() → #/login。

    // ▼ サーバーの API「deleteAccount」を呼ぶ（送る項目は内部設計書「API入出力項目」の deleteAccount）
    try {
      const result = await ApiClient.call('deleteAccount', {
        mode: 'transfer',  // ほかに "household" ・ "self"
        // newHostId,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }
}
