/**
 * P08 swapPage.js — 料理の入れ替え
 * 内部設計書 Ver.1.9「P08 swapPage.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：選んだ料理と同じ区分で、家族の不足栄養を補いやすい料理を順に表示し、1品だけ入れ替える。AIは使わず、検索用データから画面側で選ぶ。（外部設計書：02 料理の入れ替え画面）
 *
 * 外部設計書の画面：02 料理の入れ替え画面
 * 使うシート：C08 basePage.js（継承）、C04 apiClient.js、C06 appStore.js、C11 publicData.js、K02 nutrition.js、C03 firebaseClient.js
 * 呼ぶ API：F05 menuAction.js
 * 使われているシート：C01 main.js（ROUTES で URL と結び付ける）
 * 利用するモジュール（実装するときに import する）：apiClient.js, appStore.js, publicData.js, shared/nutrition.js, firebaseClient.js（db）, firebase/firestore
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class SwapPage extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "host";

  /**
   * 補完度の順
   * @type {Array<Object>}
   */
  #candidates = [];

  /**
   * 表示している件数
   * @type {number}
   */
  #shown = 10;

  /**
   * 候補を作る
   * @returns {Promise<void>}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「P08 swapPage.js」
   */
  async load() {
    throw new Error('未実装：SwapPage.load');
  }

  /**
   * もっと見る
   * 処理内容詳細：内部設計書 Ver.1.9「P08 swapPage.js」
   */
  #onMore() {
    throw new Error('未実装：SwapPage.onMore');
  }

  /**
   * これにする
   * @param {string} recipeId
   * @returns {Promise<void>}
   * try - catch：ApiError（02 E01）
   * 処理内容詳細：内部設計書 Ver.1.9「P08 swapPage.js」
   */
  async #onChoose(recipeId) {
    throw new Error('未実装：SwapPage.onChoose');
  }
}
