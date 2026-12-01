/**
 * P13 nutritionPage.js — 栄養管理
 * 外部設計書 Ver.1.1「10_栄養管理画面設計書」（画面ID：NUTRITION）・URL：#/nutrition
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：家族全体または家族ごとに、栄養を「日ごと・月ごと」で切り替えて表示する。日ごとはレーダーチャートと今日の摂取栄養素、月ごとは6か月の栄養スコアの推移。📅のカレンダーで日（月）を選べる。（外部設計書：10 栄養管理画面）
 * 呼ぶ API：なし
 */

import BasePage from '../basePage.js';
import AppStore from '../appStore.js';                                // ログイン中の人・世帯・家族
import ChartView from '../chartView.js';                              // グラフ
import CalendarPopup from '../components/calendarPopup.js';           // カレンダー
import * as dateJst from '../../shared/dateJst.js';                   // 計算・道具
import * as nutrition from '../../shared/nutrition.js';               // 計算・道具
// Firestore を直接読むときは、npm install firebase のあとで次の行の // を外す（書き方の 10.）
// import { doc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';

export default class NutritionPage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "member";

  /** #period @type {"day" | "month"} */
  #period = "day";

  /** 日ごとは yyyy-MM-dd、月ごとは yyyy-MM（初期値：今日） @type {string} */
  #date;

  /** 家族全体または1人。ファミリーは自分のみ @type {string} */
  #memberId = "all";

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
            <!-- No.1 pageTitle：栄養管理 -->
            <h1 class="page-title">栄養管理</h1>
            <p class="page-lead"><!-- 題名の下の説明・日付をここに書く --></p>
          </div>
        </header>
        <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
        <p class="message message--error" data-message></p>
        <section class="card stack">
          <!-- No.2 dateNav：2026年10月20日  ‹ ›  日ごとは前後の日 -->
          <button type="button" class="btn btn-outline" data-action="dateNav">2026年10月20日  ‹ ›</button>

          <!-- No.3 calendarButton：📅（カレンダー）  日付の横。押すとカレンダーを開く -->
          <button type="button" class="btn btn-outline" data-action="calendarButton">📅（カレンダー）</button>

          <!-- No.4 memberChips：家族全体・ママ・パパ・けんた・ゆい  初期値：家族全体 -->
          <button type="button" class="btn btn-outline" data-action="memberChips">家族全体・ママ・パパ・けんた・ゆい</button>

          <!-- No.5 radarChart：今日の栄養（8項目のレーダーチャート）  エネルギー・たんぱく質・脂質・炭水化物・食物繊維・カルシウム・鉄・食塩相当量  表示するデータ：nutrients -->
          <p class="muted" data-item="radarChart">今日の栄養（8項目のレーダーチャート）</p>

          <!-- No.6 familyScoreCard：FAMILY SCORE（78点・仮）  補った食事を含むときは「仮」  表示するデータ：score -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="familyScoreCard">
            <div class="list-row">FAMILY SCORE（78点・仮）</div>
          </div>

          <!-- No.7 commentArea：評価コメント  AIが使えないときは定型文  表示するデータ：score.comment -->
          <p class="muted" data-item="commentArea">評価コメント</p>

          <!-- No.8 findRecipeButton：不足を補うレシピを探す ›  不足している栄養素で絞り込んだレシピ一覧へ -->
          <button type="button" class="btn btn-outline" data-action="findRecipeButton">不足を補うレシピを探す ›</button>

          <!-- No.9 nutrientBars：今日の摂取栄養素（8項目）  バーと％。ちょうどよい範囲は80〜120%、過不足は赤  表示するデータ：nutrients -->
          <p class="muted" data-item="nutrientBars">今日の摂取栄養素（8項目）</p>

          <!-- No.10 rangeLabel：ちょうどよい範囲（80〜120%）・過不足  表示するデータ：member.goalWidth -->
          <p class="muted" data-item="rangeLabel">ちょうどよい範囲（80〜120%）・過不足</p>

          <!-- No.11 dailyNutrientBars：今日の摂取栄養素（8項目）  日ごとのとき。バーと％。ちょうどよい範囲は80〜120%、過不足は赤  表示するデータ：nutrients -->
          <p class="muted" data-item="dailyNutrientBars">今日の摂取栄養素（8項目）</p>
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
    // this.on('[data-action="dateNav"]', 'click', (e, el) => { /* TODO 「2026年10月20日  ‹ ›」を押したときの動き */ });
    this.on('[data-action="calendarButton"]', 'click', (e, el) => this.#onCalendar()); // 📅（カレンダー）
    this.on('[data-action="memberChips"]', 'click', (e, el) => this.#onMember()); // 家族全体・ママ・パパ・けんた・ゆい
    this.on('[data-action="findRecipeButton"]', 'click', (e, el) => this.#onFindRecipe()); // 不足を補うレシピを探す ›
  }

  /**
   * 日ごとの栄養
   * @returns {Promise<void>}
   */
  async #loadDay() {
    // 1. その日の meals と scores/{日付_メンバー} を読む。
    // 2. nutrition.sumDay で8項目を合計し、目標（goalHistory のその日の値）で割って％にする。
    // 3. 記録が1食以下なら 10.I01、平均値で補った日は「仮」と 10.I02。
    // 4. ChartView.radar と、8項目のバー（80〜120%を緑、外れたら赤）を描く。

    // TODO ここに書く
  }

  /**
   * 月ごとの推移
   * @returns {Promise<void>}
   */
  async #loadMonth() {
    // 1. scores を月で集計した値（healthSummaries または日次の平均）を6か月分読む。
    // 2. ChartView.line で推移を描く。

    // TODO ここに書く
  }

  /**
   * 表示を切り替える
   */
  #onPeriod() {
    // 1. 日ごと・月ごとを切り替えたら #date の形を直して読み直す。
    // 2. 📅は CalendarPopup（日ごと：1か月、月ごと：12か月）。記録がない日は 10.I04。

    // TODO ここに書く
  }

  /**
   * 表示を切り替える
   */
  #onMember() {
    // 1. 日ごと・月ごとを切り替えたら #date の形を直して読み直す。
    // 2. 📅は CalendarPopup（日ごと：1か月、月ごと：12か月）。記録がない日は 10.I04。

    // TODO ここに書く
  }

  /**
   * 表示を切り替える
   */
  #onCalendar() {
    // 1. 日ごと・月ごとを切り替えたら #date の形を直して読み直す。
    // 2. 📅は CalendarPopup（日ごと：1か月、月ごと：12か月）。記録がない日は 10.I04。

    // TODO ここに書く
  }

  /**
   * 不足を補うレシピを探す
   */
  #onFindRecipe() {
    // 1. 不足している栄養素を ?lack=iron,calcium にして #/recipes へ。

    // TODO ここに書く。画面を移るときは location.hash = '#/recipes'; のように書く（書き方の 8.）
  }
}
