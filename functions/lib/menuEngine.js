/**
 * L05 menuEngine.js — 献立の候補選び・チェック・簡易献立
 * 内部設計書 Ver.1.12「L05 menuEngine.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：献立作成（createMenu）で使う部品。AIに渡す候補のレシピを約40件にしぼり、AIの答えが条件を守っているか確かめ、AIが使えないときの簡易献立（3案）を作る。
 *
 * 使うシート：L01 admin.js、K02 nutrition.js、K01 dateJst.js
 * 使われているシート：F04 createMenu.js
 * 利用するモジュール（実装するときに import する）：admin.js, ../shared/nutrition.js, ../shared/dateJst.js
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）
 */

export default class MenuEngine {
  /**
   * @type {Object}
   */
  #household;

  /**
   * 今日家で食べる家族
   * @type {Array<Object>}
   */
  #eaters;

  /**
   * 直近7日の不足量
   * @type {Object}
   */
  #lacking;

  /**
   * @type {number}
   * readonly（書きかえない）
   */
  static #CANDIDATES = 40;

  /**
   * @param {Object} household
   * @param {Array<Object>} eaters
   * @param {string} dateKey
   */
  constructor(household, eaters, dateKey) {
  }

  /**
   * 候補を選ぶ
   * @returns {Promise<Array<Object>>}
   * 処理内容詳細：内部設計書 Ver.1.12「L05 menuEngine.js」
   */
  async pickCandidates() {
    throw new Error('未実装：MenuEngine.pickCandidates');
  }

  /**
   * AIに送る文を作る
   * @param {Array<Object>} candidates
   * @param {"dinner" | "lunch" | "breakfast"} type
   * @returns {string}
   * 処理内容詳細：内部設計書 Ver.1.12「L05 menuEngine.js」
   */
  buildPrompt(candidates, type) {
    throw new Error('未実装：MenuEngine.buildPrompt');
  }

  /**
   * AIの答えを確かめる
   * @param {Object} output
   * @param {Array<Object>} candidates
   * @returns {boolean}
   * 処理内容詳細：内部設計書 Ver.1.12「L05 menuEngine.js」
   */
  validate(output, candidates) {
    throw new Error('未実装：MenuEngine.validate');
  }

  /**
   * 簡易献立（AIを使わない）
   * @param {Array<Object>} candidates
   * @returns {Object}
   * 処理内容詳細：内部設計書 Ver.1.12「L05 menuEngine.js」
   */
  simpleMenu(candidates) {
    throw new Error('未実装：MenuEngine.simpleMenu');
  }

  /**
   * 取り分けの目安
   * @param {Object} plan
   * @returns {Object}
   * 処理内容詳細：内部設計書 Ver.1.12「L05 menuEngine.js」
   */
  portions(plan) {
    throw new Error('未実装：MenuEngine.portions');
  }
}
