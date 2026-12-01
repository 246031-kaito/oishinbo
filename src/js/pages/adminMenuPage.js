/**
 * P16 adminMenuPage.js — 管理メニュー
 * 内部設計書 Ver.1.9「P16 adminMenuPage.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：通報されたレシピ・コメントを確認し、非表示にするか問題なしにする。管理者（カスタムクレーム admin）だけ。（外部設計書：12b 管理メニュー）
 *
 * 外部設計書の画面：12b 管理メニュー
 * 使うシート：C08 basePage.js（継承）、C04 apiClient.js、C15 dialog.js、C03 firebaseClient.js
 * 呼ぶ API：F08 community.js、F12 adminTask.js
 * 使われているシート：C01 main.js（ROUTES で URL と結び付ける）
 * 利用するモジュール（実装するときに import する）：apiClient.js, dialog.js, firebaseClient.js（db）, firebase/firestore
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class AdminMenuPage extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "admin";

  /**
   * @type {"open" | "hidden" | "ok"}
   */
  #tab = "open";

  /**
   * 通報の一覧を読む
   * @returns {Promise<void>}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「P16 adminMenuPage.js」
   */
  async load() {
    throw new Error('未実装：AdminMenuPage.load');
  }

  /**
   * 対応する
   * @param {string} targetId
   * @param {"hide" | "ok"} decision
   * @returns {Promise<void>}
   * try - catch：ApiError
   * 処理内容詳細：内部設計書 Ver.1.9「P16 adminMenuPage.js」
   */
  async #onModerate(targetId, decision) {
    throw new Error('未実装：AdminMenuPage.onModerate');
  }

  /**
   * 月の集計をやり直す（定期処理の失敗のとき）
   * @param {string} month （yyyy-MM）
   * @returns {Promise<void>}
   * try - catch：ApiError
   * 処理内容詳細：内部設計書 Ver.1.9「P16 adminMenuPage.js」
   */
  async #onRerunMonthly(month) {
    throw new Error('未実装：AdminMenuPage.onRerunMonthly');
  }
}
