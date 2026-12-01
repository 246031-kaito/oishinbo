/**
 * P04 memberEditPage.js — 家族メンバーの追加・編集（会員登録のSTEP2）
 * 外部設計書 Ver.1.1「15_家族メンバー編集画面設計書」（画面ID：MEMBER_EDIT）・URL：#/member?id=
 *
 * この画面の書き方：docs/画面の書き方.md
 * ・HTML は render() の ` ` の中に書く（今は外部設計書の項目を、見本として並べてある）。
 * ・ボタンを押したときの動きは bind() でつなぎ、そのメソッドの中に書く。
 * ・各メソッドの「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある。
 *
 * 処理概要：家族の追加・編集・削除。目標値の計算に使う情報、アレルギー・苦手な食材、給食を登録する。会員登録のステップ2も同じ画面を使う。（外部設計書：15 家族メンバー編集画面）
 * 呼ぶ API：F02 saveMember.js、F03 invite.js
 */

import BasePage from '../basePage.js';
import ApiClient from '../apiClient.js';                              // サーバーの API を呼ぶ
import AppStore from '../appStore.js';                                // ログイン中の人・世帯・家族
import Validator from '../validator.js';                              // 入力チェック
import Dialog from '../components/dialog.js';                         // 確認・トースト・シート
import PublicData from '../publicData.js';                            // 公開データ（食品など）
import * as goals from '../../shared/goals.js';                       // 計算・道具

export default class MemberEditPage extends BasePage {
  /** Router のガードで使う @type {string} */
  static access = "host";

  /** 編集する家族（追加のときは null） @type {Object | null} */
  #member = null;

  /** ?step=2 のとき @type {boolean} */
  #isStep2 = false;

  /** 卵・乳・小麦・えび・かに・そば・落花生・くるみ（初期値：特定原材料8品目） @type {Array<string>} */
  static #ALLERGENS;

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
            <!-- No.2 pageTitle：家族を編集 -->
            <h1 class="page-title">家族を編集</h1>
            <p class="page-lead"><!-- 題名の下の説明・日付をここに書く --></p>
          </div>
        </header>
        <!-- 画面上部のメッセージ（エラー・お知らせ）を出す場所 -->
        <p class="message message--error" data-message></p>
        <section class="card stack">
          <!-- No.1 backButton：‹（戻る） -->
          <button type="button" class="btn btn-outline" data-action="backButton">‹（戻る）</button>

          <!-- No.3 deleteButton：この家族を削除  編集のときだけ表示 -->
          <button type="button" class="btn btn-outline" data-action="deleteButton">この家族を削除</button>

          <!-- No.4 memberSummary：ゆい（管理メンバー）  アイコン・年齢・学年  表示するデータ：member -->
          <p class="muted" data-item="memberSummary">ゆい（管理メンバー）</p>

          <!-- No.5 displayNameField：家族内で表示する名前  ホーム・健康の変化・食事記録で家族に表示  必須／1〜10文字／世帯の中で重複しないこと -->
          <label class="field" for="displayNameField">
            <span class="field-label">家族内で表示する名前</span>
            <input type="text" id="displayNameField" name="displayNameField" class="input" maxlength="10">
            <p class="field-error" data-error-for="displayNameField"></p>
          </label>

          <!-- No.6 typeSeg：種類（ファミリー・管理メンバー）  必須／初期値：管理メンバー -->
          <div class="field">
            <span class="field-label">種類（ファミリー・管理メンバー）</span>
            <div class="segmented">
              <label><input type="radio" name="typeSeg" value="選択肢1"><span>選択肢1</span></label>
              <label><input type="radio" name="typeSeg" value="選択肢2"><span>選択肢2</span></label>
            </div>
          </div>

          <!-- No.7 inviteSwitchLink：招待リンクを送って切り替え ›  管理メンバーのとき。自分のスマホで使うようになったら -->
          <button type="button" class="btn btn-link" data-action="inviteSwitchLink">招待リンクを送って切り替え ›</button>

          <!-- No.8 birthDateSelect：生年月日（年・月・日）  横に年齢を表示。3歳未満は評価の対象外 -->
          <label class="field" for="birthDateSelect">
            <span class="field-label">生年月日（年・月・日）</span>
            <select id="birthDateSelect" name="birthDateSelect" class="input">
              <option value="">選んでください</option>
              <!-- 選択肢を書く：<option value="値">表示</option> -->
            </select>
            <p class="field-error" data-error-for="birthDateSelect"></p>
          </label>

