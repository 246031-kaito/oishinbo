/**
 * C07 layout.js — 画面の枠（サイドメニュー・ヘッダー）
 * 内部設計書 Ver.1.9「C07 layout.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：PC はサイドメニュー（幅204px）、スマホは画面下のメニューを表示する。ヘッダーにはお知らせのベル（未読の点）とログイン中の人の名前を出す。
 *
 * 使うシート：C06 appStore.js、P19 noticesPopup.js、C03 firebaseClient.js
 * 使われているシート：C01 main.js、C02 router.js
 * 利用するモジュール（実装するときに import する）：appStore.js, noticesPopup.js, firebaseClient.js（db）, firebase/firestore
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

export default class Layout {
  /**
   * ホーム・レシピ・食事記録・栄養管理・健康の変化・レシピ投稿・設定
   * @type {Array<Object>}
   * 初期値：7件
   * readonly（書きかえない）
   */
  static #NAV;

  /**
   * 未読の監視の解除用
   * @type {Function | null}
   */
  static #unsubNotice = null;

  /**
   * 枠を作る
   * @param {HTMLElement} body
   * 処理内容詳細：内部設計書 Ver.1.9「C07 layout.js」
   */
  mount(body) {
    throw new Error('未実装：Layout.mount');
  }

  /**
   * 選択中のメニューを変える
   * @param {string | null} navKey
   * 処理内容詳細：内部設計書 Ver.1.9「C07 layout.js」
   */
  setActive(navKey) {
    throw new Error('未実装：Layout.setActive');
  }

  /**
   * 未読のお知らせを監視する
   * 処理内容詳細：内部設計書 Ver.1.9「C07 layout.js」
   */
  watchUnread() {
    throw new Error('未実装：Layout.watchUnread');
  }
}
