/**
 * P11 cookedSheet.js — 「作った」の記録
 * 外部設計書 Ver.1.1「08_「作った」の記録画面設計書」（画面ID：COOKED）（URL なし：ほかの画面の中から開く）
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：作った料理について、食事の区分と、食べた人と量を選んで記録する（スマホはシート）。ファミリーは自分の分だけ。（外部設計書：08 「作った」の記録画面）
 * 呼ぶ API：F06 recordMeal.js
 */

import BasePage from '../basePage.js';
import ApiClient from '../apiClient.js';                              // サーバーの API を呼ぶ
import AppStore from '../appStore.js';                                // ログイン中の人・世帯・家族
import Dialog from '../components/dialog.js';                         // 確認・トースト・シート
import * as dateJst from '../../shared/dateJst.js';                   // 計算・道具
import * as nutrition from '../../shared/nutrition.js';               // 計算・道具

export default class CookedSheet extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "member";

  /** 子ども量・少なめ・普通・多め（初期値：{ child: 0.5, less: 0.7, normal: 1.0, more: 1.3 }） @type {Object} */
  static #RATIO;

  /** { memberId, ate, ratio } @type {Array<Object>} */
  #rows = [];

  /**
   * シートを開く
   * @param {Object} recipe
   */
  static open(recipe) {
    // 1. 食事の区分の初期値は dateJst.mealTypeByTime()（〜10時朝食・〜15時昼食・それ以降夕食）。
    // 2. 量の初期値は年齢（3〜5歳 子ども量、6〜11歳 少なめ、12歳以上 普通）。
    // 3. ファミリーは自分の行だけ出す。

    // ▼ ここに画面の HTML を書く（書き方の 2.〜5.）。外部設計書の項目を見本として並べてある
    //   データを入れるところは ${ }、人が入力した文字は必ずエスケープする（書き方の 3.）
    const html = `
      <div class="stack">
        <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
        <p class="message message--error" data-message></p>
        <div class="stack">
          <!-- No.1 backButton：‹（戻る）  レシピ詳細へ -->
          <button type="button" class="btn btn-outline" data-action="backButton">‹（戻る）</button>

          <!-- No.3 hintBanner：年齢に合わせた量を入れています -->
          <p class="muted" data-item="hintBanner">年齢に合わせた量を入れています</p>

          <!-- No.4 mealTypeSeg：朝食・昼食・夕食・間食  必須  必須／初期値：時刻から判定（〜10時：朝食、〜15時：昼食、それ以降：夕食） -->
          <div class="field">
            <span class="field-label">朝食・昼食・夕食・間食</span>
            <div class="segmented">
              <label><input type="radio" name="mealTypeSeg" value="選択肢1"><span>選択肢1</span></label>
              <label><input type="radio" name="mealTypeSeg" value="選択肢2"><span>選択肢2</span></label>
            </div>
          </div>

          <!-- No.5 memberRow：食べた人  アイコン・名前（学年・年齢）  表示するデータ：meal.memberId -->
          <!-- ↓ くり返し：データの数だけ並べる（書き方の 5.）。今は見本を1つだけ置いている -->
          <div class="list" data-item="memberRow">
            <div class="list-row">食べた人</div>
          </div>

          <!-- No.6 ateToggle：食べた  オフの人は記録しない  必須／初期値：夕食を家で食べる人はオン／1人以上オン -->
          <label class="checkbox">
            <input type="checkbox" id="ateToggle" name="ateToggle" class="toggle">
            食べた
          </label>

          <!-- No.7 portionSelect：子ども量・少なめ・普通・多め（プルダウン）  0.5倍・0.7倍・1.0倍・1.3倍 -->
          <label class="field" for="portionSelect">
            <span class="field-label">子ども量・少なめ・普通・多め（プルダウン）</span>
            <select id="portionSelect" name="portionSelect" class="input">
              <option value="">選んでください</option>
              <option value="0.5倍">0.5倍</option>
              <option value="0.7倍">0.7倍</option>
              <option value="1.0倍">1.0倍</option>
              <option value="1.3倍">1.3倍</option>
            </select>
            <p class="field-error" data-error-for="portionSelect"></p>
          </label>

          <!-- No.8 noteBanner：✦ 記録すると、みんなの栄養の目安を更新できます -->
          <p class="muted" data-item="noteBanner">✦ 記録すると、みんなの栄養の目安を更新できます</p>

          <!-- No.9 recordButton：記録する -->
          <button type="button" class="btn btn-primary" data-action="recordButton">記録する</button>
        </div>
      </div>
    `;
    // TODO html を Dialog.sheet(html) で出し、ボタンに動きをつなぐ（書き方の 9.）
    console.log(html);
  }

  /**
   * 記録する
   * @returns {Promise<void>}
   */
  async #onRecord() {
    // 1. 区分なし → 08.E01、食べた人0人 → 08.E02。
    // 2. 同じ人・同じ食事の記録があれば confirm(08.W01)。
    // 3. ApiClient.call("recordMeal", { action: "cooked", recipeId, mealType, 
    //    date, eaters })。
    // 4. 08.I01 を出して #/nutrition へ。

    // ▼ サーバーの API「recordMeal」を呼ぶ（送る項目は内部設計書「API入出力項目」の recordMeal）
    try {
      const result = await ApiClient.call('recordMeal', {
        action: 'cooked',
        // recipeId,  ← 送る値を入れる
        // mealType,  ← 送る値を入れる
        // date,  ← 送る値を入れる
        // eaters,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }
}
