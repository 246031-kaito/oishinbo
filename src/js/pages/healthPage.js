/**
 * P14 healthPage.js — わが家の健康の変化・バッジ
 * 外部設計書 Ver.1.1「12_わが家の健康の変化・バッジ画面設計書」（画面ID：REWARDS）・URL：#/health
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：アプリを使い始めてからの食事の変化、研究データにあてはめた病気のリスクの目安、家族がとった栄養の合計、家族ごとの変化、集めたバッジを表示する。計算は月1回の集計（monthlyHealth）で済ませ、画面は読むだけにする。（外部設計書：12 わが家の健康の変化・バッジ画面）
 * 呼ぶ API：なし
 */

import BasePage from '../basePage.js';
import AppStore from '../appStore.js';                                // ログイン中の人・世帯・家族
import Dialog from '../components/dialog.js';                         // 確認・トースト・シート
import * as healthRisk from '../../shared/healthRisk.js';             // 計算・道具
// Firestore を直接読むときは、npm install firebase のあとで次の行の // を外す（書き方の 10.）
// import { doc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';

export default class HealthPage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "member";

  /** households/{id}/healthSummaries/latest @type {Object} */
  #summary;

  /** #achievements @type {Object} */
  #achievements;

  /**
   * 集計を読む
   * @returns {Promise<void>}
   */
  async load() {
    // 1. healthSummaries/latest と achievements を読む。
    // 2. 使い始めて1か月たっていなければ 12.I01 を出し、バッジだけ表示する。
    // 3. household.settings.showProgress が false なら変化の部分を隠す（12 設定）。

    // TODO ここで画面に出すデータを読む（終わると render() が呼ばれる）
  }

  /**
   * ボタンなどと、押したときの動きをつなぐ
   */
  bind() {
    // ▼ 「data-action="〇〇"」の部品を押したら、どのメソッドを動かすかを書く（書き方の 4.）
    //   this.on(探す部品, イベントの種類, (e, el) => 動かすメソッド)  e：イベント、el：押された部品
    this.on('[data-action="sourceLink"]', 'click', (e, el) => this.#onSource(el.dataset.sourceId)); // 根拠：Aune 2017 など ›
  }

  /**
   * 表示を作る
   * @returns {string}
   */
  render() {
    // 1. 食事の変化（使い始めた月 → 今月）のカード。
    // 2. 病気のリスクの目安：healthRisk.estimate(summary.changes) の結果を、注意書き（12.I02）と一緒に出す。
    //    大人のみ。
    // 3. 合計（キャベツ◯玉分など）、家族ごとの表、バッジ（取得はカラー、未取得はグレー）。

    // ▼ ここに画面の HTML を書く（書き方の 2.〜5.）。外部設計書の項目を見本として並べてある
    //   データを入れるところは ${ }、人が入力した文字は必ずエスケープする（書き方の 3.）
    return `
      <div class="page">
        <header class="page-header">
          <div>
            <!-- No.1 pageTitle：わが家の健康の変化・バッジ  「アプリを使い始めてからの食事の変化と、研究データからみた健康への目安です」 -->
            <h1 class="page-title">わが家の健康の変化・バッジ</h1>
            <p class="page-lead"><!-- 題名の下の説明・日付をここに書く --></p>
          </div>
        </header>
        <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
        <p class="message message--error" data-message></p>
        <section class="card stack">
          <!-- No.2 periodTag：使い始めて4か月（7月〜10月）  使い始めた月から今月まで  表示するデータ：household.createdAt -->
          <p class="muted" data-item="periodTag">使い始めて4か月（7月〜10月）</p>

          <!-- No.3 changeCards：食事の変化（家族の大人・1人1日あたりの平均）  家族の大人の1人1日あたりの平均。使い始めた月と今月の値、差  表示するデータ：scores -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="changeCards">
            <div class="list-row">食事の変化（家族の大人・1人1日あたりの平均）</div>
          </div>

          <!-- No.4 riskList：病気のリスクの目安  脳卒中・心臓病・2型糖尿病・大腸がん・高血圧。大人のみ。バーと推定値  表示するデータ：scores -->
          <p class="muted" data-item="riskList">病気のリスクの目安</p>

          <!-- No.5 sourceLink：根拠：Aune 2017 など ›  押すと研究の名前と内容を表示 -->
          <button type="button" class="btn btn-link" data-action="sourceLink" data-source-id="">根拠：Aune 2017 など ›</button>

          <!-- No.6 riskNote：ⓘ 研究にもとづく目安で、病気のなりやすさを診断するものではありません -->
          <p class="muted" data-item="riskNote">ⓘ 研究にもとづく目安で、病気のなりやすさを診断するものではありません</p>

          <!-- No.7 familyTable：家族ごとの変化（7月 → 10月）  野菜・食塩・食物繊維の1日の平均。子どもは成長に合わせた目標で比べる  表示するデータ：scores -->
          <table class="table" data-item="familyTable">
            <tr><th>家族ごとの変化（7月 → 10月）</th></tr>
          </table>

          <!-- No.8 badgeList：集めたバッジ 6 / 12  取得済みはカラー、未取得はグレーで「あと少し」  表示するデータ：achievements.badges -->
          <p class="muted" data-item="badgeList">集めたバッジ 6 / 12</p>
        </section>
      </div>
    `;
  }

  /**
   * 根拠を見る
   * @param {string} sourceId
   */
  #onSource(sourceId) {
    // 1. healthRisk.SOURCES の研究名・内容・推定のしかたを Dialog.sheet で出す。

    // TODO ここに書く
  }
}
