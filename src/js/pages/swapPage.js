/**
 * P08 swapPage.js — 料理の入れ替え
 * 外部設計書 Ver.1.1「05_料理の入れ替え画面設計書」（画面ID：SWAP）・URL：#/swap
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：選んだ料理と同じ区分で、家族の不足栄養を補いやすい料理を順に表示し、1品だけ入れ替える。AIは使わず、検索用データから画面側で選ぶ。（外部設計書：05 料理の入れ替え画面）
 * 呼ぶ API：F05 menuAction.js
 */

import BasePage from '../basePage.js';
import ApiClient from '../apiClient.js';                              // サーバーの API を呼ぶ
import AppStore from '../appStore.js';                                // ログイン中の人・世帯・家族
import PublicData from '../publicData.js';                            // 公開データ（食品など）
import * as nutrition from '../../shared/nutrition.js';               // 計算・道具
// Firestore を直接読むときは、npm install firebase のあとで次の行の // を外す（書き方の 10.）
// import { doc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';

export default class SwapPage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "host";

  /** 補完度の順 @type {Array<Object>} */
  #candidates = [];

  /** 表示している件数 @type {number} */
  #shown = 10;

  /**
   * 画面の HTML を返す
   * @returns {string}
   */
  render() {
    // ▼ ここに画面の HTML を書く（書き方の 2.〜5.）。外部設計書の項目を見本として並べてある
    //   データを入れるところは ${ }、人が入力した文字は必ずエスケープする（書き方の 3.）
    return `
      <div class="page">
        <header class="page-header">
          <div>
            <!-- No.2 pageTitle：主菜を入れ替える  「家族の栄養を補いやすい順です」  表示するデータ：targetCategory -->
            <h1 class="page-title">主菜を入れ替える</h1>
            <p class="page-lead"><!-- 題名の下の説明・日付をここに書く --></p>
          </div>
        </header>
        <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
        <p class="message message--error" data-message></p>
        <section class="card stack">
          <!-- No.1 backButton：‹（戻る）  ホームに戻る -->
          <button type="button" class="btn btn-outline" data-action="backButton">‹（戻る）</button>

          <!-- No.3 focusBanner：今日は「鉄分」と「カルシウム」を意識  不足している栄養素  表示するデータ：lacking -->
          <p class="muted" data-item="focusBanner">今日は「鉄分」と「カルシウム」を意識</p>

          <!-- No.4 currentDish：鮭ときのこの包み蒸し  今の料理と補える量  表示するデータ：targetDish -->
          <p class="muted" data-item="currentDish">鮭ときのこの包み蒸し</p>

          <!-- No.5 candidateList：候補の料理  順位・写真・料理名・調理時間。最大10件  表示するデータ：candidates[] -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="candidateList">
            <div class="list-row">候補の料理</div>
          </div>

          <!-- No.6 chooseButton：これにする  候補ごと -->
          <button type="button" class="btn btn-outline" data-action="chooseButton" data-recipe-id="">これにする</button>

          <!-- No.7 moreLink：もっと見る  候補を10件ずつ追加で表示する -->
          <button type="button" class="btn btn-link" data-action="moreLink">もっと見る</button>
        </section>
      </div>
    `;
  }

  /**
   * ボタンなどと、押したときの動きをつなぐ
   */
  bind() {
    // ▼ 「data-action="〇〇"」の部品を押したら、どのメソッドを動かすかを書く（書き方の 4.）
    //   this.on(探す部品, イベントの種類, (e, el) => 動かすメソッド)  e：イベント、el：押された部品
    this.on('[data-action="backButton"]', 'click', () => { location.hash = '#/home'; }); // ‹（戻る） → ホーム画面
    this.on('[data-action="chooseButton"]', 'click', (e, el) => this.#onChoose(el.dataset.recipeId)); // これにする
    this.on('[data-action="moreLink"]', 'click', (e, el) => this.#onMore()); // もっと見る
  }

  /**
   * 候補を作る
   * @returns {Promise<void>}
   */
  async load() {
    // 1. searchIndex（全体）と households/{id}/searchIndex（世帯内）を読む。
    // 2. 同じ区分（params.cat）で、家族のアレルゲン・苦手な食材を含むものを除く。
    // 3. 直近の scores から不足している栄養素を求め、nutrition.coverage で補完度を計算して高い順に並べる。

    // TODO ここで画面に出すデータを読む（終わると render() が呼ばれる）
  }

  /**
   * もっと見る
   */
  #onMore() {
    // 1. #shown を10増やして表示し直す。

    // TODO ここに書く
  }

  /**
   * これにする
   * @param {string} recipeId
   * @returns {Promise<void>}
   */
  async #onChoose(recipeId) {
    // 1. ApiClient.call("menuAction", { action: "swap", date, planIndex, category, 
    //    recipeId })。
    // 2. #/home へ戻る。

    // ▼ サーバーの API「menuAction」を呼ぶ（送る項目は内部設計書「API入出力項目」の menuAction）
    try {
      const result = await ApiClient.call('menuAction', {
        action: 'swap',
        // date,  ← 送る値を入れる
        // planIndex,  ← 送る値を入れる
        // category,  ← 送る値を入れる
        // recipeId,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }
}
