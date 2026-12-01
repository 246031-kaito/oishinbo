/**
 * P18 recipePostPage.js — レシピ投稿
 * 外部設計書 Ver.1.1「11_レシピ投稿画面設計書」（画面ID：RECIPE_POST）・URL：#/recipe-post
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：わが家のレシピを登録する。材料名は成分表の候補から選ぶ。料理・材料・作り方の写真を縮小して送る。投稿するとサーバーで1人分の栄養素・アレルゲン・栄養タグを計算する（材料費は画面に出さず、献立の節約に使う）。下書きの続き・投稿済みレシピの編集（?id=）、下書き・レシピの削除もこの画面で行う。写真は一時フォルダに送り、保存に成功したときだけサーバーが正式な場所に移す。（外部設計書：11 レシピ投稿画面）
 * 呼ぶ API：F07 saveRecipe.js
 */

import BasePage from '../basePage.js';
import ApiClient from '../apiClient.js';                              // サーバーの API を呼ぶ
import Validator from '../validator.js';                              // 入力チェック
import Dialog from '../components/dialog.js';                         // 確認・トースト・シート
import PublicData from '../publicData.js';                            // 公開データ（食品など）
import * as imageResize from '../imageResize.js';                     // 計算・道具
// Firestore を直接読むときは、npm install firebase のあとで次の行の // を外す（書き方の 10.）
// import { doc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';

