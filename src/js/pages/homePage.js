/**
 * P07 homePage.js — ホーム（今日の献立）
 * 内部設計書 Ver.1.9「P07 homePage.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：今日の夕食の3つの案（時短・節約・栄養しっかり）と、選んだ案の「今夜はこの献立はいかがですか？」を表示し、料理の入れ替え・作り直し・決定を行う。献立の状態（未作成・作成中・ほかの端末で作成中・簡易献立・上限）ごとに表示を変える。（外部設計書：01 ホーム画面・01b ホーム（状態ごとの表示））
 *
 * 外部設計書の画面：01 ホーム画面・01b ホーム（状態ごとの表示）
 * 使うシート：C08 basePage.js（継承）、C04 apiClient.js、C06 appStore.js、K01 dateJst.js、C15 dialog.js、C03 firebaseClient.js
 * 呼ぶ API：F04 createMenu.js、F05 menuAction.js
 * 使われているシート：C01 main.js（ROUTES で URL と結び付ける）
 * 利用するモジュール（実装するときに import する）：apiClient.js, appStore.js, shared/dateJst.js, dialog.js, firebaseClient.js（db）, firebase/firestore
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class HomePage extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "member";

  /**
   * households/{id}/menus/{今日}
   * @type {Object | null}
   */
  #menu = null;

  /**
   * おすすめに出している案
   * @type {number}
   */
  #planIndex = 0;

  /**
   * 未入力の家族と食事
   * @type {Array<string>}
   */
  #missing = [];

  /**
   * 1日の作り直しの上限
   * @type {number}
   * readonly（書きかえない）
   */
  static #REGEN_LIMIT = 3;

  /**
   * 今日の献立と未入力を監視する
   * @returns {Promise<void>}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「P07 homePage.js」
   */
  async load() {
    throw new Error('未実装：HomePage.load');
  }

  /**
   * 献立の状態を判定する（01b）
   * @returns {number}
   * 処理内容詳細：内部設計書 Ver.1.9「P07 homePage.js」
   */
  #state() {
    throw new Error('未実装：HomePage.state');
  }

  /**
   * 状態に合わせて表示する
   * @returns {string}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「P07 homePage.js」
   */
  render() {
    throw new Error('未実装：HomePage.render');
  }

  /**
   * 献立を作る
   * @param {"dinner" | "lunch" | "breakfast"} type
   * @returns {Promise<void>}
   * try - catch：ApiError（01 E01）→ エラーを出し状態1に戻す
   * 処理内容詳細：内部設計書 Ver.1.9「P07 homePage.js」
   */
  async #onCreate(type) {
    throw new Error('未実装：HomePage.onCreate');
  }

  /**
   * 案のカードを押す
   * @param {number} index
   * 処理内容詳細：内部設計書 Ver.1.9「P07 homePage.js」
   */
  #onPlanCard(index) {
    throw new Error('未実装：HomePage.onPlanCard');
  }

  /**
   * この献立にする
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P07 homePage.js」
   */
  async #onSelectPlan() {
    throw new Error('未実装：HomePage.onSelectPlan');
  }

  /**
   * 別の献立にする
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P07 homePage.js」
   */
  async #onRegenerate() {
    throw new Error('未実装：HomePage.onRegenerate');
  }

  /**
   * 画面の移動
   * @param {Object} dish
   * 処理内容詳細：内部設計書 Ver.1.9「P07 homePage.js」
   */
  #onSwap(dish) {
    throw new Error('未実装：HomePage.onSwap');
  }

  /**
   * 画面の移動
   * @param {Object} dish
   * 処理内容詳細：内部設計書 Ver.1.9「P07 homePage.js」
   */
  #onChooseSelf(dish) {
    throw new Error('未実装：HomePage.onChooseSelf');
  }

  /**
   * 画面の移動
   * @param {Object} dish
   * 処理内容詳細：内部設計書 Ver.1.9「P07 homePage.js」
   */
  #onDish(dish) {
    throw new Error('未実装：HomePage.onDish');
  }
}
