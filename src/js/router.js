/**
 * C02 router.js — 画面の切り替え（ルーター）
 * 内部設計書 Ver.1.9「C02 router.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：URL のハッシュ（#/home など）を見て、表示する画面クラスを切り替える。ログインが必要な画面・ホストだけの画面・管理者だけの画面の確認（ガード）もここで行う。1つのHTML（index.html）で全画面を切り替える SPA の形にする。
 *
 * 使うシート：C06 appStore.js、C07 layout.js、C15 dialog.js
 * 使われているシート：C01 main.js
 * 利用するモジュール（実装するときに import する）：appStore.js, layout.js, dialog.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

export default class Router {
  /**
   * { "#/home": { page: HomePage, access: "member" }, … }
   * @type {Object}
   */
  #routes;

  /**
   * 表示中の画面
   * @type {BasePage | null}
   */
  #current = null;

  /**
   * 画面を差し込む場所
   * @type {HTMLElement}
   * 初期値：document.querySelector("#app")
   */
  #root;

  /**
   * @param {Object} routes URLと画面クラス・アクセス権の対応表
   */
  constructor(routes) {
  }

  /**
   * hashchange を監視して最初の画面を表示する
   * 処理内容詳細：内部設計書 Ver.1.9「C02 router.js」
   */
  start() {
    throw new Error('未実装：Router.start');
  }

  /**
   * 画面を移動する
   * @param {string} path
   * @param {Object} [params] （省略可）
   * 処理内容詳細：内部設計書 Ver.1.9「C02 router.js」
   */
  navigate(path, params) {
    throw new Error('未実装：Router.navigate');
  }

  /**
   * 今のURLの画面を表示する
   * @returns {Promise<void>}
   * 処理内容詳細：内部設計書 Ver.1.9「C02 router.js」
   */
  async #handle() {
    throw new Error('未実装：Router.handle');
  }

  /**
   * アクセス権を確認する
   * @param {Object} route
   * @returns {string | null}
   * 処理内容詳細：内部設計書 Ver.1.9「C02 router.js」
   */
  #guard(route) {
    throw new Error('未実装：Router.guard');
  }
}
