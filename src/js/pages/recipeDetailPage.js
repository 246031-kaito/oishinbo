/**
 * P10 recipeDetailPage.js — レシピ詳細
 * 外部設計書 Ver.1.1「07_レシピ詳細画面設計書」（画面ID：RECIPE_DETAIL）・URL：#/recipe?id=
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：レシピの写真・説明・材料・作り方・栄養素を表示する。人数の換算、調理モード、今日の献立への追加、「この料理を作った」、コメント・通報、作った人の編集・削除を行う。（外部設計書：07 レシピ詳細画面）
 * 呼ぶ API：F07 saveRecipe.js、F08 community.js
 */

import BasePage from '../basePage.js';
import ApiClient from '../apiClient.js';                              // サーバーの API を呼ぶ
import AppStore from '../appStore.js';                                // ログイン中の人・世帯・家族
import Dialog from '../components/dialog.js';                         // 確認・トースト・シート
import CookedSheet from './cookedSheet.js';                           // 「作った」の記録
// Firestore を直接読むときは、npm install firebase のあとで次の行の // を外す（書き方の 10.）
// import { doc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';

export default class RecipeDetailPage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "member";

  /** recipes/{id} @type {Object} */
  #recipe;

  /** 人数の換算（初期値：家で食べる人数） @type {number} */
  #servings;

  /** 調理モード中に画面を消さない @type {WakeLockSentinel | null} */
  #wakeLock = null;

  /**
   * 画面の HTML を返す
   * @returns {string}
   */
  render() {
    // ▼ ここに画面の HTML を書く（書き方の 2.〜5.）。外部設計書の項目を見本として並べてある
    //   データを入れるところは ${ }、人が入力した文字は必ずエスケープする（書き方の 3.）
    return `
      <div class="page">
        <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
        <p class="message message--error" data-message></p>
        <section class="card stack">
          <!-- No.1 backButton：‹（戻る）  開く前の画面へ -->
          <button type="button" class="btn btn-outline" data-action="backButton">‹（戻る）</button>

          <!-- No.2 favoriteButton：お気に入り（ハート） -->
          <button type="button" class="btn btn-outline" data-action="favoriteButton">お気に入り（ハート）</button>

          <!-- No.3 recipePhoto：料理の写真  表示するデータ：recipe.imageId -->
          <img class="photo" data-item="recipePhoto" src="" alt="料理の写真">

          <!-- No.4 recipeTitle：鮭ときのこの包み蒸し  表示するデータ：recipe.title -->
          <h2 class="card__title" data-item="recipeTitle">鮭ときのこの包み蒸し</h2>

          <!-- No.5 recipeDescription：ひとこと紹介  表示するデータ：recipe.description -->
          <p class="muted" data-item="recipeDescription">ひとこと紹介</p>

          <!-- No.6 statCards：調理時間・1人分のカロリー  2つのカード  表示するデータ：recipe -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="statCards">
            <div class="list-row">調理時間・1人分のカロリー</div>
          </div>

          <!-- No.7 allergyNote：田中家のアレルギー食材なし  含むときは注意の表示に変える  表示するデータ：recipe.allergens -->
          <p class="muted" data-item="allergyNote">田中家のアレルギー食材なし</p>

          <!-- No.8 cookingModeButton：調理モードで作る  手順を1つずつ大きく表示・タイマー・画面のスリープ防止 -->
          <button type="button" class="btn btn-outline" data-action="cookingModeButton">調理モードで作る</button>

          <!-- No.9 servingsSelect：人数（◯人分）  材料を人数分に換算  必須／1〜2文字／初期値：家で食べる人数／1〜10人 -->
          <label class="field" for="servingsSelect">
            <span class="field-label">人数（◯人分）</span>
            <select id="servingsSelect" name="servingsSelect" class="input">
              <option value="">選んでください</option>
              <!-- 選択肢を書く：<option value="値">表示</option> -->
            </select>
            <p class="field-error" data-error-for="servingsSelect"></p>
          </label>

          <!-- No.10 ingredientList：材料  人数分に換算  表示するデータ：recipe.ingredients -->
          <p class="muted" data-item="ingredientList">材料</p>

          <!-- No.11 stepList：作り方  番号つき。時間のある手順にタイマー  表示するデータ：recipe.steps -->
          <p class="muted" data-item="stepList">作り方</p>

          <!-- No.12 nutrientTable：栄養素（1人分）  8項目。不足しやすいものは赤いバー  表示するデータ：recipe.nutrients -->
          <table class="table" data-item="nutrientTable">
            <tr><th>栄養素（1人分）</th></tr>
          </table>

          <!-- No.13 addToMenuButton：今日の献立に追加  今日の夕食の同じ区分の料理と入れ替える（ホストのみ） -->
          <button type="button" class="btn btn-outline" data-action="addToMenuButton">今日の献立に追加</button>

          <!-- No.14 cookedButton：この料理を作った  「作った」の記録画面へ -->
          <button type="button" class="btn btn-outline" data-action="cookedButton">この料理を作った</button>

          <!-- No.15 postList：みんなの投稿  写真・名前・感想・コメント数  表示するデータ：posts[] -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="postList">
            <div class="list-row">みんなの投稿</div>
          </div>

          <!-- No.16 reportLink：通報  投稿・コメントごと -->
          <button type="button" class="btn btn-link" data-action="reportLink" data-text="">通報</button>

          <!-- No.17 commentField：コメント  必須／1〜200文字 -->
          <label class="field" for="commentField">
            <span class="field-label">コメント</span>
            <textarea id="commentField" name="commentField" class="input" maxlength="200"></textarea>
            <p class="field-error" data-error-for="commentField"></p>
          </label>

          <!-- No.18 commentButton：送信 -->
          <button type="button" class="btn btn-outline" data-action="commentButton" data-text="">送信</button>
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
    this.on('[data-action="backButton"]', 'click', () => history.back()); // ‹（戻る） → 開く前の画面
    // this.on('[data-action="favoriteButton"]', 'click', (e, el) => { /* TODO 「お気に入り（ハート）」を押したときの動き */ });
    this.on('[data-action="cookingModeButton"]', 'click', (e, el) => this.#cookingMode()); // 調理モードで作る
    this.on('[name="servingsSelect"]', 'change', (e, el) => this.#onServings(Number(el.value))); // 人数（◯人分）
    // this.on('[data-action="addToMenuButton"]', 'click', (e, el) => { /* TODO 「今日の献立に追加」を押したときの動き */ });
    this.on('[data-action="cookedButton"]', 'click', (e, el) => this.#onCooked()); // この料理を作った
    this.on('[data-action="reportLink"]', 'click', (e, el) => this.#onReport(el.dataset.text)); // 通報
    this.on('[data-action="commentButton"]', 'click', (e, el) => this.#onComment(el.dataset.text)); // 送信
  }

  /**
   * レシピとコメントを読む
   * @returns {Promise<void>}
   */
  async load() {
    // 1. recipes/{id} を読む。世帯内のみのレシピを別の世帯が開いたら 07.E01。
    // 2. 家族のアレルゲンを含めば注意（07.W01）を出す。
    // 3. recipes/{id}/comments を hidden == false・新しい順に20件読む（インデックス一覧 IX07）。

    // TODO ここで画面に出すデータを読む（終わると render() が呼ばれる）
  }

  /**
   * 人数を変える
   * @param {number} n
   */
  #onServings(n) {
    // 1. 材料の分量 × n ÷ recipe.servings を計算し、端数は「少々」などの単位に合わせて丸める。

    // TODO ここに書く
  }

  /**
   * 調理モード
   * @returns {Promise<void>}
   */
  async #cookingMode() {
    // 1. 手順を1つずつ大きく表示する。
    // 2. navigator.wakeLock.request("screen")（使えないブラウザは何もしない）。
    // 3. 手順の「◯分」を押すとタイマーを動かす。

    // TODO ここに書く
  }

  /**
   * この料理を作った
   */
  #onCooked() {
    // 1. CookedSheet.open(#recipe)。

    // TODO ここに書く
  }

  /**
   * 自分のレシピを編集・削除する（作成者だけ）
   * @returns {Promise<void>}
   */
  async #onEdit() {
    // 1. recipe.authorUid が自分のときだけ「編集する」「削除する」を出す。
    // 2. 編集 → #/recipe-post?id=レシピID（P18 で読み込んで直す）。
    // 3. 削除 → confirm（「このレシピを削除しますか？コメントも見られなくなります」）→ ApiClient.call("saveRecipe", 
    //    { action: "delete", recipeId }) → #/recipes。

    // ▼ サーバーの API「saveRecipe」を呼ぶ（送る項目は内部設計書「API入出力項目」の saveRecipe）
    try {
      const result = await ApiClient.call('saveRecipe', {
        action: 'delete',
        // recipeId,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }

  /**
   * 自分のレシピを編集・削除する（作成者だけ）
   * @returns {Promise<void>}
   */
  async #onDelete() {
    // 1. recipe.authorUid が自分のときだけ「編集する」「削除する」を出す。
    // 2. 編集 → #/recipe-post?id=レシピID（P18 で読み込んで直す）。
    // 3. 削除 → confirm（「このレシピを削除しますか？コメントも見られなくなります」）→ ApiClient.call("saveRecipe", 
    //    { action: "delete", recipeId }) → #/recipes。

    // ▼ サーバーの API「saveRecipe」を呼ぶ（送る項目は内部設計書「API入出力項目」の saveRecipe）
    try {
      const result = await ApiClient.call('saveRecipe', {
        action: 'delete',
        // recipeId,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }

  /**
   * コメント・通報
   * @param {string} text（ / postId）
   * @returns {Promise<void>}
   */
  async #onComment(text) {
    // 1. コメントは200文字まで（07.E02）。ApiClient.call("community", { action: "comment" 
    //    | "report", … })。
    // 2. 通報は confirm してから送る（07.I02）。

    // ▼ サーバーの API「community」を呼ぶ（送る項目は内部設計書「API入出力項目」の community）
    try {
      const result = await ApiClient.call('community', {
        action: 'comment',  // ほかに "report"
        // …（ほかの項目）,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }

  /**
   * コメント・通報
   * @param {string} text（ / postId）
   * @returns {Promise<void>}
   */
  async #onReport(text) {
    // 1. コメントは200文字まで（07.E02）。ApiClient.call("community", { action: "comment" 
    //    | "report", … })。
    // 2. 通報は confirm してから送る（07.I02）。

    // ▼ サーバーの API「community」を呼ぶ（送る項目は内部設計書「API入出力項目」の community）
    try {
      const result = await ApiClient.call('community', {
        action: 'comment',  // ほかに "report"
        // …（ほかの項目）,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }
}
