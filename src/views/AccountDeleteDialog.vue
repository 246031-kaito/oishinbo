<!--
  P17 AccountDeleteDialog.vue — アカウントの削除
  外部設計書 Ver.1.1「14b_アカウント削除（ホストの引き継ぎ）」（画面ID：ACCOUNT_DELETE）（URL なし：ほかの画面の中から開く）
  内部設計書 Ver.1.12「P17」

  処理概要：アカウントを削除する前の確認。ホストは、ホストを引き継いで自分だけ削除するか、世帯ごと削除するかを選ぶ。（外部設計書：14b アカウント削除（ホストの引き継ぎ））
  呼ぶ API：F09 deleteAccount.js

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く

  開き方（親の画面で）：<AccountDeleteDialog v-if="showAccountDeleteDialog" @close="showAccountDeleteDialog = false" />
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, computed, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import AuthService from '@/services/authService.js';        // ログイン・会員登録

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, busy, showError, showInfo, clearMessage, confirm, submit, go } = usePage();

// ---- 親の画面から受け取る値（props）と、閉じたことを親に知らせる（emit）
defineProps({});
const emit = defineEmits(['close']);

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** <dialog> の要素（ref="dialogEl" でつながる） */
const dialogEl = ref(null);

/** 削除方法："transfer"（引き継いで自分だけ削除） | "household"（世帯ごと削除） | "self"（ファミリーが自分だけ削除） */
const mode = ref('self');

/** 新しいホストにするファミリーのメンバーID */
const newHostId = ref('');

/** 引き継ぎ先になれるファミリーアカウント一覧（管理メンバーは除外） */
const familyMembers = computed(() =>
  (store.members || []).filter((m) => m.type === 'family' && m.uid)
);

/** ホストかつファミリーアカウントがいるか */
const canTransfer = computed(() => store.isHost && familyMembers.value.length > 0);

/** 削除ボタンの文言（選んだ方法に合わせて変える） */
const deleteButtonLabel = computed(() => {
  if (!store.isHost) return 'アカウントを削除する';
  if (mode.value === 'transfer') return '引き継いで削除する';
  return '世帯ごと削除する';
});

// ---- 画面を開いたときの処理
onMounted(async () => {
  dialogEl.value.showModal(); // ダイアログを出す
  // 1. ホストでファミリーがいれば、引き継ぐ人の選択と「世帯ごと削除」を出す。ホスト以外は確認だけ。
  if (store.isHost) {
    mode.value = familyMembers.value.length > 0 ? 'transfer' : 'household';
  } else {
    mode.value = 'self';
  }
});

// ---- ボタンを押したときの動き（関数）
/** 削除方法を選ぶ */
function selectMode(selectedMode) {
  clearMessage();
  mode.value = selectedMode;
  if (selectedMode !== 'transfer') {
    newHostId.value = '';
  }
}

/** 新しいホストを選ぶ */
function selectNewHost(memberId) {
  clearMessage();
  mode.value = 'transfer';
  newHostId.value = memberId;
}

/** 削除完了後のログアウト・画面遷移 */
async function finishDelete() {
  try {
    await AuthService.logout();
  } finally {
    close();
    await go('/login');
  }
}

/**
 * 削除する
 */
