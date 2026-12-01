/**
 * C05 authService.js — ログイン・会員の処理
 * 内部設計書 Ver.1.9「C05 authService.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：Firebase Authentication を使ったログイン・ログアウト・アカウント作成・確認メール・パスワード再設定をまとめる。画面からは Firebase を直接さわらず、このクラスを使う。
 *
 * 使うシート：C03 firebaseClient.js
 * 使われているシート：C01 main.js、C04 apiClient.js、P01 loginPage.js、P02 passwordResetDialog.js、P03 signUpPage.js、P06 joinFamilyPage.js、P15 settingsPage.js、P17 accountDeleteDialog.js
 * 利用するモジュール（実装するときに import する）：firebaseClient.js, firebase/auth
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

export default class AuthService {
  /**
   * 確認メールを続けて送らないための時刻（60秒あける）
   * @type {number}
   */
  static #lastVerifySent = 0;

  /**
   * ログインする
   * @param {string} email
   * @param {string} password
   * @param {boolean} keep
   * @returns {Promise<User>}
   * @throws ApiError（messageId）
   * try - catch：FirebaseError → messageId に直して投げ直す
   * 処理内容詳細：内部設計書 Ver.1.9「C05 authService.js」
   */
  static async login(email, password, keep) {
    throw new Error('未実装：AuthService.login');
  }

  /**
   * アカウントを作り、確認メールを送る
   * @param {string} email
   * @param {string} password
   * @returns {Promise<User>}
   * @throws ApiError
   * try - catch：FirebaseError
   * 処理内容詳細：内部設計書 Ver.1.9「C05 authService.js」
   */
  static async signUp(email, password) {
    throw new Error('未実装：AuthService.signUp');
  }

  /**
   * ログアウトする
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「C05 authService.js」
   */
  static async logout() {
    throw new Error('未実装：AuthService.logout');
  }

  /**
   * パスワード再設定メールを送る
   * @param {string} email
   * @returns {Promise<void>}
   * try - catch：auth/user-not-found は無視する
   * 処理内容詳細：内部設計書 Ver.1.9「C05 authService.js」
   */
  static async resetPassword(email) {
    throw new Error('未実装：AuthService.resetPassword');
  }

  /**
   * 確認メールを再送する
   * @returns {Promise<void>}
   * @throws ApiError
   * 処理内容詳細：内部設計書 Ver.1.9「C05 authService.js」
   */
  static async resendVerify() {
    throw new Error('未実装：AuthService.resendVerify');
  }

  /**
   * Functions に送る ID トークンを取る
   * @returns {Promise<string>}
   * 処理内容詳細：内部設計書 Ver.1.9「C05 authService.js」
   */
  static async getIdToken() {
    throw new Error('未実装：AuthService.getIdToken');
  }

  /**
   * ログイン状態の変化を監視する
   * @param {Function} callback
   * @returns {Function}
   * 処理内容詳細：内部設計書 Ver.1.9「C05 authService.js」
   */
  static onChange(callback) {
    throw new Error('未実装：AuthService.onChange');
  }
}
