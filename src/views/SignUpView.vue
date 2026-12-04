<!--
  P03 SignUpView.vue — 会員登録（STEP1）
  外部設計書 Ver.1.1「02_会員登録画面設計書」（画面ID：SIGN_UP）・URL：#/signup
  内部設計書 Ver.1.12「P03」

  処理概要：ホストのアカウントと世帯を作る。身長・体重は任意、活動量・目標は「くわしい設定」に入れて最初は閉じておく。Google アカウントでも登録できる（そのときはメール・パスワードの欄を出さない）。（外部設計書：02 会員登録画面）
  呼ぶ API：F01 createHousehold.js

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { reactive } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import AuthService from '@/services/authService.js';        // ログイン・会員登録
import Validator from '@/services/validator.js';            // 入力チェック
import * as goals from '@shared/goals.js';                  // 計算（画面とサーバーで同じもの）
import FormField from '@/components/FormField.vue';         // 入力欄の枠（見出し・エラー）

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, errors, busy, showError, clearMessage, setErrors, submit } = usePage();

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 入力欄の値。テンプレートの v-model で入力欄とつながる */
const form = reactive({
  householdNameField: '', // 世帯名
  nameField: '', // お名前
  displayNameField: '', // 家族内で表示する名前
  emailField: '', // メールアドレス
  passwordField: '', // パスワード
  passwordConfirmField: '', // パスワード（確認）
  ageField: '', // 年齢
  sexSelect: '', // 性別
  heightField: '', // 身長（cm）
  weightField: '', // 体重（kg）
  activitySeg: 'ふつう', // 普段の活動量
  goalSeg: '維持する', // 目標
  goalWidthSeg: 'ゆるめ（80〜120%）', // 目標の強さ
  specialCheck: false, // 妊娠中・授乳中・食事制限がある
});

/** 入力チェックのルール。外部設計書 07 のデータバリデーション（世帯名20・名前20・表示名10・メール・パスワード・生年月日・身長100〜250・体重20〜300）
 *  ↓ 外部設計書のデータバリデーションから自動で作った下書き。外部設計書と見比べて直す（書き方は validator.js の先頭） */
const schema = {
  householdNameField: { required: { id: '02.E01', vars: { 項目名: '世帯名' } } },
  nameField: { required: { id: '02.E01', vars: { 項目名: 'お名前' } } },
  displayNameField: { required: { id: '02.E01', vars: { 項目名: '家族内で表示する名前' } } },
  emailField: { required: { id: '02.E01', vars: { 項目名: 'メールアドレス' } }, email: '02.E02' },
  passwordField: { required: { id: '02.E01', vars: { 項目名: 'パスワード' } }, password: '02.E04' },
  sexSelect: { required: { id: '02.E01', vars: { 項目名: '性別' } } },
  heightField: { min: { n: 100, id: '02.E06', vars: { 項目名: '身長（cm）', 最小: 100, 最大: 250 } }, max: { n: 250, id: '02.E06', vars: { 項目名: '身長（cm）', 最小: 100, 最大: 250 } } },
  weightField: { min: { n: 20, id: '02.E06', vars: { 項目名: '体重（kg）', 最小: 20, 最大: 300 } }, max: { n: 300, id: '02.E06', vars: { 項目名: '体重（kg）', 最小: 20, 最大: 300 } } },
  activitySeg: { required: { id: '02.E01', vars: { 項目名: '普段の活動量' } } },
  goalSeg: { required: { id: '02.E01', vars: { 項目名: '目標' } } },
  goalWidthSeg: { required: { id: '02.E01', vars: { 項目名: '目標の強さ' } } },
};

// ---- ボタンを押したときの動き（関数）
/**
 * 年齢を表示する
 */
function onBirthChange() {
  // 1. goals.calcAge(生年月日) を横に「38歳」と出す。
  // TODO ここに書く
}

/**
 * BMI の確認
 */
function onBodyChange() {
  // 1. 身長・体重が両方あれば BMI を計算し、18.5 未満なら「体重を減らす」を押せなくして 02.W01 を出す。
  // TODO ここに書く
}

/**
 * 登録して次へ
 */
