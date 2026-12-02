<!--
  P04 MemberEditView.vue — 家族メンバーの追加・編集（会員登録のSTEP2）
  外部設計書 Ver.1.1「15_家族メンバー編集画面設計書」（画面ID：MEMBER_EDIT）・URL：#/member?id=
  内部設計書 Ver.1.12「P04」

  処理概要：家族の追加・編集・削除。目標値の計算に使う情報、アレルギー・苦手な食材、給食を登録する。会員登録のステップ2も同じ画面を使う。（外部設計書：15 家族メンバー編集画面）
  呼ぶ API：F02 saveMember.js、F03 invite.js

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, reactive, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import Validator from '@/services/validator.js';            // 入力チェック
import PublicData from '@/services/publicData.js';          // 公開データ（食品など）
import * as goals from '@shared/goals.js';                  // 計算（画面とサーバーで同じもの）
import FormField from '@/components/FormField.vue';         // 入力欄の枠（見出し・エラー）

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, errors, busy, submit, go, params } = usePage();

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 入力欄の値。テンプレートの v-model で入力欄とつながる */
const form = reactive({
  displayNameField: '', // 家族内で表示する名前
  typeSeg: '管理メンバー', // 種類（ファミリー・管理メンバー）
  birthDateSelect: '', // 生年月日（年・月・日）
  sexSelect: '', // 性別（女の子・男の子）
  heightField: '', // 身長（任意）
  weightField: '', // 体重（任意）
  detailToggle: false, // くわしい設定（活動量：ふつう）  変更する ›
  activitySeg: 'ふつう', // 普段の活動量
  goalSeg: '維持する', // 目標
  specialCheck: false, // 妊娠中・授乳中・食事制限がある
  lunchTypeSeg: 'なし', // 給食の種類
});

/** 編集する家族（追加のときは null） @type {Object | null} */
const member = ref(null);

/** ?step=2 のとき @type {boolean} */
const isStep2 = ref(false);

/** 卵・乳・小麦・えび・かに・そば・落花生・くるみ（初期値：特定原材料8品目） @type {Array<string>} */
const ALLERGENS = null;

// ---- 画面を開いたときの処理
onMounted(async () => {
  // 1. params の id から store.members を探す。"new" なら空の家族にする。
  // TODO ここで画面に出すデータを読む（読んだら ref の .value に入れると、表示が変わる）
});

// ---- ボタンを押したときの動き（関数）
/**
 * 年齢による表示の切り替え
 */
function onBirthChange() {
  // 1. 18歳未満なら目標を「標準」に固定して 15.I02 を出す。
  // 2. 3歳未満なら 15.I01（評価の対象外）を出す。
  // 3. 目標値のめやすを goals.calcTargets で計算し直す（画面の確認用。保存はサーバーで計算）。
  // TODO ここに書く
}

/**
 * 苦手な食材の候補
 */
async function onDislikeInput() {
  // 1. PublicData.searchFoods で候補を出し、選んだらチップを足す（20件まで）。
  // TODO ここに書く
}

/**
 * 保存する
 */
