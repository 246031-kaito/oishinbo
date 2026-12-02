/**
 * K04 healthRisk.js — 病気のリスクの目安
 * 内部設計書 Ver.1.12「K04 healthRisk.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：「わが家の健康の変化」で出す病気のリスクの目安を、研究の数値にあてはめて計算する。診断ではなく目安であることを画面に必ず出す。大人のみが対象。
 *
 * 使われているシート：P14 HealthView.vue、F11 monthlyHealth.js
 * 実行環境：ブラウザと Cloud Functions の両方（同じファイルを読み込む。画面からは import … from "@shared/〇〇.js" で読む）
 */

/**
 * aune2017：野菜・果物200g/日ごとに 心臓病 RR0.92・脳卒中 RR0.84。reynolds2019：食物繊維8g/日ごとに 5〜27%低い。mhlw：食塩の目標量（男性7.5g・女性6.5g未満）
 * @type {Object}
 */
const SOURCES = {};

/**
 * リスクの目安を出す
 * @param {Object} changes （大人の1日平均の変化）
 * @returns {Array<{ disease, value, text, sourceId }>}
 * 処理内容詳細：内部設計書 Ver.1.12「K04 healthRisk.js」
 */
function estimate(changes) {
  throw new Error('未実装：estimate');
}

export { SOURCES, estimate };
