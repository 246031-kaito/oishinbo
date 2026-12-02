<!--
  P02 PasswordResetDialog.vue — パスワード再設定・確認メールの再送（★ 見本のダイアログ）
  外部設計書 Ver.1.1「01b_パスワード再設定・確認メールの再送」（画面ID：PASSWORD_RESET）（URL なし：ログイン画面の中から開く）
  内部設計書 Ver.1.12「P02」

  処理概要：ログイン画面に重なる2種類のダイアログ。
    mode="reset"  … パスワードの再設定メールを送る
    mode="verify" … メールアドレスの確認が済んでいないとき、確認メールを再送する
  呼ぶ API：なし

  使い方（親の画面で）：
    <PasswordResetDialog v-if="dialogMode" :mode="dialogMode" :email="form.emailField" @close="dialogMode = null" />
-->
<script setup>
import { ref, reactive, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';
import AuthService from '@/services/authService.js';
import Validator from '@/services/validator.js';
import { text } from '@/services/messages.js';
import { store } from '@/services/appStore.js';
import FormField from '@/components/FormField.vue';

// ---- 親の画面から受け取る値（props）と、親に知らせること（emit）
const props = defineProps({
  /** 'reset' か 'verify' */
  mode: { type: String, required: true },
  /** ログイン画面に入っていたメールアドレス */
  email: { type: String, default: '' },
});
const emit = defineEmits(['close']);

const { message, messageType, errors, showError, showInfo, setErrors, clearMessage } = usePage();

const form = reactive({ resetEmailField: props.email });
const sending = ref(false);
/** <dialog> の要素（ref="dialogEl" でつながる） */
const dialogEl = ref(null);

// 開いたら、すぐにダイアログを出す
onMounted(() => dialogEl.value.showModal());

/** 再設定メールを送る */
async function sendReset() {
  clearMessage();
  // 1. メールアドレスをチェック
  if (setErrors(Validator.validate(form, { resetEmailField: { required: '01b.E01', email: '01b.E01' } }))) return;
  sending.value = true;
  try {
    // 2. 送る（登録がないメールアドレスでもエラーにならない）
    await AuthService.resetPassword(form.resetEmailField.trim());
    // 3. 「メールを送信しました…」を出す
    showInfo('01b.I01');
  } catch (e) {
    showError(e.messageId ?? 'E99');
  } finally {
    sending.value = false;
  }
}

/** 確認メールを再送する */
async function resendVerify() {
  clearMessage();
  sending.value = true;
  try {
    await AuthService.resendVerify();
    showInfo('01b.I01');
  } catch (e) {
    // 60秒以内なら 01b.E02
    showError(e.messageId ?? 'E99');
  } finally {
    sending.value = false;
  }
}

/** 閉じる。確認メールのときは、リンクを開いてからもう一度ログインしてもらうので、ログアウトしておく */
async function close() {
  dialogEl.value.close();
  if (props.mode === 'verify') await AuthService.logout();
  emit('close');
}
</script>

<template>
  <!-- @cancel.prevent：Esc キーで閉じたときも close() を通す -->
  <dialog ref="dialogEl" class="dialog sheet stack" @cancel.prevent="close">
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>

    <!-- ダイアログ1：パスワードの再設定 -->
    <template v-if="mode === 'reset'">
      <!-- No.1 resetTitle -->
      <h2 class="card__title">パスワードの再設定</h2>
      <!-- No.2 resetEmailField：ログイン画面の入力を初期表示 -->
      <FormField label="メールアドレス" for-id="resetEmailField" :error="errors.resetEmailField">
        <input id="resetEmailField" v-model="form.resetEmailField" type="email" class="input" maxlength="254" autocomplete="email">
      </FormField>
      <!-- No.3 sendResetButton -->
      <button type="button" class="btn btn-primary" :disabled="sending" @click="sendReset">再設定メールを送る</button>
    </template>

    <!-- ダイアログ2：メールアドレスの確認が済んでいない -->
    <template v-else>
      <!-- No.5 verifyTitle -->
      <h2 class="card__title">メールアドレスの確認が済んでいません</h2>
      <p>{{ text('01b.W01', { メールアドレス: email || store.authUser?.email || '' }) }}</p>
      <p class="muted">{{ text('01b.I02') }}</p>
      <!-- No.6 resendVerifyButton -->
      <button type="button" class="btn btn-primary" :disabled="sending" @click="resendVerify">確認メールを再送する</button>
    </template>

    <!-- No.4 closeButton -->
    <button type="button" class="btn btn-outline" @click="close">閉じる</button>
  </dialog>
</template>
