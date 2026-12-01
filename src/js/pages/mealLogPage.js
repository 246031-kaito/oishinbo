/**
 * P12 mealLogPage.js — 食事記録
 * 外部設計書 Ver.1.1「09_食事記録画面設計書」（画面ID：MEAL_LOG）・URL：#/meal-log
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：家族の記録を表で確認し、修正・削除する。かんたん記録では、品名の入力、だれの・どの食事、外食、いつものメニューを選ぶだけで記録できる。日付の横の📅でカレンダーを開き、別の日にすぐ移動できる。（外部設計書：09 食事記録画面）
 * 呼ぶ API：F06 recordMeal.js
 */

import BasePage from '../basePage.js';
import ApiClient from '../apiClient.js';                              // サーバーの API を呼ぶ
import AppStore from '../appStore.js';                                // ログイン中の人・世帯・家族
import Dialog from '../components/dialog.js';                         // 確認・トースト・シート
import PublicData from '../publicData.js';                            // 公開データ（食品など）
import CalendarPopup from '../components/calendarPopup.js';           // カレンダー
import * as dateJst from '../../shared/dateJst.js';                   // 計算・道具
// Firestore を直接読むときは、npm install firebase のあとで次の行の // を外す（書き方の 10.）
// import { doc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';

export default class MealLogPage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "member";

  /** yyyy-MM-dd（初期値：今日） @type {string} */
  #date;

  /** その日の記録 @type {Array<Object>} */
  #meals = [];

  /** #calendar @type {CalendarPopup} */
  #calendar;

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
            <!-- No.1 pageTitle：食事記録  日付を下に表示  表示するデータ：date -->
            <h1 class="page-title">食事記録</h1>
            <p class="page-lead"><!-- 題名の下の説明・日付をここに書く --></p>
          </div>
        </header>
        <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
        <p class="message message--error" data-message></p>
        <section class="card stack">
          <!-- No.2 dateNav：‹ ›  前後の日 -->
          <button type="button" class="btn btn-outline" data-action="dateNav" data-diff="0">‹ ›</button>

          <!-- No.3 calendarButton：📅（カレンダー）  日付の横。押すとカレンダーを開く -->
          <button type="button" class="btn btn-outline" data-action="calendarButton" data-diff="0">📅（カレンダー）</button>

          <!-- No.4 progressLabel：あと3つ  家族×3食のうち、まだ記録していない数  表示するデータ：meals -->
          <p class="muted" data-item="progressLabel">あと3つ</p>

          <!-- No.5 familyLogTable：家族の今日の記録  家族×朝食・昼食・夕食。未入力は赤  表示するデータ：meals[] -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="familyLogTable">
            <div class="list-row">家族の今日の記録</div>
          </div>

          <!-- No.6 recordTags：推定値・ざっくり・自動・後で計算  記録の種類の印。下に印の意味を表示  表示するデータ：meal.kind, meal.estimated -->
          <p class="muted" data-item="recordTags">推定値・ざっくり・自動・後で計算</p>

          <!-- No.7 cellMenu：修正する・削除する  表のセルを押すと開く -->
          <button type="button" class="btn btn-outline" data-action="cellMenu" data-meal-id="">修正する・削除する</button>

          <!-- No.8 addLogButton：記録  表の空いたマス。押すと、かんたん記録にその人と食事が入る -->
          <button type="button" class="btn btn-outline" data-action="addLogButton">記録</button>

          <!-- No.9 dinnerNote：✦ 夕食は、ホストがレシピの「作った！」を押すと、食べた家族全員の分がまとめて入ります -->
          <p class="muted" data-item="dinnerNote">✦ 夕食は、ホストがレシピの「作った！」を押すと、食べた家族全員の分がまとめて入ります</p>

          <!-- No.10 itemNameField：品名で入力（AIが栄養を推定）  例：鮭おにぎりと豚汁  AIで推定  必須／1〜50文字／外食の種類・いつものメニュー・前回と同じのときは不要 -->
          <label class="field" for="itemNameField">
            <span class="field-label">品名で入力（AIが栄養を推定）  例：鮭おにぎりと豚汁</span>
            <input type="text" id="itemNameField" name="itemNameField" class="input" maxlength="50">
            <p class="field-error" data-error-for="itemNameField"></p>
          </label>

          <!-- No.11 whoSelect：だれの（ママ）  プルダウン。ファミリーは自分のみ -->
          <label class="field" for="whoSelect">
            <span class="field-label">だれの（ママ）</span>
            <select id="whoSelect" name="whoSelect" class="input">
              <option value="">選んでください</option>
              <!-- 選択肢を書く：<option value="値">表示</option> -->
            </select>
            <p class="field-error" data-error-for="whoSelect"></p>
          </label>

          <!-- No.12 mealSelect：どの食事（朝食）  プルダウン（朝食・昼食・夕食・間食） -->
          <label class="field" for="mealSelect">
            <span class="field-label">どの食事（朝食）</span>
            <select id="mealSelect" name="mealSelect" class="input">
              <option value="">選んでください</option>
              <option value="朝食">朝食</option>
              <option value="昼食">昼食</option>
              <option value="夕食">夕食</option>
              <option value="間食">間食</option>
            </select>
            <p class="field-error" data-error-for="mealSelect"></p>
          </label>

          <!-- No.13 eatOutSelect：外食・コンビニ（選ぶだけ）：定食  プルダウン（定食・麺類・丼もの・パン・お弁当・その他）。平均値で記録 -->
          <label class="field" for="eatOutSelect">
            <span class="field-label">外食・コンビニ（選ぶだけ）：定食</span>
            <select id="eatOutSelect" name="eatOutSelect" class="input">
              <option value="">選んでください</option>
              <option value="定食">定食</option>
              <option value="麺類">麺類</option>
              <option value="丼もの">丼もの</option>
              <option value="パン">パン</option>
              <option value="お弁当">お弁当</option>
              <option value="その他">その他</option>
            </select>
            <p class="field-error" data-error-for="eatOutSelect"></p>
          </label>

          <!-- No.14 favoriteSelect：いつものメニュー：朝の和食セット  プルダウン -->
          <label class="field" for="favoriteSelect">
            <span class="field-label">いつものメニュー：朝の和食セット</span>
            <select id="favoriteSelect" name="favoriteSelect" class="input">
              <option value="">選んでください</option>
              <!-- 選択肢を書く：<option value="値">表示</option> -->
            </select>
            <p class="field-error" data-error-for="favoriteSelect"></p>
          </label>

          <!-- No.15 sameAsLastButton：↺ 前回と同じ（パスタ）  同じ人・同じ食事の前回の内容で記録する -->
          <button type="button" class="btn btn-outline" data-action="sameAsLastButton">↺ 前回と同じ（パスタ）</button>

          <!-- No.16 saveLogButton：記録する -->
          <button type="button" class="btn btn-primary" data-action="saveLogButton">記録する</button>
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
    this.on('[data-action="dateNav"]', 'click', (e, el) => this.#onDateNav(Number(el.dataset.diff))); // ‹ ›
    this.on('[data-action="calendarButton"]', 'click', (e, el) => this.#onCalendar(el)); // 📅（カレンダー）
    this.on('[data-action="cellMenu"]', 'click', (e, el) => this.#onCell(el.dataset.mealId)); // 修正する・削除する
    // this.on('[data-action="addLogButton"]', 'click', (e, el) => { /* TODO 「記録」を押したときの動き */ });
    // this.on('[data-action="sameAsLastButton"]', 'click', (e, el) => { /* TODO 「↺ 前回と同じ（パスタ）」を押したときの動き */ });
    // this.on('[data-action="saveLogButton"]', 'click', (e, el) => { /* TODO 「記録する」を押したときの動き */ });
  }

  /**
   * その日の記録を監視する
   * @returns {Promise<void>}
   */
  async load() {
    // 1. watch(meals where date == #date) で #meals を最新にする。
    // 2. 家族×朝食・昼食・夕食の表と「あと◯つ」を作る。

    // TODO ここで画面に出すデータを読む（終わると render() が呼ばれる）
  }

  /**
   * 日付を変える
   * @param {number | HTMLElement} diff（ / anchor）
   */
  #onDateNav(diff) {
    // 1. ‹ › は1日ずつ動かす（未来には行けない）。
    // 2. 📅 は new CalendarPopup({ mode: "day", value: #date, min: 使い始めた日, max: 
    //    今日, onSelect, loadMarks }).open(ボタン)。
    // 3. loadMarks は、その月の meals を日ごとに数え、家族×3食がそろった日を done、足りない日を missing にする。
    //    記録がない月は 09.I02。
    // 4. 選んだ日を #date にして load() し直す。

    // TODO ここに書く
  }

  /**
   * 日付を変える
   * @param {number | HTMLElement} diff（ / anchor）
   */
  #onCalendar(diff) {
    // 1. ‹ › は1日ずつ動かす（未来には行けない）。
    // 2. 📅 は new CalendarPopup({ mode: "day", value: #date, min: 使い始めた日, max: 
    //    今日, onSelect, loadMarks }).open(ボタン)。
    // 3. loadMarks は、その月の meals を日ごとに数え、家族×3食がそろった日を done、足りない日を missing にする。
    //    記録がない月は 09.I02。
    // 4. 選んだ日を #date にして load() し直す。

    // TODO ここに書く
  }

  /**
   * 表のセルを押す
   * @param {string} mealId
   */
  #onCell(mealId) {
    // 1. ファミリーが他の家族の記録を押したら 09.E03。
    // 2. 修正する・削除する（confirm 09.W02）・給食の取り消しのメニューを出す。

    // TODO ここに書く
  }

  /**
   * かんたん記録
   * @param {"name" | "eatOut" | "favorite" | "same"} kind
   * @returns {Promise<void>}
   */
  async #onQuick(kind) {
    // 1. だれの・どの食事の初期値は自分・時刻から判定。
    // 2. 品名のときは必須・50文字（09.E01）。
    // 3. ApiClient.call("recordMeal", { action: "estimate" | "quick" | "favorite" 
    //    | "same", … })。
    // 4. AIで推定できなかったら 09.W01（後で計算）、成功は 09.I01。

    // ▼ サーバーの API「recordMeal」を呼ぶ（送る項目は内部設計書「API入出力項目」の recordMeal）
    try {
      const result = await ApiClient.call('recordMeal', {
        action: 'estimate',  // ほかに "quick" ・ "favorite" ・ "same"
        // …（ほかの項目）,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }
}
