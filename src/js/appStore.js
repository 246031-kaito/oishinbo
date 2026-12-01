/**
 * C06 appStore.js — ログイン中の情報の保持
 * 内部設計書 Ver.1.9「C06 appStore.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：ログイン中の利用者・世帯・家族の情報をメモリに持ち、Firestore の変化を監視して最新に保つ。各画面はここから「ホストかどうか」「家族の一覧」などを読む。
 *
 * 使うシート：C03 firebaseClient.js、K03 goals.js
 * 使われているシート：C01 main.js、C02 router.js、C07 layout.js、P04 memberEditPage.js、P05 signUpDonePage.js、P07 homePage.js、P08 swapPage.js、P09 recipesPage.js、P10 recipeDetailPage.js、P11 cookedSheet.js、P12 mealLogPage.js、P13 nutritionPage.js、P14 healthPage.js、P15 settingsPage.js、P17 accountDeleteDialog.js、P19 noticesPopup.js
 * 利用するモジュール（実装するときに import する）：firebaseClient.js, firebase/firestore, shared/goals.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

export default class AppStore {
  /**
   * users/{uid} の内容と uid
   * @type {Object | null}
   */
  static user = null;

  /**
   * households/{householdId}
   * @type {Object | null}
   */
  static household = null;

  /**
   * 家族（年齢を計算済み）
   * @type {Array<Object>}
   */
  static members = [];

  /**
   * ログイン中の人の member
   * @type {Object | null}
   */
  static me = null;

  /**
   * onSnapshot の解除用
   * @type {Array<Function>}
   */
  static #unsubs = [];

  /**
   * 変化を知らせる先
   * @type {Set<Function>}
   */
  static #listeners = new Set();

  /**
   * 利用者・世帯・家族を読み込み、監視を始める
   * @param {string} uid
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「C06 appStore.js」
   */
  static async load(uid) {
    throw new Error('未実装：AppStore.load');
  }

  /**
   * ログイン中の人がホストか
   * @returns {boolean}
   * 処理内容詳細：内部設計書 Ver.1.9「C06 appStore.js」
   */
  static isHost() {
    throw new Error('未実装：AppStore.isHost');
  }

  /**
   * 管理者か（カスタムクレーム）
   * @returns {Promise<boolean>}
   * 処理内容詳細：内部設計書 Ver.1.9「C06 appStore.js」
   */
  static async isAdmin() {
    throw new Error('未実装：AppStore.isAdmin');
  }

  /**
   * 変化の通知を受け取る
   * @param {Function} listener
   * @returns {Function}
   * 処理内容詳細：内部設計書 Ver.1.9「C06 appStore.js」
   */
  static subscribe(listener) {
    throw new Error('未実装：AppStore.subscribe');
  }

  /**
   * ログアウト時に消す
   * 処理内容詳細：内部設計書 Ver.1.9「C06 appStore.js」
   */
  static clear() {
    throw new Error('未実装：AppStore.clear');
  }
}
