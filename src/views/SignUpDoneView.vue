<!--
  P05 SignUpDoneView.vue — 会員登録の完了（STEP3）
  外部設計書 Ver.1.1「02b_会員登録の完了画面」（画面ID：SIGN_UP_DONE）・URL：#/signup/done
  内部設計書 Ver.1.12「P05」

  処理概要：登録した家族を確認し、家族を招待するかホームへ進む。
  呼ぶ API：なし
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, computed } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・画面の移動）
import AppStore, { store } from '@/services/appStore.js';  // ログイン中の人・世帯・家族
import AuthService from '@/services/authService.js';        // 確認メールの再送・確認できたかの読み直し
import { text } from '@/services/messages.js';             // メッセージの文

const { message, messageType, showError, showInfo, clearMessage, go } = usePage();

/** 種類の表示名 */
const TYPE_LABEL = { host: 'ホスト', family: 'ファミリー', managed: '管理メンバー' };

/** 確かめている途中（ボタンを押せなくする） */
const checking = ref(false);

/** メールアドレスの確認が済んだか（Google で登録した人は最初から true） */
const verified = computed(() => store.authUser?.emailVerified === true);

/** 登録した家族（ホストを先頭に） */
const memberList = computed(() => [...store.members].sort((a, b) => (a.type === 'host' ? -1 : b.type === 'host' ? 1 : 0)));

// ---- ボタンを押したときの動き（関数）
/** 確認メールのリンクを開いたあと：確認できたか読み直す */
async function onCheckVerified() {
  clearMessage();
  checking.value = true;
  try {
    const user = AuthService.currentUser();
    await user.reload();          // Firebase から最新の状態を読む
    await user.getIdToken(true);  // API に送るトークンも新しくする（確認済みの印を入れる）
    await AppStore.load(user);
    if (!user.emailVerified) showInfo('02b.I01', { メールアドレス: user.email }, 'warn');
  } catch {
    showError('E99');
  } finally {
    checking.value = false;
  }
}

/** 確認メールをもう一度送る */
async function onResend() {
  clearMessage();
  try {
    await AuthService.resendVerify();
    showInfo('02b.I01', { メールアドレス: store.authUser?.email ?? '' });
  } catch (e) {
    showError(e.messageId ?? 'E99');
  }
}
</script>

<template>
  <div class="page">
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.1 stepIndicator：3つとも緑 -->
      <p class="steps">
        <span class="steps__item is-done">1 あなたの情報</span>
        <span class="steps__item is-done">2 家族の登録</span>
        <span class="steps__item is-current">3 完了</span>
      </p>

      <!-- No.2 doneTitle：〇〇の登録が完了しました -->
      <h2 class="card__title">{{ store.household?.name ?? '' }}の登録が完了しました</h2>

      <!-- No.3 memberList：登録した家族。ファミリーには「招待リンクを送って参加してもらう」 -->
      <div class="list">
        <div v-for="m in memberList" :key="m.id" class="list-row row-between">
          <span>{{ m.displayName }}<span class="muted">（{{ TYPE_LABEL[m.type] ?? m.type }}）</span></span>
          <span v-if="m.type === 'family' && !m.uid" class="muted">招待リンクを送って参加してもらう</span>
        </div>
      </div>
      <button type="button" class="btn btn-link" @click="go('/member', { step: '2', id: 'new' })">＋ 家族を追加する</button>

      <!-- No.4 verifyNote：確認メールを送りました（Google で登録した人・確認が済んだ人には出さない） -->
      <div v-if="!verified" class="stack-sm">
        <p class="message message--info">{{ text('02b.I01', { メールアドレス: store.authUser?.email ?? '' }) }}</p>
        <div class="row">
          <button type="button" class="btn btn-outline btn-sm" :disabled="checking" @click="onCheckVerified">リンクを開いたので確かめる</button>
          <button type="button" class="btn btn-link btn-sm" @click="onResend">確認メールをもう一度送る</button>
        </div>
      </div>

      <!-- No.5 inviteButton：家族を招待する（設定画面の招待へ） -->
      <button type="button" class="btn btn-outline" :disabled="!verified" @click="go('/settings')">家族を招待する</button>

      <!-- No.6 homeButton：ホームへ進む（確認メールで確認が済むと押せる） -->
      <button type="button" class="btn btn-primary" :disabled="!verified" @click="go('/home')">ホームへ進む</button>
    </section>
  </div>
</template>
