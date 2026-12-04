<!--
  P03 SignUpView.vue — 会員登録（STEP1）
  外部設計書 Ver.1.1「02_会員登録画面設計書」（画面ID：SIGN_UP）・URL：#/signup
  内部設計書 Ver.1.12「P03」

  処理概要：ホストのアカウントと世帯を作る。身長・体重は任意、活動量・目標は「くわしい設定」に入れて最初は閉じておく。
  Google アカウントでも登録できる（そのときはメール・パスワードの欄を出さない）。
  呼ぶ API：F01 createHousehold.js
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, reactive, computed, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import AppStore, { store } from '@/services/appStore.js';  // ログイン中の人・世帯・家族
import AuthService from '@/services/authService.js';        // ログイン・会員登録
import { ApiError } from '@/services/apiClient.js';         // API のエラー
import Validator from '@/services/validator.js';            // 入力チェック
import * as goals from '@shared/goals.js';                  // 計算（画面とサーバーで同じもの）
import { todayKey } from '@shared/dateJst.js';              // 日本時間の今日
import FormField from '@/components/FormField.vue';         // 入力欄の枠（見出し・エラー）
import { text } from '@/services/messages.js';             // メッセージの文（ヒントに出す）

const { message, messageType, errors, busy, showError, clearMessage, setErrors, submit, go } = usePage();

// ---- 選べる値（画面に出す文字 → API に送る値）
const SEX_OPTIONS = [{ label: '女性', value: 'female' }, { label: '男性', value: 'male' }];
const ACTIVITY_OPTIONS = [{ label: '低い', value: 'low' }, { label: 'ふつう', value: 'normal' }, { label: '高い', value: 'high' }];
const GOAL_OPTIONS = [{ label: '体重を減らす', value: 'lose' }, { label: '維持する', value: 'keep' }, { label: '体重を増やす', value: 'gain' }];
const GOAL_WIDTH_OPTIONS = [{ label: 'ゆるめ（80〜120%）', value: 'loose' }, { label: '標準（90〜110%）', value: 'standard' }];

/** API が返す項目名 → この画面の入力欄の id（サーバーの入力チェックのエラーを、正しい欄の下に出すため） */
const FIELD_OF_API = {
  householdName: 'householdNameField',
  name: 'nameField',
  displayName: 'displayNameField',
  birthDate: 'birthYear',
  sex: 'sexSelect',
  height: 'heightField',
  weight: 'weightField',
  activityLevel: 'activitySeg',
  goal: 'goalSeg',
  goalWidth: 'goalWidthSeg',
};

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 入力欄の値。テンプレートの v-model で入力欄とつながる */
const form = reactive({
  householdNameField: '',   // 世帯名
  nameField: '',            // お名前
  displayNameField: '',     // 家族内で表示する名前
  emailField: '',           // メールアドレス
  passwordField: '',        // パスワード
  passwordConfirmField: '', // パスワード（確認）
  birthYear: '',            // 生年月日（年）
  birthMonth: '',           // 生年月日（月）
  birthDay: '',             // 生年月日（日）
  sexSelect: '',            // 性別
  heightField: '',          // 身長（cm）
  weightField: '',          // 体重（kg）
  activitySeg: 'normal',    // 普段の活動量（初期値：ふつう）
  goalSeg: 'keep',          // 目標（初期値：維持する）
  goalWidthSeg: 'loose',    // 目標の強さ（初期値：ゆるめ）
  specialCheck: false,      // 妊娠中・授乳中・食事制限がある
});

/** アカウントを作っている途中（ボタンを押せなくする） */
const signingUp = ref(false);

/** ログイン中か（Google でログインした・2回目の送信）。ログイン中はメール・パスワードの欄を出さない */
const loggedIn = computed(() => !!store.authUser);

/** 今日（"yyyy-MM-dd"） */
const today = todayKey();
const thisYear = Number(today.slice(0, 4));

/** 生年月日の select の中身（年は今年−18〜今年−120。ホストは18歳以上） */
const yearOptions = Array.from({ length: 103 }, (_, i) => thisYear - 18 - i);
const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1);
const dayOptions = computed(() => {
  const days = form.birthYear && form.birthMonth ? new Date(Number(form.birthYear), Number(form.birthMonth), 0).getDate() : 31;
  return Array.from({ length: days }, (_, i) => i + 1);
});

/** 生年月日（"yyyy-MM-dd"）。年・月・日がそろっていなければ "" */
const birthDate = computed(() => {
  if (!form.birthYear || !form.birthMonth || !form.birthDay) return '';
  return `${form.birthYear}-${String(form.birthMonth).padStart(2, '0')}-${String(form.birthDay).padStart(2, '0')}`;
});

