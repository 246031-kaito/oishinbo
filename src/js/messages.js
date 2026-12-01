/**
 * C10 messages.js — メッセージの一覧
 * 内部設計書 Ver.1.9「C10 messages.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：外部設計書の「メッセージ」の表（メッセージID・内容）をまとめた定数と、{名前} などの差し込みを行う関数。文言を1か所で管理する。
 *
 * 使われているシート：C04 apiClient.js、C08 basePage.js、C09 validator.js、C15 dialog.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

/**
 * { "06.E02": "メールアドレスまたはパスワードが…", "E99": "通信に失敗しました…" } の形
 * @type {Object}
 */
const MESSAGES = {};

/**
 * メッセージの文を作る
 * @param {string} id
 * @param {Object} [vars] （省略可）
 * @returns {string}
 * 処理内容詳細：内部設計書 Ver.1.9「C10 messages.js」
 */
function text(id, vars) {
  throw new Error('未実装：text');
}

export { MESSAGES, text };
