/**
 * P06 joinFamilyPage.js — 世帯への参加
 * 内部設計書 Ver.1.9「P06 joinFamilyPage.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：ホストから送られた招待リンク（#/join?c=コード）を開き、ファミリーアカウントとして世帯に参加する。（外部設計書：08 世帯参加画面）
 *
 * 外部設計書の画面：08 世帯参加画面
 * 使うシート：C08 basePage.js（継承）、C04 apiClient.js、C05 authService.js、C09 validator.js
 * 呼ぶ API：F03 invite.js
 * 使われているシート：C01 main.js（ROUTES で URL と結び付ける）
 * 利用するモジュール（実装するときに import する）：apiClient.js, authService.js, validator.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class JoinFamilyPage extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "public";

  /**
   * URL のコード
   * @type {string}
   */
  #code;

  /**
   * { householdName, displayName }
   * @type {Object}
   */
  #invite;

  /**
   * リンクのコードを確認する
   * @returns {Promise<void>}
   * try - catch：ApiError（08 E02・E03・E04）→ 画面にエラーを出し、参加ボタンを押せなくする
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「P06 joinFamilyPage.js」
   */
  async load() {
    throw new Error('未実装：JoinFamilyPage.load');
  }

  /**
   * 参加する
   * @returns {Promise<void>}
   * try - catch：ApiError（08 E06・E07 など）
   * 処理内容詳細：内部設計書 Ver.1.9「P06 joinFamilyPage.js」
   */
  async #onSubmit() {
    throw new Error('未実装：JoinFamilyPage.onSubmit');
  }
}