/** 年齢（生年月日の横に出す） */
const age = computed(() => (birthDate.value ? goals.calcAge(birthDate.value, today) : null));

/** BMI が 18.5 未満か（「体重を減らす」を選べなくする） */
const bmiTooLow = ref(false);

/** 入力チェックのルール（外部設計書 02 のデータバリデーション）。ログイン中はメール・パスワードを調べない */
const schema = computed(() => {
  const rules = {
    householdNameField: { required: { id: '02.E01', vars: { 項目名: '世帯名' } } },
    nameField: { required: { id: '02.E01', vars: { 項目名: 'お名前' } } },
    displayNameField: { required: { id: '02.E01', vars: { 項目名: '家族内で表示する名前' } } },
    birthYear: { required: { id: '02.E01', vars: { 項目名: '生年月日' } }, custom: () => (birthDate.value ? null : { id: '02.E01', vars: { 項目名: '生年月日' } }) },
    sexSelect: { required: { id: '02.E01', vars: { 項目名: '性別' } } },
    heightField: range('身長（cm）', 100, 250),
    weightField: range('体重（kg）', 20, 300),
  };
  if (!loggedIn.value) {
    rules.emailField = { required: { id: '02.E01', vars: { 項目名: 'メールアドレス' } }, email: '02.E02' };
    rules.passwordField = { required: { id: '02.E01', vars: { 項目名: 'パスワード' } }, password: '02.E04' };
    rules.passwordConfirmField = {
      required: { id: '02.E01', vars: { 項目名: 'パスワード（確認）' } },
      custom: (value, values) => (value === values.passwordField ? null : '02.E05'),
    };
  }
  return rules;
});

/** 数の範囲のルール（02.E06） */
function range(label, min, max) {
  const error = { id: '02.E06', vars: { 項目名: label, 最小: min, 最大: max } };
  return { min: { n: min, ...error }, max: { n: max, ...error } };
}

// ---- 画面を開いたときの処理
onMounted(() => {
  // Google でログインした人が開き直したときも、お名前に Google の名前を入れておく
  const user = AuthService.currentUser();
  if (user?.displayName && !form.nameField) form.nameField = user.displayName.slice(0, 20);
});

// ---- ボタンを押したときの動き（関数）
/**
 * 年齢を表示する（年・月を変えたとき、その月にない日を選んでいたら消す）
 */
function onBirthChange() {
  // 1. goals.calcAge(生年月日) を横に「38歳」と出す（age で自動で出る）
  if (Number(form.birthDay) > dayOptions.value.length) form.birthDay = '';
}

/**
 * BMI の確認
 */
function onBodyChange() {
  // 1. 身長・体重が両方あれば BMI を計算し、18.5 未満なら「体重を減らす」を押せなくして 02.W01 を出す。
  const height = Number(form.heightField);
  const weight = Number(form.weightField);
  bmiTooLow.value = height > 0 && weight > 0 && weight / (height / 100) ** 2 < 18.5; // K03 bmi と同じ式
  if (bmiTooLow.value && form.goalSeg === 'lose') form.goalSeg = 'keep';
}

/**
 * 登録して次へ
 */
async function onSubmit() {
  clearMessage();
  // 1. 入力チェック。ログイン中ならメール・パスワードは調べない。エラーなら項目の下に出して終わる
  if (setErrors(Validator.validate({ ...form }, schema.value))) return;

  // 2. ログインしていなければ、メールとパスワードでアカウントを作る（確認メールも送る）
  //    Google でログインした・2回目の送信（アカウントはもうある）なら飛ばす
  if (!AuthService.currentUser()) {
    signingUp.value = true;
    try {
      await AuthService.signUp(form.emailField.trim(), form.passwordField);
    } catch (e) {
      if (e.messageId === '02.E03') setErrors({ emailField: '02.E03' });
      else if (e.messageId === '02.E04') setErrors({ passwordField: '02.E04' });
      else showError(e.messageId ?? 'E99');
      return;
    } finally {
      signingUp.value = false;
    }
  }

  // 3. 世帯とホストを作る。本人の2回目の送信なら、F01 は前と同じ世帯を返す
  //    失敗しても作ったアカウントは残る。もう一度押すと、アカウント作りを飛ばして世帯の作成だけを行う
  let result;
  try {
    result = await submit('createHousehold', {
      householdName: form.householdNameField.trim(),
      name: form.nameField.trim(),
      displayName: form.displayNameField.trim(),
      birthDate: birthDate.value,
      sex: form.sexSelect,
      height: form.heightField === '' ? null : Number(form.heightField),
      weight: form.weightField === '' ? null : Number(form.weightField),
      activityLevel: form.activitySeg,
      goal: form.goalSeg,
      goalWidth: form.goalWidthSeg,
      special: form.specialCheck ? 'restricted' : null,
    }, { showError: false });
  } catch (e) {
    showError(e.messageId ?? 'E99');
    if (e instanceof ApiError && e.fields) setErrors(toFormErrors(e.fields));
    return;
  }
  if (!result) return;

  // 4. 世帯と家族を読み直してから、家族の登録（STEP2）へ移る
  await AppStore.load(AuthService.currentUser());
  go('/member', { step: '2', id: 'new' });
}

