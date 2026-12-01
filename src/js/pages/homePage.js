/**
 * P07 homePage.js — ホーム（今日の献立）
 * 外部設計書 Ver.1.1「04_ホーム画面設計書」（画面ID：HOME）・URL：#/home
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：今日の夕食の3つの案（時短・節約・栄養しっかり）と、選んだ案の「今夜はこの献立はいかがですか？」を表示し、料理の入れ替え・作り直し・決定を行う。献立の状態（未作成・作成中・ほかの端末で作成中・簡易献立・上限）ごとに表示を変える。（外部設計書：04 ホーム画面・01b ホーム（状態ごとの表示））
 * 呼ぶ API：F04 createMenu.js、F05 menuAction.js
 */

import BasePage from '../basePage.js';
import ApiClient from '../apiClient.js';                              // サーバーの API を呼ぶ
import AppStore from '../appStore.js';                                // ログイン中の人・世帯・家族
import Dialog from '../components/dialog.js';                         // 確認・トースト・シート
import * as dateJst from '../../shared/dateJst.js';                   // 計算・道具
// Firestore を直接読むときは、npm install firebase のあとで次の行の // を外す（書き方の 10.）
// import { doc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';

export default class HomePage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "member";

  /** households/{id}/menus/{今日} @type {Object | null} */
  #menu = null;

  /** おすすめに出している案 @type {number} */
  #planIndex = 0;

  /** 未入力の家族と食事 @type {Array<string>} */
  #missing = [];

  /** 1日の作り直しの上限 @type {number} */
  static #REGEN_LIMIT = 3;

  /**
   * 今日の献立と未入力を監視する
   * @returns {Promise<void>}
   */
  async load() {
    // 1. watch(menus/{dateJst.todayKey()}) で #menu を最新にし、変わったら再表示する（ほかの端末で作った献立も自動で出る）
    //    。
    // 2. 今日の meals を読み、朝食・昼食が未入力の家族を #missing にする。

    // TODO ここで画面に出すデータを読む（終わると render() が呼ばれる）
  }

  /**
   * ボタンなどと、押したときの動きをつなぐ
   */
  bind() {
    // ▼ 「data-action="〇〇"」の部品を押したら、どのメソッドを動かすかを書く（書き方の 4.）
    //   this.on(探す部品, イベントの種類, (e, el) => 動かすメソッド)  e：イベント、el：押された部品
    this.on('[data-action="createLunchButton"]', 'click', (e, el) => this.#onCreate('lunch')); // 昼食の献立を作る ›
    this.on('[data-action="planCard"]', 'click', (e, el) => this.#onPlanCard(Number(el.dataset.index))); // 時短・節約・栄養しっかり
    this.on('[data-action="dishRow"]', 'click', (e, el) => this.#onDish(el /* TODO dish の値を渡す（書き方の 4.） */)); // 主食・主菜・副菜（写真・料理名）
    this.on('[data-action="swapButton"]', 'click', (e, el) => this.#onSwap(el /* TODO dish の値を渡す（書き方の 4.） */)); // ⇄ 入れ替え
    this.on('[data-action="regenerateButton"]', 'click', (e, el) => this.#onRegenerate()); // 別の献立にする（残り◯回）
    this.on('[data-action="chooseSelfButton"]', 'click', (e, el) => this.#onChooseSelf(el /* TODO dish の値を渡す（書き方の 4.） */)); // 自分で選ぶ
    this.on('[data-action="selectPlanButton"]', 'click', (e, el) => this.#onSelectPlan()); // この献立にする
    this.on('[data-action="createDinnerButton"]', 'click', (e, el) => this.#onCreate('dinner')); // 夕食の献立を作る
    this.on('[data-action="createBreakfastButton"]', 'click', (e, el) => this.#onCreate('breakfast')); // 朝食の献立を作る
  }

  /**
   * 献立の状態を判定する（01b）
   * @returns {number}
   */
  #state() {
    // 1. #menu がない → 1（未作成）。
    // 2. generating があり、expiresAt が今より後なら、この端末で作成中 → 2、それ以外 → 3。expiresAt を過ぎた印は無視する（処理が途中で止まった場合も、
    //    60秒たてばもう一度作れる）。
    // 3. simple が true → 4（簡易）。
    // 4. selectedPlan がない → 案を選ぶ前、ある → 献立が決まった。
    // 5. regenerateCount ≥ 3 → 作り直しの上限（6）。

    // TODO ここに書く
    return null; // TODO 正しい値を返す
  }

  /**
   * 状態に合わせて表示する
   * @returns {string}
   */
  render() {
    // 1. 未入力の注意（04.I01）、3つの案のカード（栄養充足率のバー）、おすすめの料理（写真・入れ替え）を作る。
    // 2. ホスト以外には操作のボタンを出さない。

    // ▼ ここに画面の HTML を書く（書き方の 2.〜5.）。外部設計書の項目を見本として並べてある
    //   データを入れるところは ${ }、人が入力した文字は必ずエスケープする（書き方の 3.）
    return `
      <div class="page">
        <header class="page-header">
          <div>
            <!-- No.1 pageTitle：今日の献立  日付と「夕食は家で◯人」を下に表示  表示するデータ：today, dayPlans -->
            <h1 class="page-title">今日の献立</h1>
            <p class="page-lead"><!-- 題名の下の説明・日付をここに書く --></p>
          </div>
        </header>
        <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
        <p class="message message--error" data-message></p>
        <section class="card stack">
          <!-- No.2 createLunchButton：昼食の献立を作る ›  ホストのみ。休日など家で昼食を食べる日に使う -->
          <button type="button" class="btn btn-outline" data-action="createLunchButton" data-type="">昼食の献立を作る ›</button>

          <!-- No.3 missingMealWarning：⚠ けんたの昼食がまだ入力されていません  入力する ›  未入力の家族がいるときだけ赤で表示。押すと食事記録画面へ  表示するデータ：meals -->
          <p class="message message--warn" data-item="missingMealWarning">⚠ けんたの昼食がまだ入力されていません  入力する ›</p>

          <!-- No.4 planCard：時短・節約・栄養しっかり  調理時間・人数・主菜・主食と汁物・栄養充足率のバーと％。押すと下の「おすすめ」に表示 -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="planCard">
            <div class="card card--clickable" data-action="planCard" data-index="0">時短・節約・栄養しっかり</div>
          </div>

          <!-- No.5 recommendedPanel：おすすめ  今夜はこの献立はいかがですか？  選んでいる案の補える栄養素（例：家族に足りない「鉄」と「たんぱく質」を補えます）  表示するデータ：menu.plans[] -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="recommendedPanel">
            <div class="list-row">おすすめ  今夜はこの献立はいかがですか？</div>
          </div>

          <!-- No.6 dishRow：主食・主菜・副菜（写真・料理名）  押すとレシピ詳細画面へ -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="dishRow">
            <div class="card card--clickable" data-action="dishRow" data-dish="">主食・主菜・副菜（写真・料理名）</div>
          </div>

          <!-- No.7 swapButton：⇄ 入れ替え  料理ごとに表示（ホストのみ） -->
          <button type="button" class="btn btn-outline" data-action="swapButton" data-dish="">⇄ 入れ替え</button>

          <!-- No.8 regenerateButton：別の献立にする（残り◯回）  3つの案をまとめて作り直す。1日3回まで  初期値：残り3回／世帯全体で1日3回まで。0回になったら押せない -->
          <button type="button" class="btn btn-outline" data-action="regenerateButton">別の献立にする（残り◯回）</button>

          <!-- No.9 chooseSelfButton：自分で選ぶ  レシピ一覧へ -->
          <button type="button" class="btn btn-outline" data-action="chooseSelfButton" data-dish="">自分で選ぶ</button>

          <!-- No.10 selectPlanButton：この献立にする  ホストのみ。選んだ案は家族のホームにも表示 -->
          <button type="button" class="btn btn-primary" data-action="selectPlanButton">この献立にする</button>
        </section>
        <!-- ↓ 献立の状態ごとの表示（外部設計書 04b）：this.#state() の番号で出し分ける（書き方の 5.） -->
        <section class="card stack" data-item="menuState">
          <!-- No.2 emptyState：今日の夕食の献立はまだありません  状態1：献立がまだないとき  表示するデータ：menus -->
          <p class="muted" data-item="emptyState">今日の夕食の献立はまだありません</p>
          <!-- No.3 missingLunch：未入力：けんた（昼食）  状態1：ボタンの横に昼食が未入力の家族を表示  表示するデータ：meals -->
          <p class="muted" data-item="missingLunch">未入力：けんた（昼食）</p>
          <!-- No.4 createDinnerButton：夕食の献立を作る  状態1：ホストのみ。夕食の3案と明日の朝食をまとめて作る -->
          <button type="button" class="btn btn-primary" data-action="createDinnerButton" data-type="">夕食の献立を作る</button>
          <!-- No.5 generatingIndicator：献立を作成しています…  状態2：20秒ほどかかる  表示するデータ：menu.generating -->
          <p class="muted" data-item="generatingIndicator">献立を作成しています…</p>
          <!-- No.6 otherDeviceNote：ほかの端末で献立を作成中です  状態3：作成が終わると同じ献立を自動で表示  表示するデータ：menu.generating -->
          <p class="muted" data-item="otherDeviceNote">ほかの端末で献立を作成中です</p>
          <!-- No.7 simpleNote：現在は簡易提案を表示しています  状態4：AIが使えないとき。10分後に開いたときAIでの作成を1回試す  表示するデータ：menu.method -->
          <p class="muted" data-item="simpleNote">現在は簡易提案を表示しています</p>
          <!-- No.8 createBreakfastButton：朝食の献立を作る  状態5：前日に夕食の献立を作らなかったとき -->
          <button type="button" class="btn btn-outline" data-action="createBreakfastButton" data-type="">朝食の献立を作る</button>
          <!-- No.9 limitNote：今日の作り直しは3回までです  状態6：作り直しのボタンを押せなくする  表示するデータ：menu.regenerateCount -->
          <p class="muted" data-item="limitNote">今日の作り直しは3回までです</p>
        </section>
      </div>
    `;
  }

  /**
   * 献立を作る
   * @param {"dinner" | "lunch" | "breakfast"} type
   * @returns {Promise<void>}
   */
  async #onCreate(type) {
    // 1. 作成中の表示（04b 状態2）にする。
    // 2. ApiClient.call("createMenu", { type, date })。結果は watch で届く。

    // ▼ サーバーの API「createMenu」を呼ぶ（送る項目は内部設計書「API入出力項目」の createMenu）
    try {
      const result = await ApiClient.call('createMenu', {
        // type,  ← 送る値を入れる
        // date,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }

  /**
   * 案のカードを押す
   * @param {number} index
   */
  #onPlanCard(index) {
    // 1. #planIndex を変えて、おすすめの表示だけを描き直す（通信しない）。

    // TODO ここに書く
  }

  /**
   * この献立にする
   * @returns {Promise<void>}
   */
  async #onSelectPlan() {
    // 1. ApiClient.call("menuAction", { action: "select", date, planIndex })。

    // ▼ サーバーの API「menuAction」を呼ぶ（送る項目は内部設計書「API入出力項目」の menuAction）
    try {
      const result = await ApiClient.call('menuAction', {
        action: 'select',
        // date,  ← 送る値を入れる
        // planIndex,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }

  /**
   * 別の献立にする
   * @returns {Promise<void>}
   */
  async #onRegenerate() {
    // 1. regenerateCount ≥ 3 なら 04.W02 を出して終わる。
    // 2. confirm(04.W01, { 回数 })。
    // 3. ApiClient.call("createMenu", { type: "dinner", date, regenerate: true 
    //    })。

    // ▼ サーバーの API「createMenu」を呼ぶ（送る項目は内部設計書「API入出力項目」の createMenu）
    try {
      const result = await ApiClient.call('createMenu', {
        type: 'dinner',
        // date,  ← 送る値を入れる
        // regenerate: true,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }

  /**
   * 画面の移動
   * @param {Object} dish
   */
  #onSwap(dish) {
    // 1. 入れ替え → #/swap?date&plan&cat、自分で選ぶ → #/recipes、料理名 → #/recipe?id。

    // TODO ここに書く。画面を移るときは location.hash = '#/swap'; のように書く（書き方の 8.）
  }

  /**
   * 画面の移動
   * @param {Object} dish
   */
  #onChooseSelf(dish) {
    // 1. 入れ替え → #/swap?date&plan&cat、自分で選ぶ → #/recipes、料理名 → #/recipe?id。

    // TODO ここに書く。画面を移るときは location.hash = '#/swap'; のように書く（書き方の 8.）
  }

  /**
   * 画面の移動
   * @param {Object} dish
   */
  #onDish(dish) {
    // 1. 入れ替え → #/swap?date&plan&cat、自分で選ぶ → #/recipes、料理名 → #/recipe?id。

    // TODO ここに書く。画面を移るときは location.hash = '#/swap'; のように書く（書き方の 8.）
  }
}
