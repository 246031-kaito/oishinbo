/**
 * P03 signUpPage.js — 会員登録（STEP1）
 * 内部設計書 Ver.1.9「P03 signUpPage.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：ホストのアカウントと世帯を作る。身長・体重は任意、活動量・目標は「くわしい設定」に入れて最初は閉じておく。（外部設計書：07 会員登録画面）
 *
 * 外部設計書の画面：07 会員登録画面
 * 使うシート：C08 basePage.js（継承）、C05 authService.js、C04 apiClient.js、C09 validator.js、K03 goals.js
 * 呼ぶ API：F01 createHousehold.js
 * 使われているシート：C01 main.js（ROUTES で URL と結び付ける）
 * 利用するモジュール（実装するときに import する）：authService.js, apiClient.js, validator.js, shared/goals.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class SignUpPage extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "public";

  /**
   * 外部設計書 07 のデータバリデーション（世帯名20・名前20・表示名10・メール・パスワード・生年月日・身長100〜250・体重20〜300）
   * @type {Object}
   * readonly（書きかえない）
   */
  static #SCHEMA;

  /**
   * フォームを作る
   * @returns {string}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「P03 signUpPage.js」
   */
  render() {
    throw new Error('未実装：SignUpPage.render');
  }

  /**
   * 年齢を表示する
   * 処理内容詳細：内部設計書 Ver.1.9「P03 signUpPage.js」
   */
  #onBirthChange() {
    throw new Error('未実装：SignUpPage.onBirthChange');
  }

  /**
   * BMI の確認
   * 処理内容詳細：内部設計書 Ver.1.9「P03 signUpPage.js」
   */
  #onBodyChange() {
    throw new Error('未実装：SignUpPage.onBodyChange');
  }

  /**
   * 登録して次へ
   * @param {SubmitEvent} e
   * @returns {Promise<void>}
   * try - catch：ApiError → 項目の下か画面上部に出す。世帯の作成に失敗したら作ったアカウントは残し、次回ログイン時に続きから登録させる
   * 処理内容詳細：内部設計書 Ver.1.9「P03 signUpPage.js」
   */
  async #onSubmit(e) {
    throw new Error('未実装：SignUpPage.onSubmit');
  }
}