          <!-- No.9 sexSelect：性別（女の子・男の子）  ボタンで選ぶ  必須 -->
          <label class="field" for="sexSelect">
            <span class="field-label">性別（女の子・男の子）</span>
            <select id="sexSelect" name="sexSelect" class="input">
              <option value="">選んでください</option>
              <!-- 選択肢を書く：<option value="値">表示</option> -->
            </select>
            <p class="field-error" data-error-for="sexSelect"></p>
          </label>

          <!-- No.10 heightField：身長（任意）  空欄のときは年齢と性別の平均値で計算  2〜5文字／50〜250（小数1桁まで） -->
          <label class="field" for="heightField">
            <span class="field-label">身長（任意）</span>
            <input type="number" id="heightField" name="heightField" class="input">
            <p class="field-error" data-error-for="heightField"></p>
          </label>

          <!-- No.11 weightField：体重（任意）  空欄のときは年齢と性別の平均値で計算  1〜5文字／2〜300（小数1桁まで） -->
          <label class="field" for="weightField">
            <span class="field-label">体重（任意）</span>
            <input type="number" id="weightField" name="weightField" class="input">
            <p class="field-error" data-error-for="weightField"></p>
          </label>

          <!-- No.12 detailToggle：くわしい設定（活動量：ふつう）  変更する ›  押すと活動量・目標・妊娠中などを開く -->
          <label class="checkbox">
            <input type="checkbox" id="detailToggle" name="detailToggle" class="toggle">
            くわしい設定（活動量：ふつう）  変更する ›
          </label>

          <!-- No.13 activitySeg：普段の活動量  くわしい設定の中。低い・ふつう・高い  必須／初期値：ふつう -->
          <div class="field">
            <span class="field-label">普段の活動量</span>
            <div class="segmented">
              <label><input type="radio" name="activitySeg" value="くわしい設定の中。低い"><span>くわしい設定の中。低い</span></label>
              <label><input type="radio" name="activitySeg" value="ふつう" checked><span>ふつう</span></label>
              <label><input type="radio" name="activitySeg" value="高い"><span>高い</span></label>
            </div>
          </div>

          <!-- No.14 goalSeg：目標  くわしい設定の中。18歳未満は「標準（成長期）」に固定  必須／初期値：維持する／18歳未満は選べない。BMI18.5未満は「体重を減らす」を選べない -->
          <div class="field">
            <span class="field-label">目標</span>
            <div class="segmented">
              <label><input type="radio" name="goalSeg" value="選択肢1"><span>選択肢1</span></label>
              <label><input type="radio" name="goalSeg" value="選択肢2"><span>選択肢2</span></label>
            </div>
          </div>

          <!-- No.15 specialCheck：妊娠中・授乳中・食事制限がある  くわしい設定の中  初期値：オフ -->
          <label class="checkbox">
            <input type="checkbox" id="specialCheck" name="specialCheck">
            妊娠中・授乳中・食事制限がある
          </label>

          <!-- No.16 allergenChips：アレルギー（タップして選ぶ）  特定原材料8品目＋その他  初期値：なし -->
          <button type="button" class="btn btn-outline" data-action="allergenChips">アレルギー（タップして選ぶ）</button>

          <!-- No.17 allergyExplanation：⚠ 登録した食材を使うレシピは、献立・入れ替えの候補・おすすめに出てきません。みんなのレシピで見つけたときは、レシピに注意を表示します -->
          <p class="muted" data-item="allergyExplanation">⚠ 登録した食材を使うレシピは、献立・入れ替えの候補・おすすめに出てきません。みんなのレシピで見つけたときは、レシピに注意を表示します</p>

          <!-- No.18 dislikeChips：苦手な食材  成分表の食品から選ぶ  初期値：なし／20件まで -->
          <button type="button" class="btn btn-outline" data-action="dislikeChips">苦手な食材</button>

          <!-- No.19 lunchTypeSeg：給食の種類  学校給食・保育園の給食・なし  初期値：なし -->
          <div class="field">
            <span class="field-label">給食の種類</span>
            <div class="segmented">
              <label><input type="radio" name="lunchTypeSeg" value="学校給食"><span>学校給食</span></label>
              <label><input type="radio" name="lunchTypeSeg" value="保育園の給食"><span>保育園の給食</span></label>
              <label><input type="radio" name="lunchTypeSeg" value="なし" checked><span>なし</span></label>
            </div>
          </div>

          <!-- No.20 lunchDayChips：給食がある曜日  昼食に自動で記録  初期値：なし／給食の種類が「なし」のときは選べない -->
          <button type="button" class="btn btn-outline" data-action="lunchDayChips">給食がある曜日</button>

