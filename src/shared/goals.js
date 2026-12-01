/**
 * K03 goals.js — 目標値の計算
 * 内部設計書 Ver.1.9「K03 goals.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：家族ごとの1日の目標（エネルギー・たんぱく質・脂質・炭水化物・食物繊維・カルシウム・鉄・食塩）を、年齢・性別・身長・体重・活動量・目標から計算する。18歳未満は成長に必要な量（食事摂取基準の推定エネルギー必要量）に固定する。
 *
 * 使われているシート：C06 appStore.js、P03 signUpPage.js、P04 memberEditPage.js、F01 createHousehold.js、F02 saveMember.js
 * 利用するモジュール（実装するときに import する）：/data/dri.json（日本人の食事摂取基準の表）
 * 実行環境：ブラウザと Netlify Functions の両方（同じファイルを読み込む）
 */

/**
 * 身体活動レベル
 * @type {Object}
 * 初期値：{ low: 1.5, normal: 1.75, high: 2.0 }（実装するときに入れる）
 */
let ACTIVITY = {};

/**
 * kcal/日。目標の強さ「ゆるめ」は半分
 * @type {Object}
 * 初期値：{ keep: 0, lose: -250, gain: 250 }（実装するときに入れる）
 */
let GOAL = {};

/**
 * 年齢
 * @param {string} birthDate
 * @param {string} todayKey
 * @returns {number}
 * 処理内容詳細：内部設計書 Ver.1.9「K03 goals.js」
 */
function calcAge(birthDate, todayKey) {
  throw new Error('未実装：calcAge');
}

/**
 * 身長・体重が空欄のとき
 * @param {number} age
 * @param {string} sex
 * @returns {{ height, weight }}
 * 処理内容詳細：内部設計書 Ver.1.9「K03 goals.js」
 */
function defaultBody(age, sex) {
  throw new Error('未実装：defaultBody');
}

/**
 * BMI
 * @param {number} height
 * @param {number} weight
 * @returns {number}
 * 処理内容詳細：内部設計書 Ver.1.9「K03 goals.js」
 */
function bmi(height, weight) {
  throw new Error('未実装：bmi');
}

/**
 * 1日の目標
 * @param {Object} member
 * @param {string} todayKey
 * @returns {Object}
 * 処理内容詳細：内部設計書 Ver.1.9「K03 goals.js」
 */
function calcTargets(member, todayKey) {
  throw new Error('未実装：calcTargets');
}

export { calcAge, calcTargets, defaultBody, bmi };