async function onSave() {
  // 1. Validator.validate（家族内で表示する名前（displayName）：必須・10文字・世帯で重複なし 15.E03、生年月日：必須）。
  // 2. submit("saveMember", { action: "create" | "update", memberId, member 
  //    })。
  // 3. isStep2 なら #/signup/done、それ以外は 15.I03 を出して #/settings へ。

  // ▼ サーバーの API「saveMember」を呼ぶ（送る項目は内部設計書「API入出力項目」の saveMember）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('saveMember', {
    action: 'create',  // ほかに "update"
    // memberId: ,  ← 送る値を入れる
    // member: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/**
 * 削除する
 */
async function onDelete() {
  // 1. confirm(15.W02)。
  // 2. submit("saveMember", { action: "delete", memberId })。
  // 3. #/settings へ。

  // ▼ サーバーの API「saveMember」を呼ぶ（送る項目は内部設計書「API入出力項目」の saveMember）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('saveMember', {
    action: 'delete',
    // memberId: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/**
 * 招待リンクを送って切り替え
 */
async function onInviteSwitch() {
  // 1. submit("invite", { action: "issue", memberId })。
  // 2. 設定画面と同じく、リンク・LINEで送る・コピーを出す。

  // ▼ サーバーの API「invite」を呼ぶ（送る項目は内部設計書「API入出力項目」の invite）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('invite', {
    action: 'issue',
    // memberId: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <!-- No.2 pageTitle：家族を編集 -->
        <h1 class="page-title">家族を編集</h1>
        <!-- 題名の下の説明・日付をここに書く。例：<p class="page-lead">{{ today }}</p> -->
      </div>
    </header>
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.1 backButton：‹（戻る） -->
      <!-- TODO 「‹（戻る）」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">‹（戻る）</button>

      <!-- No.3 deleteButton：この家族を削除  編集のときだけ表示 -->
      <button type="button" class="btn btn-outline" :disabled="busy" @click="onDelete">この家族を削除</button>

      <!-- No.4 memberSummary：ゆい（管理メンバー）  アイコン・年齢・学年  表示するデータ：member -->
      <p class="muted">ゆい（管理メンバー）</p>

      <!-- No.5 displayNameField：家族内で表示する名前  ホーム・健康の変化・食事記録で家族に表示  必須／1〜10文字／世帯の中で重複しないこと -->
      <FormField label="家族内で表示する名前" for-id="displayNameField" :error="errors.displayNameField">
        <input id="displayNameField" v-model="form.displayNameField" class="input" maxlength="10">
      </FormField>

      <!-- No.6 typeSeg：種類（ファミリー・管理メンバー）  必須／初期値：管理メンバー -->
      <div class="field">
        <span class="field-label">種類</span>
        <div class="segmented">
          <label><input v-model="form.typeSeg" type="radio" value="ファミリー"><span>ファミリー</span></label>
          <label><input v-model="form.typeSeg" type="radio" value="管理メンバー"><span>管理メンバー</span></label>
        </div>
      </div>

      <!-- No.7 inviteSwitchLink：招待リンクを送って切り替え ›  管理メンバーのとき。自分のスマホで使うようになったら -->
      <button type="button" class="btn btn-link" :disabled="busy" @click="onInviteSwitch">招待リンクを送って切り替え ›</button>

      <!-- No.8 birthDateSelect：生年月日（年・月・日）  横に年齢を表示。3歳未満は評価の対象外 -->
      <FormField label="生年月日" for-id="birthDateSelect" :error="errors.birthDateSelect">
        <select id="birthDateSelect" v-model="form.birthDateSelect" class="input" @change="onBirthChange">
          <option value="">選んでください</option>
          <option value="年">年</option>
          <option value="月">月</option>
          <option value="日">日</option>
        </select>
      </FormField>

      <!-- No.9 sexSelect：性別（女の子・男の子）  ボタンで選ぶ  必須 -->
      <FormField label="性別" for-id="sexSelect" :error="errors.sexSelect">
        <select id="sexSelect" v-model="form.sexSelect" class="input">
          <option value="">選んでください</option>
          <option value="女の子">女の子</option>
          <option value="男の子">男の子</option>
        </select>
      </FormField>

      <!-- No.10 heightField：身長（任意）  空欄のときは年齢と性別の平均値で計算  必須（3歳以上）／2〜5文字／50〜250（小数1桁まで） -->
      <FormField label="身長（任意）" for-id="heightField" :error="errors.heightField">
        <input id="heightField" v-model="form.heightField" type="number" class="input">
      </FormField>

      <!-- No.11 weightField：体重（任意）  空欄のときは年齢と性別の平均値で計算  必須（3歳以上）／1〜5文字／2〜300（小数1桁まで） -->
      <FormField label="体重（任意）" for-id="weightField" :error="errors.weightField">
        <input id="weightField" v-model="form.weightField" type="number" class="input">
      </FormField>

      <!-- No.12 detailToggle：くわしい設定（活動量：ふつう）  変更する ›  押すと活動量・目標・妊娠中などを開く -->
      <label class="checkbox">
        <input id="detailToggle" v-model="form.detailToggle" type="checkbox" class="toggle">
        くわしい設定（活動量：ふつう）  変更する ›
      </label>

      <!-- No.13 activitySeg：普段の活動量  くわしい設定の中。低い・ふつう・高い  必須／初期値：ふつう -->
      <div class="field">
        <span class="field-label">普段の活動量</span>
        <div class="segmented">
          <label><input v-model="form.activitySeg" type="radio" value="低い"><span>低い</span></label>
          <label><input v-model="form.activitySeg" type="radio" value="ふつう"><span>ふつう</span></label>
          <label><input v-model="form.activitySeg" type="radio" value="高い"><span>高い</span></label>
        </div>
      </div>

      <!-- No.14 goalSeg：目標  くわしい設定の中。18歳未満は「標準（成長期）」に固定  必須／初期値：維持する／18歳未満は選べない。BMI18.5未満は「体重を減らす」を選べない -->
      <div class="field">
        <span class="field-label">目標</span>
        <div class="segmented">
          <label><input v-model="form.goalSeg" type="radio" value="体重を減らす"><span>体重を減らす</span></label>
          <label><input v-model="form.goalSeg" type="radio" value="維持する"><span>維持する</span></label>
          <label><input v-model="form.goalSeg" type="radio" value="体重を増やす"><span>体重を増やす</span></label>
        </div>
      </div>

      <!-- No.15 specialCheck：妊娠中・授乳中・食事制限がある  くわしい設定の中  初期値：オフ -->
      <label class="checkbox">
        <input id="specialCheck" v-model="form.specialCheck" type="checkbox">
        妊娠中・授乳中・食事制限がある
      </label>

      <!-- No.16 allergenChips：アレルギー（タップして選ぶ）  特定原材料8品目＋その他  初期値：なし -->
      <!-- TODO 「アレルギー（タップして選ぶ）」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">アレルギー（タップして選ぶ）</button>

      <!-- No.17 allergyExplanation：⚠ 登録した食材を使うレシピは、献立・入れ替えの候補・おすすめに出てきません。みんなのレシピで見つけたときは、レシピに注意を表示します -->
      <p class="muted">⚠ 登録した食材を使うレシピは、献立・入れ替えの候補・おすすめに出てきません。みんなのレシピで見つけたときは、レシピに注意を表示します</p>

      <!-- No.18 dislikeChips：苦手な食材  成分表の食品から選ぶ  初期値：なし／20件まで -->
      <!-- TODO 「苦手な食材」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">苦手な食材</button>

      <!-- No.19 lunchTypeSeg：給食の種類  学校給食・保育園の給食・なし  初期値：なし -->
      <div class="field">
        <span class="field-label">給食の種類</span>
        <div class="segmented">
          <label><input v-model="form.lunchTypeSeg" type="radio" value="学校給食"><span>学校給食</span></label>
          <label><input v-model="form.lunchTypeSeg" type="radio" value="保育園の給食"><span>保育園の給食</span></label>
          <label><input v-model="form.lunchTypeSeg" type="radio" value="なし"><span>なし</span></label>
        </div>
      </div>

      <!-- No.20 lunchDayChips：給食がある曜日  昼食に自動で記録  初期値：なし／給食の種類が「なし」のときは選べない -->
      <!-- TODO 「給食がある曜日」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">給食がある曜日</button>

      <!-- No.21 cancelButton：キャンセル -->
      <button type="button" class="btn btn-outline" @click="go('/settings')">キャンセル</button>

      <!-- No.22 saveButton：保存する -->
      <button type="button" class="btn btn-primary" :disabled="busy" @click="onSave">保存する</button>
    </section>
  </div>
</template>