          <!-- No.21 cancelButton：キャンセル -->
          <button type="button" class="btn btn-outline" data-action="cancelButton">キャンセル</button>

          <!-- No.22 saveButton：保存する -->
          <button type="button" class="btn btn-primary" data-action="saveButton">保存する</button>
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
    // this.on('[data-action="backButton"]', 'click', (e, el) => { /* TODO 「‹（戻る）」を押したときの動き */ });
    this.on('[data-action="deleteButton"]', 'click', (e, el) => this.#onDelete()); // この家族を削除
    this.on('[data-action="inviteSwitchLink"]', 'click', (e, el) => this.#onInviteSwitch()); // 招待リンクを送って切り替え ›
    this.on('[name="birthDateSelect"]', 'change', (e, el) => this.#onBirthChange()); // 生年月日（年・月・日）
    // this.on('[data-action="allergenChips"]', 'click', (e, el) => { /* TODO 「アレルギー（タップして選ぶ）」を押したときの動き */ });
    // this.on('[data-action="dislikeChips"]', 'click', (e, el) => { /* TODO 「苦手な食材」を押したときの動き */ });
    // this.on('[data-action="lunchDayChips"]', 'click', (e, el) => { /* TODO 「給食がある曜日」を押したときの動き */ });
    this.on('[data-action="cancelButton"]', 'click', () => { location.hash = '#/settings'; }); // キャンセル → 開く前の画面
    this.on('[data-action="saveButton"]', 'click', (e, el) => this.#onSave()); // 保存する
  }

  /**
   * 編集する家族を読む
   * @returns {Promise<void>}
   */
  async load() {
    // 1. params の id から AppStore.members を探す。"new" なら空の家族にする。

    // TODO ここで画面に出すデータを読む（終わると render() が呼ばれる）
  }

  /**
   * 年齢による表示の切り替え
   */
  #onBirthChange() {
    // 1. 18歳未満なら目標を「標準」に固定して 15.I02 を出す。
    // 2. 3歳未満なら 15.I01（評価の対象外）を出す。
    // 3. 目標値のめやすを goals.calcTargets で計算し直す（画面の確認用。保存はサーバーで計算）。

    // TODO ここに書く
  }

  /**
   * 苦手な食材の候補
   * @param {InputEvent} e
   * @returns {Promise<void>}
   */
  async #onDislikeInput(e) {
    // 1. PublicData.searchFoods で候補を出し、選んだらチップを足す（20件まで）。

    // TODO ここに書く
  }

  /**
   * 保存する
   * @returns {Promise<void>}
   */
  async #onSave() {
    // 1. Validator.validate（表示名：必須・10文字・世帯で重複なし 15.E03、生年月日：必須）。
    // 2. ApiClient.call("saveMember", { action: "create" | "update", member 
    //    })。
    // 3. #isStep2 なら #/signup/done、それ以外は 15.I03 を出して #/settings へ。

    // ▼ サーバーの API「saveMember」を呼ぶ（送る項目は内部設計書「API入出力項目」の saveMember）
    try {
      const result = await ApiClient.call('saveMember', {
        action: 'create',  // ほかに "update"
        // member,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }

  /**
   * 削除する
   * @returns {Promise<void>}
   */
  async #onDelete() {
    // 1. confirm(15.W02)。
    // 2. ApiClient.call("saveMember", { action: "delete", memberId })。
    // 3. #/settings へ。

    // ▼ サーバーの API「saveMember」を呼ぶ（送る項目は内部設計書「API入出力項目」の saveMember）
    try {
      const result = await ApiClient.call('saveMember', {
        action: 'delete',
        // memberId,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }

  /**
   * 招待リンクを送って切り替え
   * @returns {Promise<void>}
   */
  async #onInviteSwitch() {
    // 1. ApiClient.call("invite", { action: "issue", memberId })。
    // 2. 設定画面と同じく、リンク・LINEで送る・コピーを出す。

    // ▼ サーバーの API「invite」を呼ぶ（送る項目は内部設計書「API入出力項目」の invite）
    try {
      const result = await ApiClient.call('invite', {
        action: 'issue',
        // memberId,  ← 送る値を入れる
      });
      // TODO 成功したとき：result を使って画面を新しくする（書き方の 7.）
      console.log(result);
    } catch (e) {
      this.showError(e.messageId ?? 'E99'); // 失敗したとき：外部設計書のメッセージを出す
    }
  }
}
