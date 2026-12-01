/**
 * P04 memberEditPage.js — 家族メンバーの追加・編集（会員登録のSTEP2）
 * 内部設計書 Ver.1.9「P04 memberEditPage.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：家族の追加・編集・削除。目標値の計算に使う情報、アレルギー・苦手な食材、給食を登録する。会員登録のステップ2も同じ画面を使う。（外部設計書：14 家族メンバー編集画面）
 *
 * 外部設計書の画面：14 家族メンバー編集画面
 * 使うシート：C08 basePage.js（継承）、C04 apiClient.js、C06 appStore.js、C11 publicData.js、C09 validator.js、K03 goals.js
 * 呼ぶ API：F02 saveMember.js、F03 invite.js
 * 使われているシート：C01 main.js（ROUTES で URL と結び付ける）
 * 利用するモジュール（実装するときに import する）：apiClient.js, appStore.js, publicData.js, validator.js, shared/goals.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class MemberEditPage extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "host";

  /**
   * 編集する家族（追加のときは null）
   * @type {Object | null}
   */
  #member = null;

  /**
   * ?step=2 のとき
   * @type {boolean}
   */
  #isStep2 = false;

  /**
   * 卵・乳・小麦・えび・かに・そば・落花生・くるみ
   * @type {Array<string>}
   * 初期値：特定原材料8品目
   * readonly（書きかえない）
   */
  static #ALLERGENS;

  /**
   * 編集する家族を読む
   * @returns {Promise<void>}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「P04 memberEditPage.js」
   */
  async load() {
    throw new Error('未実装：MemberEditPage.load');
  }

  /**
   * 年齢による表示の切り替え
   * 処理内容詳細：内部設計書 Ver.1.9「P04 memberEditPage.js」
   */
  #onBirthChange() {
    throw new Error('未実装：MemberEditPage.onBirthChange');
  }

  /**
   * 苦手な食材の候補
   * @param {InputEvent} e
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P04 memberEditPage.js」
   */
  async #onDislikeInput(e) {
    throw new Error('未実装：MemberEditPage.onDislikeInput');
  }

  /**
   * 保存する
   * @returns {Promise<void>}
   * try - catch：ApiError → showError
   * 処理内容詳細：内部設計書 Ver.1.9「P04 memberEditPage.js」
   */
  async #onSave() {
    throw new Error('未実装：MemberEditPage.onSave');
  }

  /**
   * 削除する
   * @returns {Promise<void>}
   * try - catch：ApiError
   * 処理内容詳細：内部設計書 Ver.1.9「P04 memberEditPage.js」
   */
  async #onDelete() {
    throw new Error('未実装：MemberEditPage.onDelete');
  }

  /**
   * 招待リンクを送って切り替え
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P04 memberEditPage.js」
   */
  async #onInviteSwitch() {
    throw new Error('未実装：MemberEditPage.onInviteSwitch');
  }
}
