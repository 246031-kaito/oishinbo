<!--
  C15 AppDialog.vue — 確認ダイアログとトーストの表示（内部設計書 Ver.1.12「C15」）
  画面からは usePage() の confirm・toast を使う（このファイルを直接使わない）。
  ★ リーダーが作った共通部品。メンバーは中身を変えない
-->
<script setup>
import { ref, watch, nextTick } from 'vue';
import Dialog, { dialogState } from '@/services/dialog.js';

const el = ref(null);

// 確認が来たら <dialog> を開く。閉じたら答える
watch(() => dialogState.confirm, async (value) => {
  await nextTick();
  if (value && !el.value?.open) el.value?.showModal();
  if (!value && el.value?.open) el.value.close();
});
</script>

<template>
  <dialog ref="el" class="dialog stack" @cancel.prevent="Dialog.answer(false)">
    <p>{{ dialogState.confirm?.message }}</p>
    <div class="dialog__actions">
      <button type="button" class="btn btn-outline" @click="Dialog.answer(false)">キャンセル</button>
      <button
        type="button"
        :class="['btn', dialogState.confirm?.danger ? 'btn-danger' : 'btn-primary']"
        @click="Dialog.answer(true)"
      >
        {{ dialogState.confirm?.okLabel ?? 'OK' }}
      </button>
    </div>
  </dialog>
  <p
    v-if="dialogState.toast"
    :class="['toast', { 'toast--error': dialogState.toast.error }]"
    role="status"
    aria-live="polite"
  >
    {{ dialogState.toast.message }}
  </p>
</template>