async function onDelete() {
  clearMessage();

  // 1. 引き継ぎを選んで新しいホストがいなければ 14b.E01。
  if (store.isHost && mode.value === 'transfer' && !newHostId.value) {
    showError('14b.E01');
    return;
  }

  // 削除前の最終確認（世帯ごと削除は2回確認）
  if (mode.value === 'household') {
    const ok1 = await confirm('14b.W01');
    if (!ok1) return;
    const ok2 = await confirm('14b.W01');
    if (!ok2) return;
  } else {
    const ok = await confirm('14b.W02');
    if (!ok) return;
  }

  // 2. submit("deleteAccount", { mode: "transfer" | "household" | "self", newHostId })。
  //    household は remaining が0になるまで「削除しています…」を出して続けて呼ぶ（1回は20秒以内）。
  let started = false;
  while (true) {
    const payload = mode.value === 'transfer'
      ? { mode: 'transfer', newHostId: newHostId.value }
      : { mode: mode.value };

    // 削除開始後に E90 が返ったケースを拾えるよう showError: false で呼ぶ
    let result;
    try {
      result = await submit('deleteAccount', payload, { showError: false });
    } catch (err) {
      // 3. 削除を始めたあとに E90 が返ったときも、削除が済んだものとしてログイン画面へ
      if (started && err?.messageId === 'E90') {
        await finishDelete();
        return;
      }
      showError(err?.messageId || 'E99');
      return;
    }

    if (!result) return;
    started = true;

    // 3. deleted が true になったら AuthService.logout() → #/login
    if (result.deleted) {
      await finishDelete();
      return;
    }

    // household の分割削除がまだ残っている場合
    if (mode.value === 'household' && result.remaining > 0) {
      showInfo('14b.I01', { remaining: result.remaining }, 'info');
      continue;
    }

    break;
  }
}

/** 閉じる（親の画面に知らせる） */
function close() {
  if (dialogEl.value?.open) {
    dialogEl.value.close();
  }
  emit('close');
}
</script>

<template>
  <!-- @cancel.prevent：Esc キーで閉じたときも close() を通す -->
  <dialog ref="dialogEl" class="dialog stack" @cancel.prevent="close">
    <!-- 上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <!-- No.1 dialogTitle：アカウントを削除する前に -->
    <h2 class="card__title">アカウントを削除する前に</h2>

    <!-- ホストの場合のみ選択肢を表示 -->
    <template v-if="store.isHost">
      <!-- No.2 handoverOption：ホストを引き継いで、自分だけ削除する -->
      <button
        v-if="canTransfer"
        type="button"
        :class="['btn', mode === 'transfer' ? 'btn-primary' : 'btn-outline']"
        :disabled="busy"
        @click="selectMode('transfer')"
      >
        ホストを引き継いで、自分だけ削除する
      </button>

      <!-- No.3 newHostChips：新しいホスト  ファミリーアカウントから選ぶ  必須（引き継ぐとき）／ファミリーアカウントがいないときは引き継ぎを選べない -->
      <div v-if="canTransfer && mode === 'transfer'" class="stack">
        <p class="field-label">新しいホスト（ファミリーアカウントから選ぶ）</p>
        <div class="row wrap">
          <button
            v-for="m in familyMembers"
            :key="m.id"
            type="button"
            :class="['btn', newHostId === m.id ? 'btn-primary' : 'btn-outline']"
            :disabled="busy"
            @click="selectNewHost(m.id)"
          >
            {{ m.displayName || m.name }}
          </button>
        </div>
      </div>

      <!-- No.4 deleteHouseholdOption：世帯ごと削除する  家族全員の記録・レシピ・投稿を削除 -->
      <button
        type="button"
        :class="['btn', mode === 'household' ? 'btn-primary' : 'btn-outline']"
        :disabled="busy"
        @click="selectMode('household')"
      >
        世帯ごと削除する（家族全員の記録・レシピ・投稿を削除）
      </button>
    </template>

    <!-- ホスト以外（ファミリー）の場合は確認のみ -->
    <p v-else>
      自分のアカウントを削除して世帯から退会します。（これまでの食事記録は家族の集計のために残ります）
    </p>

    <!-- No.5 warning：削除した記録は元に戻せません -->
    <p class="muted">削除した記録は元に戻せません</p>

    <!-- No.6 cancelButton：キャンセル -->
    <button type="button" class="btn btn-outline" :disabled="busy" @click="close">キャンセル</button>

    <!-- No.7 deleteButton：引き継いで削除する  選んだ方法に合わせて文言を変える -->
    <button type="button" class="btn btn-danger" :disabled="busy" @click="onDelete">{{ deleteButtonLabel }}</button>
  </dialog>
</template>