async function onSubmit() {
  // 1. Validator.validate(values, SCHEMA)。ログイン中ならメール・パスワードは調べない。エラーなら setErrors 
  //    して終わる。
  // 2. AuthService.currentUser がいる（Google でログインした・2回目の送信）なら飛ばす。いなければ AuthService.signUp(email, 
  //    password)（確認メールも送る）。
  // 3. submit("createHousehold", { householdName, name, displayName, birthDate, 
  //    sex, height, weight, activityLevel, goal, goalWidth, special })。本人の2回目の送信なら、
  //    F01 は前と同じ世帯を返す。
  // 4. store.load(uid) のあと #/member?step=2（家族の登録）へ移る。

  clearMessage();
  if (setErrors(Validator.validate(form, schema))) return; // 入力チェック。エラーがあれば入力欄の下に出して終わる
  // ▼ サーバーの API「createHousehold」を呼ぶ（送る項目は内部設計書「API入出力項目」の createHousehold）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('createHousehold', {
    // householdName: form.householdNameField,  ← API入出力項目で値の形を確かめて // を外す
    // name: form.nameField,  ← API入出力項目で値の形を確かめて // を外す
    // displayName: form.displayNameField,  ← API入出力項目で値の形を確かめて // を外す
    // birthDate: ,  ← 送る値を入れる
    // sex: form.sexSelect,  ← API入出力項目で値の形を確かめて // を外す
    // height: form.heightField,  ← API入出力項目で値の形を確かめて // を外す
    // weight: form.weightField,  ← API入出力項目で値の形を確かめて // を外す
    // activityLevel: ,  ← 送る値を入れる
    // goal: form.goalSeg,  ← API入出力項目で値の形を確かめて // を外す
    // goalWidth: form.goalWidthSeg,  ← API入出力項目で値の形を確かめて // を外す
    // special: form.specialCheck,  ← API入出力項目で値の形を確かめて // を外す
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/**
 * Google で登録する
 */
async function onGoogle() {
  // 1. AuthService.loginWithGoogle() を呼ぶ。null（ポップアップを閉じた）なら何もしない。
  // 2. store.load(uid) で世帯がもうあれば、登録済みの人なので #/home へ移す。
  // 3. なければ画面を描き直し（メール・パスワードの欄を隠す）、世帯の情報の入力を続けてもらう。onSubmit は signUp を飛ばして createHousehold 
  //    だけを呼ぶ。

  // ★ loginWithGoogle() より前に await を書かない（ブラウザがポップアップを止めることがある）
  try {
    const result = await AuthService.loginWithGoogle();
    if (!result) return; // ポップアップを閉じただけ
    // TODO 2. と 3. をここに書く
  } catch (e) {
    showError(e.messageId ?? 'E96');
  }
}
</script>

<template>
  <!--
    表示の決まり（内部設計書の render の処理内容）：
      1. 生年月日は年・月・日の select（年は今年−120〜今年−18）。
      2. くわしい設定（活動量・目標・目標の強さ・妊娠中など）は &lt;details&gt; で閉じておく。
      3. 一番上に「Google で登録」ボタン（googleButton）を置く。ログイン中（Google でログインした・2回目の送信）は、メール・パスワードの欄を出さず、メールアドレスは表示だけにし、お名前に Google の名前（user.displayName）を初期値で入れる。
    「再表示する」は書かなくてよい（データを変えると、自動で表示が変わる）
  -->
  <div class="auth-layout">
    <section class="auth-brand">
      <p class="side-nav__logo"><span class="side-nav__logo-mark" />おいしん坊</p>
      <!-- No.1 stepIndicator：STEP 1 OF 3  あなたの情報・家族の登録・完了  左側。今のステップを緑で表示 -->
      <p class="steps">STEP 1 OF 3  あなたの情報・家族の登録・完了</p>
    </section>
    <!-- @submit.prevent：送るボタン・Enter で onSubmit を呼ぶ（.prevent で画面の読み直しを止める） -->
    <form class="card stack" novalidate @submit.prevent="onSubmit">
      <!-- 画面上部のメッセージ（message が空のときは出ない） -->
      <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
      <!-- googleButton：Google で登録（内部設計書 Ver.1.11 で追加）。Google でログインしたら、下のメールアドレス・パスワードの欄を隠す（v-if） -->
      <button type="button" class="btn btn-outline btn-block" @click="onGoogle">Google で登録</button>
      <p class="or-divider">または</p>

      <!-- No.2 householdNameField：世帯名  家族に表示される  必須／1〜20文字 -->
      <FormField label="世帯名" for-id="householdNameField" :error="errors.householdNameField">
        <input id="householdNameField" v-model="form.householdNameField" class="input" maxlength="20">
      </FormField>

      <!-- No.3 nameField：お名前  本人の氏名  必須／1〜20文字 -->
      <FormField label="お名前" for-id="nameField" :error="errors.nameField">
        <input id="nameField" v-model="form.nameField" class="input" maxlength="20">
      </FormField>

      <!-- No.4 displayNameField：家族内で表示する名前  例：ママ  必須／1〜10文字 -->
      <FormField label="家族内で表示する名前" for-id="displayNameField" :error="errors.displayNameField">
        <input id="displayNameField" v-model="form.displayNameField" class="input" maxlength="10" placeholder="ママ">
      </FormField>

      <!-- No.5 emailField：メールアドレス  必須／1〜254文字／メールアドレスの形式であること -->
      <FormField label="メールアドレス" for-id="emailField" :error="errors.emailField">
        <input id="emailField" v-model="form.emailField" type="email" class="input" maxlength="254" autocomplete="email">
      </FormField>

      <!-- No.6 passwordField：パスワード  英字と数字を含む8文字以上  必須／8〜64文字／英字と数字を両方含むこと -->
      <FormField label="パスワード" for-id="passwordField" :error="errors.passwordField">
        <input id="passwordField" v-model="form.passwordField" type="password" class="input" maxlength="64" autocomplete="new-password">
      </FormField>

      <!-- No.7 passwordConfirmField：パスワード（確認） -->
      <FormField label="パスワード（確認）" for-id="passwordConfirmField" :error="errors.passwordConfirmField">
        <input id="passwordConfirmField" v-model="form.passwordConfirmField" type="password" class="input" autocomplete="new-password">
      </FormField>

      <!-- No.8 ageField：年齢 -->
      <FormField label="年齢" for-id="ageField" :error="errors.ageField">
        <input id="ageField" v-model="form.ageField" type="number" class="input" @change="onBirthChange">
      </FormField>

      <!-- No.9 sexSelect：性別  プルダウン  必須 -->
      <FormField label="性別" for-id="sexSelect" :error="errors.sexSelect">
        <select id="sexSelect" v-model="form.sexSelect" class="input">
          <option value="">選んでください</option>
          <option value="女の子">女の子</option>
          <option value="男の子">男の子</option>
        </select>
      </FormField>

      <!-- No.10 heightField：身長（cm）  2〜5文字／入力したときは100〜250（小数1桁まで） -->
      <FormField label="身長（cm）" for-id="heightField" :error="errors.heightField">
        <input id="heightField" v-model="form.heightField" type="number" class="input" @change="onBodyChange">
      </FormField>

      <!-- No.11 weightField：体重（kg）  2〜5文字／入力したときは20〜300（小数1桁まで） -->
      <FormField label="体重（kg）" for-id="weightField" :error="errors.weightField">
        <input id="weightField" v-model="form.weightField" type="number" class="input" @change="onBodyChange">
      </FormField>

      <!-- No.12 activitySeg：普段の活動量  低い・ふつう・高い  必須／初期値：ふつう -->
      <div class="field">
        <span class="field-label">普段の活動量</span>
        <div class="segmented">
          <label><input v-model="form.activitySeg" type="radio" value="低い"><span>低い</span></label>
          <label><input v-model="form.activitySeg" type="radio" value="ふつう"><span>ふつう</span></label>
          <label><input v-model="form.activitySeg" type="radio" value="高い"><span>高い</span></label>
        </div>
      </div>

      <!-- No.13 goalSeg：目標  体重を減らす・維持する・体重を増やす  必須／初期値：維持する／BMIが18.5未満なら「体重を減らす」を選べない -->
      <div class="field">
        <span class="field-label">目標</span>
        <div class="segmented">
          <label><input v-model="form.goalSeg" type="radio" value="体重を減らす"><span>体重を減らす</span></label>
          <label><input v-model="form.goalSeg" type="radio" value="維持する"><span>維持する</span></label>
          <label><input v-model="form.goalSeg" type="radio" value="体重を増やす"><span>体重を増やす</span></label>
        </div>
      </div>

      <!-- No.14 goalWidthSeg：目標の強さ  ゆるめ（80〜120%）・標準（90〜110%）  必須／初期値：ゆるめ -->
      <div class="field">
        <span class="field-label">目標の強さ</span>
        <div class="segmented">
          <label><input v-model="form.goalWidthSeg" type="radio" value="ゆるめ（80〜120%）"><span>ゆるめ（80〜120%）</span></label>
          <label><input v-model="form.goalWidthSeg" type="radio" value="標準（90〜110%）"><span>標準（90〜110%）</span></label>
        </div>
      </div>

      <!-- No.15 specialCheck：妊娠中・授乳中・食事制限がある  オンにすると目標値は参考になる  初期値：オフ -->
      <label class="checkbox">
        <input id="specialCheck" v-model="form.specialCheck" type="checkbox">
        妊娠中・授乳中・食事制限がある
      </label>

      <!-- No.16 nextButton：次へ：家族を登録する -->
      <button type="submit" class="btn btn-primary btn-block" :disabled="busy">次へ：家族を登録する</button>
    </form>
  </div>
</template>
