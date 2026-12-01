/**
 * P15 settingsPage.js — 設定
 * 内部設計書 Ver.1.9「P15 settingsPage.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：家族管理（追加・招待リンク）、家族と食事の設定、アカウントと通知、ログアウト、アカウント削除を行う。家族管理と健康の変化の設定はホストのみ。（外部設計書：12 設定画面）
 *
 * 外部設計書の画面：12 設定画面
 * 使うシート：C08 basePage.js（継承）、C04 apiClient.js、C06 appStore.js、C05 authService.js、P17 accountDeleteDialog.js、C15 dialog.js、C03 firebaseClient.js
 * 呼ぶ API：F03 invite.js
 * 使われているシート：C01 main.js（ROUTES で URL と結び付ける）
 * 利用するモジュール（実装するときに import する）：apiClient.js, appStore.js, authService.js, accountDeleteDialog.js, dialog.js, firebaseClient.js（db）, firebase/firestore
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class SettingsPage extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "member";

  /**
   * 作った招待リンク
   * @type {Object | null}
   */
  #invite = null;

  /**
   * 招待リンクを送る
   * @param {string} memberId
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P15 settingsPage.js」
   */
  async #onSendInvite(memberId) {
    throw new Error('未実装：SettingsPage.onSendInvite');
  }

  /**
   * コピー・LINEで送る
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P15 settingsPage.js」
   */
  async #onCopy() {
    throw new Error('未実装：SettingsPage.onCopy');
  }

  /**
   * コピー・LINEで送る
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P15 settingsPage.js」
   */
  async #onLine() {
    throw new Error('未実装：SettingsPage.onLine');
  }

  /**
   * 切り替えを保存する
   * @param {string} key
   * @param {boolean} value
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P15 settingsPage.js」
   */
  async #onToggle(key, value) {
    throw new Error('未実装：SettingsPage.onToggle');
  }

  /**
   * 長期休みの期間
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P15 settingsPage.js」
   */
  async #onVacation() {
    throw new Error('未実装：SettingsPage.onVacation');
  }

  /**
   * ログアウト・アカウント削除
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P15 settingsPage.js」
   */
  async #onLogout() {
    throw new Error('未実装：SettingsPage.onLogout');
  }

  /**
   * ログアウト・アカウント削除
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P15 settingsPage.js」
   */
  async #onDeleteAccount() {
    throw new Error('未実装：SettingsPage.onDeleteAccount');
  }
}
