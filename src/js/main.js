/**
 * C01 main.js — 起動処理
 * 内部設計書 Ver.1.9「C01 main.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：アプリの入口。Firebase を初期化し、ログイン状態の変化に合わせて利用者・世帯の情報を読み込み、画面の枠（サイドメニュー・ヘッダー）とルーター（画面の切り替え）を動かす。
 *
 * 使うシート：C03 firebaseClient.js、C05 authService.js、C06 appStore.js、C07 layout.js、C02 router.js
 * 使われているシート：-（入口のファイル）
 * 利用するモジュール（実装するときに import する）：firebaseClient.js, authService.js, appStore.js, layout.js, router.js, pages/*.js（URL のある画面クラス 15個。ROUTES に入れる。機能対応表の URL 一覧）
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

/**
 * 画面の切り替え
 * @type {Router}
 * 初期値：new Router(ROUTES)（実装するときに入れる）
 */
let router = null;

/**
 * #/login → LoginPage など、URLと画面クラス・access の対応表
 * @type {Object}
 * 初期値：（機能対応表の URL 一覧）（実装するときに入れる）
 */
let ROUTES = {};

/**
 * アプリを起動する
 * @returns {Promise<void>}
 * 処理内容詳細：内部設計書 Ver.1.9「C01 main.js」
 */
async function start() {
  throw new Error('未実装：start');
}

/**
 * ログイン状態が変わったときに、利用者と世帯を読み込む
 * @param {User | null} user
 * @returns {Promise<void>}
 * try - catch：Error：読み込みに失敗したら Dialog.toast(E99) を出し、ログイン画面に戻す
 * 処理内容詳細：内部設計書 Ver.1.9「C01 main.js」
 */
async function onAuthChanged(user) {
  throw new Error('未実装：onAuthChanged');
}
