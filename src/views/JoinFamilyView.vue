<!--
  P06 JoinFamilyView.vue — 世帯への参加
  外部設計書 Ver.1.1「03_世帯参加画面設計書」（画面ID：JOIN_FAMILY）・URL：#/join?c=
  内部設計書 Ver.1.12「P06」

  処理概要：ホストから送られた招待リンク（#/join?c=コード）を開き、ファミリーアカウントとして世帯に参加する。Google アカウントでも参加できる。（外部設計書：03 世帯参加画面）
  呼ぶ API：F03 invite.js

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
import AuthService from '@/services/authService.js';        // ログイン・会員登録
import Validator from '@/services/validator.js';            // 入力チェック
import FormField from '@/components/FormField.vue';         // 入力欄の枠（見出し・エラー）

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, errors, busy, showError, clearMessage, setErrors, submit, go, params } = usePage();

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 入力欄の値。テンプレートの v-model で入力欄とつながる */
const form = reactive({
  nameField: '', // お名前
  displayNameField: '', // 家族内で表示する名前
  emailField: '', // メールアドレス
  passwordField: '', // パスワード
});

/** URL のコード @type {string} */
const code = ref(null);

/** { householdName, displayName } @type {Object} */
const invite = ref(null);

/** 入力チェックのルール
 *  ↓ 外部設計書のデータバリデーションから自動で作った下書き。外部設計書と見比べて直す（書き方は validator.js の先頭） */
const schema = {
  // nameField：必須。合うメッセージ ID を外部設計書で確かめて書く
  displayNameField: { required: '03.E06' },
  // emailField：必須。合うメッセージ ID を外部設計書で確かめて書く
  // passwordField：必須。合うメッセージ ID を外部設計書で確かめて書く
};

// ---- 画面を開いたときの処理
onMounted(async () => {
  // 1. params.get("c") を code にする。なければ 03.E02。
  // 2. submit("invite", { action: "verify", code }, { public: true })。
  // 3. 世帯名と、ホストが登録した表示名を invite に入れる。
  // TODO ここで画面に出すデータを読む（読んだら ref の .value に入れると、表示が変わる）
});

// ---- ボタンを押したときの動き（関数）
/**
 * 参加する
 */
async function onSubmit() {
  // 1. Validator.validate（名前・表示名、ログイン中でなければメール・パスワードも）。
  // 2. AuthService.currentUser がいる（Google でログインした・2回目の送信）なら飛ばす。いなければ AuthService.signUp(email, 
  //    password)。
  // 3. submit("invite", { action: "join", code, name, displayName })（メール確認の前でも呼べる。
  //    同じ人の2回目は、F03 が成功として同じ結果を返す）。
  // 4. 03.I01 を出す。パスワードで登録した人は、確認メールを送ったことを伝えて #/login?verify=1 へ（確認が済んだらログインして 
  //    #/home）。Google の人は確認メールが要らないので #/home へ。

  clearMessage();
  if (setErrors(Validator.validate(form, schema))) return; // 入力チェック。エラーがあれば入力欄の下に出して終わる
  // ▼ サーバーの API「invite」を呼ぶ（送る項目は内部設計書「API入出力項目」の invite）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('invite', {
    action: 'join',
    // code: ,  ← 送る値を入れる
    // name: form.nameField,  ← API入出力項目で値の形を確かめて // を外す
    // displayName: form.displayNameField,  ← API入出力項目で値の形を確かめて // を外す
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/**
 * Google で参加する
 */
async function onGoogle() {
  // 1. AuthService.loginWithGoogle() を呼ぶ。null（ポップアップを閉じた）なら何もしない。
  // 2. store.load(uid) で世帯がもうあれば 03.E05（すでに世帯に入っている）を出す。
  // 3. なければ画面を描き直し（メール・パスワードの欄を隠し、名前に Google の名前を初期値で入れる）、表示名を入れて「参加する」を押してもらう（onSubmit 
  //    は signUp を飛ばす）。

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
  <div class="auth-layout">
    <section class="auth-brand">
      <p class="side-nav__logo"><span class="side-nav__logo-mark" />おいしん坊</p>
      <!-- No.1 brandArea：家族の食卓に参加しよう。  左側 -->
      <p class="auth-brand__copy">家族の食卓に参加しよう。</p>
    </section>
    <!-- @submit.prevent：送るボタン・Enter で onSubmit を呼ぶ（.prevent で画面の読み直しを止める） -->
    <form class="card stack" novalidate @submit.prevent="onSubmit">
      <!-- 画面上部のメッセージ（message が空のときは出ない） -->
      <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
      <!-- googleButton：Google で参加（内部設計書 Ver.1.11 で追加）。Google でログインしたら、下のメールアドレス・パスワードの欄を隠す（v-if） -->
      <button type="button" class="btn btn-outline btn-block" @click="onGoogle">Google で参加</button>
      <p class="or-divider">または</p>

      <!-- No.2 inviteLinkNotice：✓ 招待リンクから開いたので、田中家への参加コードは入力済みです  リンクのコードから世帯名を表示  表示するデータ：invite.code -->
      <p class="message message--warn">✓ 招待リンクから開いたので、田中家への参加コードは入力済みです</p>

      <!-- No.3 nameField：お名前  本人の氏名  必須／1〜20文字 -->
      <FormField label="お名前" for-id="nameField" :error="errors.nameField">
        <input id="nameField" v-model="form.nameField" class="input" maxlength="20">
      </FormField>

      <!-- No.4 displayNameField：家族内で表示する名前  ホストが登録した名前が入っている（変更できる）  必須／1〜10文字／初期値：ホストが登録した名前／世帯の中で重複しないこと -->
      <FormField label="家族内で表示する名前" for-id="displayNameField" :error="errors.displayNameField">
        <input id="displayNameField" v-model="form.displayNameField" class="input" maxlength="10">
      </FormField>

      <!-- No.5 emailField：メールアドレス  必須／1〜254文字／メールアドレスの形式であること -->
      <FormField label="メールアドレス" for-id="emailField" :error="errors.emailField">
        <input id="emailField" v-model="form.emailField" type="email" class="input" maxlength="254" autocomplete="email">
      </FormField>

      <!-- No.6 passwordField：パスワード  必須／8〜64文字／英字と数字を両方含むこと -->
      <FormField label="パスワード" for-id="passwordField" :error="errors.passwordField">
        <input id="passwordField" v-model="form.passwordField" type="password" class="input" maxlength="64" autocomplete="new-password">
      </FormField>

      <!-- No.7 joinButton：参加する  コードを確認した後、世帯名を表示 -->
      <button type="submit" class="btn btn-primary btn-block" :disabled="busy">参加する</button>

      <!-- No.8 helpText：コードがわからない場合は、世帯の管理者に確認してください -->
      <p class="muted">コードがわからない場合は、世帯の管理者に確認してください</p>

      <!-- No.9 backLink：ログインに戻る -->
      <button type="button" class="btn btn-link" @click="go('/login')">ログインに戻る</button>
    </form>
  </div>
</template>
