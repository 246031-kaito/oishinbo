<!--
  P01 LoginView.vue — ログイン（★ 見本の画面。ほかの画面はこれをまねして書く）
  外部設計書 Ver.1.1「01_ログイン画面設計書」（画面ID：LOGIN）・URL：#/login
  内部設計書 Ver.1.12「P01」

  処理概要：メールアドレスとパスワード、または Google アカウントでログインする。
  確認メールが済んでいないときは再送のダイアログ（P02）を出す。
  呼ぶ API：なし（ログインは AuthService が Firebase に直接たのむ）

  .vue ファイルは3つの部分でできている（書き方は「Vue の画面の書き方」ガイド）
    <script setup> … データと、ボタンを押したときの動き（JavaScript）
    <template>     … 画面の HTML。{{ }} でデータを出し、@click でボタンと動きをつなぐ
    （<style> は使わない。見た目は src/css の共通 CSS のクラスで付ける）
-->
<script setup>
// ---- 1. 使う部品を読み込む（import）
import { ref, reactive, watch } from 'vue';
import { usePage } from '@/composables/usePage.js';           // 画面の共通処理（メッセージ・エラー・画面の移動）
import AuthService from '@/services/authService.js';          // ログイン・会員登録
import Validator from '@/services/validator.js';              // 入力チェック
import FormField from '@/components/FormField.vue';           // 入力欄の枠（見出し・エラー）
import PasswordResetDialog from '@/views/PasswordResetDialog.vue'; // P02 パスワード再設定・確認メールの再送

// ---- 2. 共通処理を使えるようにする
const { message, messageType, errors, showError, setErrors, clearMessage, go, route } = usePage();

// ---- 3. 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 入力欄の値。テンプレートの v-model で入力欄とつながる */
const form = reactive({
  emailField: '',
  passwordField: '',
  keepLoginCheck: true,
});
/** ログイン中（ボタンを押せなくする） */
const loggingIn = ref(false);
/** 開いているダイアログ：null（閉じている）・'reset'（パスワード再設定）・'verify'（確認メールの再送） */
const dialogMode = ref(null);

/** 入力チェックのルール（外部設計書の「データバリデーション」） */
const schema = {
  emailField: { required: '01.E01', email: '01.E02' },
  passwordField: { required: '01.E01' },
};

// ---- 4. 画面を開いたとき・URL が変わったときの処理
// main.js が「メールアドレスの確認が済んでいない」と判断すると #/login?verify=1 に移すので、確認メールの再送を出す
watch(
  () => route.query.verify,
  (verify) => { if (verify === '1') dialogMode.value = 'verify'; },
  { immediate: true },
);

// ---- 5. ボタンを押したときの動き（関数）
/** ログインする（ログインのボタン・Enter キー） */
async function onSubmit() {
  clearMessage();
  // 1. 入力チェック。エラーがあれば入力欄の下に出して終わる
  if (setErrors(Validator.validate(form, schema))) return;
  // 2. ボタンを押せなくしてログインする
  loggingIn.value = true;
  try {
    const user = await AuthService.login(form.emailField.trim(), form.passwordField, form.keepLoginCheck);
    // 3. メールアドレスの確認が済んでいなければ、確認メールの再送を出す
    if (!user.emailVerified) dialogMode.value = 'verify';
    // 4. 成功したら main.js がホームへ移す（ここでは何もしない）
  } catch (e) {
    showError(e.messageId ?? 'E99');
  } finally {
    loggingIn.value = false;
  }
}

/** Google でログインする */
async function onGoogle() {
  clearMessage();
  // ★ loginWithGoogle() より前に await を書かない（ブラウザがポップアップを止めることがある）
  try {
    const result = await AuthService.loginWithGoogle();
    if (!result) return; // ポップアップを閉じただけ
    // 画面の移動は main.js がする（世帯があればホーム、なければ会員登録で世帯を作る）
  } catch (e) {
    showError(e.messageId ?? 'E96');
  }
}

/** パスワードを忘れた */
function onForgot() {
  dialogMode.value = 'reset';
}

/** ダイアログを閉じた */
function onDialogClose() {
  dialogMode.value = null;
  if (route.query.verify) go('/login'); // URL の ?verify=1 を消す
}
</script>

<template>
  <div class="auth-layout">
    <section class="auth-brand">
      <p class="side-nav__logo"><span class="side-nav__logo-mark" />おいしん坊</p>
      <!-- No.1 brandArea：左側のキャッチコピー -->
      <p class="auth-brand__copy">家族の毎日に、おいしい安心を。</p>
    </section>

    <!-- @submit.prevent：ログインのボタンや Enter で onSubmit を呼ぶ（.prevent で画面の読み直しを止める） -->
    <form class="card stack" novalidate @submit.prevent="onSubmit">
      <!-- 画面上部のメッセージ（message が空のときは出ない） -->
      <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>

      <!-- No.2 emailField：メールアドレス  必須／1〜254文字／メールアドレスの形式 -->
      <FormField label="メールアドレス" for-id="emailField" :error="errors.emailField">
        <input id="emailField" v-model="form.emailField" type="email" class="input" maxlength="254" autocomplete="email">
      </FormField>

      <!-- No.3 passwordField：パスワード  伏せ字  必須／8〜64文字 -->
      <FormField label="パスワード" for-id="passwordField" :error="errors.passwordField">
        <input id="passwordField" v-model="form.passwordField" type="password" class="input" maxlength="64" autocomplete="current-password">
      </FormField>

      <!-- No.4 keepLoginCheck：ログイン状態を保持 -->
      <label class="checkbox">
        <input id="keepLoginCheck" v-model="form.keepLoginCheck" type="checkbox">
        ログイン状態を保持
      </label>
      <!-- No.6 keepLoginNote -->
      <p class="muted">共有の端末ではオフにしてください</p>

      <!-- No.5 passwordResetLink：パスワード再設定ダイアログを開く -->
      <button type="button" class="btn btn-link" @click="onForgot">パスワードを忘れた</button>

      <!-- No.7 loginButton：ログイン（:disabled でログイン中は押せなくする） -->
      <button type="submit" class="btn btn-primary btn-block" :disabled="loggingIn">
        {{ loggingIn ? 'ログインしています…' : 'ログイン' }}
      </button>

      <!-- googleButton：Google で続ける（内部設計書 Ver.1.11 で追加） -->
      <p class="or-divider">または</p>
      <button type="button" class="btn btn-outline btn-block" @click="onGoogle">Google で続ける</button>

      <!-- No.8 joinButton：世帯参加画面へ -->
      <button type="button" class="btn btn-outline btn-block" @click="go('/join')">世帯参加でつづける</button>

      <!-- No.9 registerLink：会員登録画面へ（p.text-center で真ん中に置く。.stack の中のボタンは左に寄るため） -->
      <p class="text-center">
        <button type="button" class="btn btn-link" @click="go('/signup')">無料で新規登録</button>
      </p>
    </form>

    <!-- P02 のダイアログ（dialogMode が null でないときだけ出る） -->
    <PasswordResetDialog
      v-if="dialogMode"
      :mode="dialogMode"
      :email="form.emailField"
      @close="onDialogClose"
    />
  </div>
</template>
