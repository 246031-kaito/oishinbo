/**
 * P11 cookedSheet.js — 「作った」の記録
 * 内部設計書 Ver.1.9「P11 cookedSheet.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：作った料理について、食事の区分と、食べた人と量を選んで記録する（スマホはシート）。ファミリーは自分の分だけ。（外部設計書：05 「作った」の記録画面）
 *
 * 外部設計書の画面：05 「作った」の記録画面
 * 使うシート：C08 basePage.js（継承）、C04 apiClient.js、C06 appStore.js、K01 dateJst.js、C15 dialog.js
 * 呼ぶ API：F06 recordMeal.js
 * 使われているシート：P10 recipeDetailPage.js
 * 利用するモジュール（実装するときに import する）：apiClient.js, appStore.js, shared/dateJst.js, dialog.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class CookedSheet extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "member";

  /**
   * 子ども量・少なめ・普通・多め
   * @type {Object}
   * 初期値：{ child: 0.5, less: 0.7, normal: 1.0, more: 1.3 }
   * readonly（書きかえない）
   */
  static #RATIO;

  /**
   * { memberId, ate, ratio }
   * @type {Array<Object>}
   */
  #rows = [];

  /**
   * シートを開く
   * @param {Object} recipe
   * 処理内容詳細：内部設計書 Ver.1.9「P11 cookedSheet.js」
   */
  open(recipe) {
    throw new Error('未実装：CookedSheet.open');
  }

  /**
   * 記録する
   * @returns {Promise<void>}
   * try - catch：ApiError → E99
   * 処理内容詳細：内部設計書 Ver.1.9「P11 cookedSheet.js」
   */
  async #onRecord() {
    throw new Error('未実装：CookedSheet.onRecord');
  }
}