export default class RecipePostPage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "member";

  /** 入力中か（戻るときの確認） @type {boolean} */
  #dirty = false;

  /** { foodId, name, amount, photo } @type {Array<Object>} */
  #ingredients = [];

  /** { text, photo } @type {Array<Object>} */
  #steps = [];

  /** 外部設計書 13 のデータバリデーション @type {Object} */
  static #SCHEMA;

  /** 編集するレシピ（新規は null） @type {string | null} */
  #recipeId = null;

  /** 今回送った一時ファイル（失敗したら消す） @type {Array<string>} */
  #tmpPaths = [];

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
        <form class="card stack" data-form novalidate>
          <!-- No.1 backButton：‹（戻る） -->
          <button type="button" class="btn btn-outline" data-action="backButton">‹（戻る）</button>

          <!-- No.2 photoUpload：料理の写真を追加（写真を選ぶ）  長辺1080px・約200KB以下に縮小  10文字まで／初期値：なし／JPEG・PNG・HEIC -->
          <label class="btn btn-outline">料理の写真を追加（写真を選ぶ）<input type="file" accept="image/*" data-action="photoUpload" data-file="" data-target="" hidden></label>

          <!-- No.3 titleField：レシピ名  必須／1〜40文字 -->
          <label class="field" for="titleField">
            <span class="field-label">レシピ名</span>
            <input type="text" id="titleField" name="titleField" class="input" maxlength="40">
            <p class="field-error" data-error-for="titleField"></p>
          </label>

          <!-- No.4 timeSelect：調理時間  プルダウン  必須／初期値：30分／5〜240分 -->
          <label class="field" for="timeSelect">
            <span class="field-label">調理時間</span>
            <select id="timeSelect" name="timeSelect" class="input">
              <option value="">選んでください</option>
              <!-- 選択肢を書く：<option value="値">表示</option> -->
            </select>
            <p class="field-error" data-error-for="timeSelect"></p>
          </label>

          <!-- No.5 servingsSelect：何人分  材料の分量の人数。保存時に1人前に換算  必須／初期値：4人分／1〜10人分 -->
          <label class="field" for="servingsSelect">
            <span class="field-label">何人分</span>
            <select id="servingsSelect" name="servingsSelect" class="input">
              <option value="">選んでください</option>
              <!-- 選択肢を書く：<option value="値">表示</option> -->
            </select>
            <p class="field-error" data-error-for="servingsSelect"></p>
          </label>

          <!-- No.6 descriptionField：ひとこと紹介  0〜200文字 -->
          <label class="field" for="descriptionField">
            <span class="field-label">ひとこと紹介</span>
            <textarea id="descriptionField" name="descriptionField" class="input" maxlength="200"></textarea>
            <p class="field-error" data-error-for="descriptionField"></p>
          </label>

          <!-- No.7 genreChips：ジャンル  和食・洋食・中華・その他  必須 -->
          <button type="button" class="btn btn-outline" data-action="genreChips">ジャンル</button>

          <!-- No.8 categoryChips：料理の区分  主食・主菜・副菜・汁物  必須 -->
          <button type="button" class="btn btn-outline" data-action="categoryChips">料理の区分</button>

          <!-- No.9 makeAheadCheck：その他  初期値：オフ -->
          <label class="checkbox">
            <input type="checkbox" id="makeAheadCheck" name="makeAheadCheck">
            その他
          </label>

          <!-- No.10 ingredientRow：材料  材料名は成分表から選ぶ。×で削除  必須／成分表の食品から選ぶ。1〜30行。分量は0より大きい数値 -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="ingredientRow">
            <div class="card card--clickable" data-action="ingredientRow">材料</div>
          </div>

          <!-- No.11 addIngredientButton：材料を追加 -->
          <button type="button" class="btn btn-outline" data-action="addIngredientButton">材料を追加</button>

          <!-- No.12 ingredientPhoto：材料の写真（任意）  材料の右に1枚。長辺1080pxに縮小 -->
          <label class="btn btn-outline">材料の写真（任意）<input type="file" accept="image/*" data-action="ingredientPhoto" data-file="" data-target="" hidden></label>

          <!-- No.13 ingredientAutocomplete：材料名の候補（例：とうふ → 絹ごし豆腐・焼き豆腐・油揚げ）  入力の途中で成分表の候補を表示 -->
          <button type="button" class="btn btn-outline" data-action="ingredientAutocomplete">材料名の候補（例：とうふ → 絹ごし豆腐・焼き豆腐・油揚げ）</button>

          <!-- No.14 stepRow：作り方  番号つき  必須／1〜200文字／1手順200文字まで、20手順まで -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="stepRow">
            <div class="card card--clickable" data-action="stepRow">作り方</div>
          </div>

          <!-- No.15 stepPhoto：作り方の写真（任意）  手順ごとに1枚。×で削除 -->
          <label class="btn btn-outline">作り方の写真（任意）<input type="file" accept="image/*" data-action="stepPhoto" data-file="" data-target="" hidden></label>

          <!-- No.16 addStepButton：手順を追加 -->
          <button type="button" class="btn btn-outline" data-action="addStepButton">手順を追加</button>

          <!-- No.17 visibilitySeg：公開範囲（全体に公開・世帯内のみ）  子どもの顔が写った写真の注意を表示  必須／初期値：全体に公開 -->
          <div class="field">
            <span class="field-label">公開範囲（全体に公開・世帯内のみ）</span>
            <div class="segmented">
              <label><input type="radio" name="visibilitySeg" value="選択肢1"><span>選択肢1</span></label>
              <label><input type="radio" name="visibilitySeg" value="選択肢2"><span>選択肢2</span></label>
            </div>
          </div>

          <!-- No.18 calcResult：自動で計算されます（1人分）  エネルギー・たんぱく質・アレルゲン・栄養タグ。材料費は画面に出さず、献立の「節約」の案と絞り込みに使う  表示するデータ：recipe -->
          <p class="muted" data-item="calcResult">自動で計算されます（1人分）</p>

          <!-- No.19 draftButton：下書き保存  画面の右上。本人だけが見られる -->
          <button type="submit" class="btn btn-primary" data-action="draftButton" data-draft="true">下書き保存</button>

          <!-- No.20 postButton：レシピを投稿する  画面の右上 -->
          <button type="submit" class="btn btn-primary" data-action="postButton" data-draft="true">レシピを投稿する</button>
        </form>
      </div>
    `;
  }

  /**
   * ボタンなどと、押したときの動きをつなぐ
   */
  bind() {
    // ▼ 「data-action="〇〇"」の部品を押したら、どのメソッドを動かすかを書く（書き方の 4.）
    //   this.on(探す部品, イベントの種類, (e, el) => 動かすメソッド)  e：イベント、el：押された部品
    this.on('form[data-form]', 'submit', (e) => {
      e.preventDefault(); // 画面が読み直されないようにする
      this.#onSubmit(false);  // false：投稿（下書きではない）
    });
    this.on('[data-action="backButton"]', 'click', (e, el) => this.#onBack()); // ‹（戻る）
    this.on('[data-action="photoUpload"]', 'change', (e, el) => this.#onPhoto(el.files[0], el.dataset.target)); // 料理の写真を追加（写真を選ぶ）
    // this.on('[data-action="genreChips"]', 'click', (e, el) => { /* TODO 「ジャンル」を押したときの動き */ });
    // this.on('[data-action="categoryChips"]', 'click', (e, el) => { /* TODO 「料理の区分」を押したときの動き */ });
    // this.on('[data-action="ingredientRow"]', 'click', (e, el) => { /* TODO 「材料」を押したときの動き */ });
    // this.on('[data-action="addIngredientButton"]', 'click', (e, el) => { /* TODO 「材料を追加」を押したときの動き */ });
    this.on('[data-action="ingredientPhoto"]', 'change', (e, el) => this.#onPhoto(el.files[0], el.dataset.target)); // 材料の写真（任意）
    // this.on('[data-action="ingredientAutocomplete"]', 'click', (e, el) => { /* TODO 「材料名の候補（例：とうふ → 絹ごし豆腐・焼き豆腐・油揚げ）」を押したときの動き */ });
    // this.on('[data-action="stepRow"]', 'click', (e, el) => { /* TODO 「作り方」を押したときの動き */ });
    this.on('[data-action="stepPhoto"]', 'change', (e, el) => this.#onPhoto(el.files[0], el.dataset.target)); // 作り方の写真（任意）
    // this.on('[data-action="addStepButton"]', 'click', (e, el) => { /* TODO 「手順を追加」を押したときの動き */ });
    this.on('[data-action="draftButton"]', 'click', (e, el) => this.#onSubmit(true)); // 下書き保存
  }

  /**
   * 下書き・投稿済みレシピを読み込む
   * @returns {Promise<void>}
   */
  async load() {
    // 1. params に id があれば recipes/{id} を読む。authorUid が自分でなければ #/recipes に戻す。
    // 2. 材料・作り方・写真（今のパス）をフォームに入れる。
    // 3. 画面の上に「下書き一覧」ボタンを出す。押すと recipes を authorUid == 自分 かつ draft == true、updatedAt 
    //    の新しい順で開く（インデックス一覧 IX05）。

    // TODO ここで画面に出すデータを読む（終わると render() が呼ばれる）
  }

  /**
   * 写真を選ぶ
   * @param {File} file
   * @param {string} target
   * @returns {Promise<void>}
   */
  async #onPhoto(file, target) {
    // 1. checkImage（11.E04）。
    // 2. resizeImage でプレビューを出す。送るのは投稿のとき。

    // TODO ここに書く
  }

  /**
   * 材料名の候補
   * @param {InputEvent} e
   * @returns {Promise<void>}
   */
  async #onIngredientInput(e) {
    // 1. 2文字から PublicData.searchFoods で候補を出す。
    // 2. 選んだら foodId を入れる（選ばないまま投稿すると 11.E02）。

    // TODO ここに書く
  }

  /**
   * 写真を一時フォルダに送る
   * @returns {Promise<Array<string>>}
   */
  async #upload() {
    // 1. 新しく選んだ写真だけを recipeImages/{uid}/tmp/{uuid}.jpg に uploadBytes し、パスを #tmpPaths 
    //    に入れる（今の写真はそのまま使う）。
    // 2. パスの一覧を返す。

    // TODO ここに書く
  }

  /**
   * 下書き保存・投稿
   * @param {boolean} draft
   * @returns {Promise<void>}
   */
  async #onSubmit(draft) {
    // 1. Validator.validate（11.E01・E03）。下書きのときはレシピ名だけ必須。
    // 2. await #upload()。
    // 3. ApiClient.call("saveRecipe", { action: "save", recipeId: #recipeId, 
    //    draft, recipe })。
    // 4. 成功したら #tmpPaths を空にする（正式な場所への移動はサーバーが行う）。下書きは 11.I02（#recipeId に返ったIDを入れる）
    //    。投稿は 11.I01 を出して #/recipes?tab=all へ。
    // 5. 失敗したら、今回送った #tmpPaths を deleteObject で消してからエラーを出す（消せなかったファイルは F10 が24時間後に消す）
    //    。

    // ▼ サーバーの API「saveRecipe」を呼ぶ（送る項目は内部設計書「API入出力項目」の saveRecipe）
    try {
      const result = await ApiClient.call('saveRecipe', {
        action: 'save',
        // recipeId: #recipeId,  ← 送る値を入れる
        // draft,  ← 送る値を入れる
        // recipe,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }

  /**
   * 下書き・レシピを削除する
   * @returns {Promise<void>}
   */
  async #onDeleteDraft() {
    // 1. confirm → ApiClient.call("saveRecipe", { action: "delete", recipeId: 
    //    #recipeId })。
    // 2. #/recipes へ。

    // ▼ サーバーの API「saveRecipe」を呼ぶ（送る項目は内部設計書「API入出力項目」の saveRecipe）
    try {
      const result = await ApiClient.call('saveRecipe', {
        action: 'delete',
        // recipeId: #recipeId,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }

  /**
   * 戻る
   * @returns {Promise<void>}
   */
  async #onBack() {
    // 1. #dirty なら confirm(11.W01)。
    // 2. 戻るときは #tmpPaths を消す。

    // TODO ここに書く
  }
}
