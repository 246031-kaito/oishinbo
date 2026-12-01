/**
 * P13 nutritionPage.js — 栄養管理
 * 内部設計書 Ver.1.9「P13 nutritionPage.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：家族全体または家族ごとに、栄養を「日ごと・月ごと」で切り替えて表示する。日ごとはレーダーチャートと今日の摂取栄養素、月ごとは6か月の栄養スコアの推移。📅のカレンダーで日（月）を選べる。（外部設計書：10 栄養管理画面）
 *
 * 外部設計書の画面：10 栄養管理画面
 * 使うシート：C08 basePage.js（継承）、C06 appStore.js、C12 chartView.js、C13 calendarPopup.js、K02 nutrition.js、K01 dateJst.js、C03 firebaseClient.js
 * 使われているシート：C01 main.js（ROUTES で URL と結び付ける）
 * 利用するモジュール（実装するときに import する）：appStore.js, chartView.js, calendarPopup.js, shared/nutrition.js, shared/dateJst.js, firebaseClient.js（db）, firebase/firestore
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class NutritionPage extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "member";

  /**
   * @type {"day" | "month"}
   */
  #period = "day";

  /**
   * 日ごとは yyyy-MM-dd、月ごとは yyyy-MM
   * @type {string}
   * 初期値：今日
   */
  #date;

  /**
   * 家族全体または1人。ファミリーは自分のみ
   * @type {string}
   */
  #memberId = "all";

  /**
   * 日ごとの栄養
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P13 nutritionPage.js」
   */
  async #loadDay() {
    throw new Error('未実装：NutritionPage.loadDay');
  }

  /**
   * 月ごとの推移
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「P13 nutritionPage.js」
   */
  async #loadMonth() {
    throw new Error('未実装：NutritionPage.loadMonth');
  }

  /**
   * 表示を切り替える
   * 処理内容詳細：内部設計書 Ver.1.9「P13 nutritionPage.js」
   */
  #onPeriod() {
    throw new Error('未実装：NutritionPage.onPeriod');
  }

  /**
   * 表示を切り替える
   * 処理内容詳細：内部設計書 Ver.1.9「P13 nutritionPage.js」
   */
  #onMember() {
    throw new Error('未実装：NutritionPage.onMember');
  }

  /**
   * 表示を切り替える
   * 処理内容詳細：内部設計書 Ver.1.9「P13 nutritionPage.js」
   */
  #onCalendar() {
    throw new Error('未実装：NutritionPage.onCalendar');
  }

  /**
   * 不足を補うレシピを探す
   * 処理内容詳細：内部設計書 Ver.1.9「P13 nutritionPage.js」
   */
  #onFindRecipe() {
    throw new Error('未実装：NutritionPage.onFindRecipe');
  }
}
