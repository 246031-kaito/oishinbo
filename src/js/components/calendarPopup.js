/**
 * C13 calendarPopup.js — カレンダー（日付の選択）
 * 内部設計書 Ver.1.9「C13 calendarPopup.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：食事記録（09）・栄養管理（10）の日付の横の📅ボタンで開くカレンダー。日ごとは1か月、月ごとは12か月を表示し、選んだ日（月）を呼び出し元に返す。記録がある日に点、未入力がある日に赤い点を付ける。
 *
 * 使うシート：K01 dateJst.js
 * 使われているシート：P12 mealLogPage.js、P13 nutritionPage.js
 * 利用するモジュール（実装するときに import する）：shared/dateJst.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

export default class CalendarPopup {
  /**
   * @type {"day" | "month"}
   */
  #mode = "day";

  /**
   * 表示中の日付（yyyy-MM-dd）または月（yyyy-MM）
   * @type {string}
   */
  #value;

  /**
   * 使い始めた日／今日（未来は選べない）
   * @type {string}
   */
  #min;

  /**
   * 使い始めた日／今日（未来は選べない）
   * @type {string}
   */
  #max;

  /**
   * 選んだときに呼ぶ
   * @type {Function}
   */
  #onSelect;

  /**
   * 点を付ける日を読む関数（月ごとに呼ぶ）
   * @type {Function}
   */
  #loadMarks;

  /**
   * @param {Object} options { mode, value, min, max, onSelect, loadMarks }
   */
  constructor(options) {
  }

  /**
   * カレンダーを開く
   * @param {HTMLElement} anchor
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「C13 calendarPopup.js」
   */
  async open(anchor) {
    throw new Error('未実装：CalendarPopup.open');
  }

  /**
   * 1か月分を表示する
   * @param {string} yyyyMM
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「C13 calendarPopup.js」
   */
  async #renderMonth(yyyyMM) {
    throw new Error('未実装：CalendarPopup.renderMonth');
  }

  /**
   * 12か月を表示する（月ごと）
   * @param {number} year
   * 処理内容詳細：内部設計書 Ver.1.9「C13 calendarPopup.js」
   */
  #renderYear(year) {
    throw new Error('未実装：CalendarPopup.renderYear');
  }

  /**
   * 日（月）を選ぶ
   * @param {string} value
   * 処理内容詳細：内部設計書 Ver.1.9「C13 calendarPopup.js」
   */
  #select(value) {
    throw new Error('未実装：CalendarPopup.select');
  }

  /**
   * 閉じる
   * 処理内容詳細：内部設計書 Ver.1.9「C13 calendarPopup.js」
   */
  close() {
    throw new Error('未実装：CalendarPopup.close');
  }
}
