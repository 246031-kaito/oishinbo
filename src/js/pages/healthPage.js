/**
 * P14 healthPage.js — わが家の健康の変化・バッジ
 * 内部設計書 Ver.1.9「P14 healthPage.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：アプリを使い始めてからの食事の変化、研究データにあてはめた病気のリスクの目安、家族がとった栄養の合計、家族ごとの変化、集めたバッジを表示する。計算は月1回の集計（monthlyHealth）で済ませ、画面は読むだけにする。（外部設計書：11 わが家の健康の変化・バッジ画面）
 *
 * 外部設計書の画面：11 わが家の健康の変化・バッジ画面
 * 使うシート：C08 basePage.js（継承）、C06 appStore.js、K04 healthRisk.js、C15 dialog.js、C03 firebaseClient.js
 * 使われているシート：C01 main.js（ROUTES で URL と結び付ける）
 * 利用するモジュール（実装するときに import する）：appStore.js, shared/healthRisk.js, dialog.js, firebaseClient.js（db）, firebase/firestore
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

import BasePage from '../basePage.js';

export default class HealthPage extends BasePage {
  /**
   * Router のガードで使う
   * @type {string}
   */
  static access = "member";

  /**
   * households/{id}/healthSummaries/latest
   * @type {Object}
   */
  #summary;

  /**
   * @type {Object}
   */
  #achievements;

  /**
   * 集計を読む
   * @returns {Promise<void>}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「P14 healthPage.js」
   */
  async load() {
    throw new Error('未実装：HealthPage.load');
  }

  /**
   * 表示を作る
   * @returns {string}
   * @protected
   * 処理内容詳細：内部設計書 Ver.1.9「P14 healthPage.js」
   */
  render() {
    throw new Error('未実装：HealthPage.render');
  }

  /**
   * 根拠を見る
   * @param {string} sourceId
   * 処理内容詳細：内部設計書 Ver.1.9「P14 healthPage.js」
   */
  #onSource(sourceId) {
    throw new Error('未実装：HealthPage.onSource');
  }
}
