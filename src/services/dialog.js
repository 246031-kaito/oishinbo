/**
 * C15 dialog.js — 確認・お知らせの表示（内部設計書 Ver.1.12「C15」）
 *
 * 処理概要：確認のダイアログ（例：献立を作り直しますか？）と、画面下に出る短いお知らせ（トースト）。
 * 表示は components/AppDialog.vue が行う（App.vue に1つだけ置いてある）。
 * 画面からは usePage() の confirm・toast を使う。
 *
 * ★ リーダーが作った共通部品。メンバーは中身を変えない
 */
import { reactive } from 'vue';
import { text } from './messages.js';

/** AppDialog.vue が表示に使う */
export const dialogState = reactive({
  confirm: null, // { message, okLabel, danger, resolve }
  toast: null, // { message, error }
});

let toastTimer = null;

export default class Dialog {
  /**
   * 確認する
   * @param {string} messageId
   * @param {Object} [vars]
   * @param {{ okLabel?: string, danger?: boolean }} [options]
   * @returns {Promise<boolean>} OK なら true、キャンセル・Esc なら false
   */
  static confirm(messageId, vars = {}, options = {}) {
    return new Promise((resolve) => {
      dialogState.confirm = { message: text(messageId, vars), okLabel: options.okLabel ?? 'OK', danger: !!options.danger, resolve };
    });
  }

  /** AppDialog.vue がボタンを押したときに呼ぶ */
  static answer(ok) {
    dialogState.confirm?.resolve(ok);
    dialogState.confirm = null;
  }

  /**
   * 画面下に3秒表示する
   * @param {string} messageId
   * @param {Object} [vars]
   * @param {{ error?: boolean }} [options]
   */
  static toast(messageId, vars = {}, options = {}) {
    clearTimeout(toastTimer);
    dialogState.toast = { message: text(messageId, vars), error: !!options.error };
    toastTimer = setTimeout(() => { dialogState.toast = null; }, 3000);
  }
}