/**
 * Google で登録する
 */
async function onGoogle() {
  clearMessage();
  // ★ loginWithGoogle() より前に await を書かない（ブラウザがポップアップを止めることがある）
  try {
    // 1. AuthService.loginWithGoogle() を呼ぶ。null（ポップアップを閉じた）なら何もしない
    const result = await AuthService.loginWithGoogle();
    if (!result) return;
    // 2. 世帯がもうあれば、登録済みの人なのでホームへ
    await AppStore.load(result.user);
    if (store.user?.householdId) {
      go('/home');
      return;
    }
    // 3. なければ、続けて世帯の情報を入れてもらう（メール・パスワードの欄は loggedIn で自動で隠れる）
    if (!form.nameField && result.user.displayName) form.nameField = result.user.displayName.slice(0, 20);
  } catch (e) {
    showError(e.messageId ?? 'E96');
  }
}

/** サーバーのエラー（API の項目名）を、この画面の入力欄の id に置きかえる */
function toFormErrors(fields) {
  const out = {};
  for (const [key, error] of Object.entries(fields)) out[FIELD_OF_API[key] ?? key] = error;
  return out;
}
</script>

<template>
  <div class="auth-layout">
    <section class="auth-brand">
      <p class="side-nav__logo"><span class="side-nav__logo-mark" />おいしん坊</p>
      <!-- No.1 stepIndicator：今のステップを緑で表示 -->
      <p class="steps">
        <span class="steps__item is-current">1 あなたの情報</span>
        <span class="steps__item">2 家族の登録</span>
        <span class="steps__item">3 完了</span>
      </p>
    </section>

    <!-- @submit.prevent：送るボタン・Enter で onSubmit を呼ぶ -->
    <form class="card stack" novalidate @submit.prevent="onSubmit">
      <!-- 画面上部のメッセージ（message が空のときは出ない） -->
      <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>

      <!-- googleButton：Google で登録。ログイン中は出さない -->
      <template v-if="!loggedIn">
        <button type="button" class="btn btn-outline btn-block" @click="onGoogle">Google で登録</button>
        <p class="or-divider">または</p>
      </template>

      <!-- No.2 householdNameField：世帯名  必須／1〜20文字 -->
      <FormField label="世帯名" for-id="householdNameField" :error="errors.householdNameField" hint="家族に表示されます">
        <input id="householdNameField" v-model="form.householdNameField" class="input" maxlength="20" placeholder="田中家">
      </FormField>

      <!-- No.3 nameField：お名前  必須／1〜20文字 -->
      <FormField label="お名前" for-id="nameField" :error="errors.nameField">
        <input id="nameField" v-model="form.nameField" class="input" maxlength="20" autocomplete="name">
      </FormField>

      <!-- No.4 displayNameField：家族内で表示する名前  必須／1〜10文字 -->
      <FormField label="家族内で表示する名前" for-id="displayNameField" :error="errors.displayNameField">
        <input id="displayNameField" v-model="form.displayNameField" class="input" maxlength="10" placeholder="ママ">
      </FormField>

      <!-- No.5〜7 メールアドレス・パスワード。ログイン中はメールアドレスを表示だけにする -->
      <template v-if="!loggedIn">
        <FormField label="メールアドレス" for-id="emailField" :error="errors.emailField">
          <input id="emailField" v-model="form.emailField" type="email" class="input" maxlength="254" autocomplete="email">
        </FormField>
        <FormField label="パスワード" for-id="passwordField" :error="errors.passwordField" hint="英字と数字を含む8文字以上">
          <input id="passwordField" v-model="form.passwordField" type="password" class="input" maxlength="64" autocomplete="new-password">
        </FormField>
        <FormField label="パスワード（確認）" for-id="passwordConfirmField" :error="errors.passwordConfirmField">
          <input id="passwordConfirmField" v-model="form.passwordConfirmField" type="password" class="input" maxlength="64" autocomplete="new-password">
        </FormField>
      </template>
      <p v-else class="muted">メールアドレス：{{ store.authUser.email }}（ログイン中）</p>

      <!-- No.8 生年月日（年・月・日）。横に年齢を出す -->
      <FormField label="生年月日" for-id="birthYear" :error="errors.birthYear">
        <div class="inline-row">
          <select id="birthYear" v-model="form.birthYear" class="input" @change="onBirthChange">
            <option value="">年</option>
            <option v-for="y in yearOptions" :key="y" :value="y">{{ y }}</option>
          </select>
          <select v-model="form.birthMonth" class="input" aria-label="月" @change="onBirthChange">
            <option value="">月</option>
            <option v-for="m in monthOptions" :key="m" :value="m">{{ m }}</option>
          </select>
          <select v-model="form.birthDay" class="input" aria-label="日">
            <option value="">日</option>
            <option v-for="d in dayOptions" :key="d" :value="d">{{ d }}</option>
          </select>
          <span v-if="age !== null" class="muted">{{ age }}歳</span>
        </div>
      </FormField>

      <!-- No.9 sexSelect：性別  必須 -->
      <FormField label="性別" for-id="sexSelect" :error="errors.sexSelect">
        <select id="sexSelect" v-model="form.sexSelect" class="input">
          <option value="">選んでください</option>
          <option v-for="o in SEX_OPTIONS" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </FormField>

      <!-- No.10・11 身長・体重（任意）。空欄なら年齢と性別の平均値で計算する -->
      <FormField label="身長（cm）" for-id="heightField" :error="errors.heightField" :hint="form.heightField === '' ? text('02.I01') : ''">
        <input id="heightField" v-model="form.heightField" type="number" step="0.1" class="input" @change="onBodyChange">
      </FormField>
      <FormField label="体重（kg）" for-id="weightField" :error="errors.weightField" :hint="form.weightField === '' ? text('02.I01') : ''">
        <input id="weightField" v-model="form.weightField" type="number" step="0.1" class="input" @change="onBodyChange">
      </FormField>

      <!-- くわしい設定（活動量・目標・目標の強さ・妊娠中など）。最初は閉じておく -->
      <details class="stack">
        <summary class="field-label">くわしい設定（活動量・目標）</summary>

        <!-- No.12 activitySeg：普段の活動量 -->
        <div class="field">
          <span class="field-label">普段の活動量</span>
          <div class="segmented">
            <label v-for="o in ACTIVITY_OPTIONS" :key="o.value"><input v-model="form.activitySeg" type="radio" :value="o.value"><span>{{ o.label }}</span></label>
          </div>
        </div>

        <!-- No.13 goalSeg：目標。BMI が 18.5 未満なら「体重を減らす」を選べない -->
        <div :class="['field', { 'has-error': errors.goalSeg }]">
          <span class="field-label">目標</span>
          <div class="segmented">
            <label v-for="o in GOAL_OPTIONS" :key="o.value">
              <input v-model="form.goalSeg" type="radio" :value="o.value" :disabled="o.value === 'lose' && bmiTooLow"><span>{{ o.label }}</span>
            </label>
          </div>
          <p v-if="bmiTooLow" class="field-hint">{{ text('02.W01') }}</p>
          <p class="field-error">{{ errors.goalSeg }}</p>
        </div>

        <!-- No.14 goalWidthSeg：目標の強さ -->
        <div class="field">
          <span class="field-label">目標の強さ</span>
          <div class="segmented">
            <label v-for="o in GOAL_WIDTH_OPTIONS" :key="o.value"><input v-model="form.goalWidthSeg" type="radio" :value="o.value"><span>{{ o.label }}</span></label>
          </div>
        </div>

        <!-- No.15 specialCheck：オンにすると目標値は参考になる（02.W02） -->
        <label class="checkbox">
          <input id="specialCheck" v-model="form.specialCheck" type="checkbox">
          妊娠中・授乳中・食事制限がある
        </label>
        <p v-if="form.specialCheck" class="field-hint">{{ text('02.W02') }}</p>
      </details>

      <!-- No.16 nextButton：次へ：家族を登録する -->
      <button type="submit" class="btn btn-primary btn-block" :disabled="busy || signingUp">次へ：家族を登録する</button>
    </form>
  </div>
</template>

<style scoped>
/* 生年月日の年・月・日や、入力欄とボタンを横に並べる */
.inline-row { display: flex; gap: var(--space-2); align-items: center; }
.inline-row .input { width: auto; flex: 1; min-width: 0; }
</style>
