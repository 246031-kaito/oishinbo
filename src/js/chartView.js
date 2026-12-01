/**
 * C12 chartView.js — グラフの表示
 * 内部設計書 Ver.1.9「C12 chartView.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：Chart.js を使って、栄養管理（10）のレーダーチャート・月ごとの推移、健康の変化（11）のグラフを描く。色や文字の大きさはここでそろえる。
 *
 * 使われているシート：P13 nutritionPage.js
 * 利用するモジュール（実装するときに import する）：chart.js（Chart.js v4）
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

export default class ChartView {
  /**
   * 描き直すときに前のグラフを消すため
   * @type {WeakMap<HTMLCanvasElement, Chart>}
   * 初期値：new WeakMap()
   */
  static #charts;

  /**
   * レーダーチャートを描く
   * @param {HTMLCanvasElement} canvas
   * @param {Array<number>} ratios （8項目の％）
   * @returns {Chart}
   * 処理内容詳細：内部設計書 Ver.1.9「C12 chartView.js」
   */
  radar(canvas, ratios) {
    throw new Error('未実装：ChartView.radar');
  }

  /**
   * 月ごとの推移を描く
   * @param {HTMLCanvasElement} canvas
   * @param {Array<string>} labels
   * @param {Array<number>} values
   * @returns {Chart}
   * 処理内容詳細：内部設計書 Ver.1.9「C12 chartView.js」
   */
  line(canvas, labels, values) {
    throw new Error('未実装：ChartView.line');
  }

  /**
   * 前のグラフを消す
   * @param {HTMLCanvasElement} canvas
   * 処理内容詳細：内部設計書 Ver.1.9「C12 chartView.js」
   */
  #destroy(canvas) {
    throw new Error('未実装：ChartView.destroy');
  }
}
