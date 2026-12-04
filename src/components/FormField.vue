<!--
  C16 FormField.vue — 入力欄の枠（見出し・入力欄・エラー）（内部設計書 Ver.1.12「C16」）

  使い方：
    <FormField label="メールアドレス" for-id="emailField" :error="errors.emailField">
      <input id="emailField" v-model="form.emailField" type="email" class="input" maxlength="254">
    </FormField>
  ・for-id と input の id を同じにする（見出しを押すと入力欄に移る・エラーのときにカーソルが移る）
  ・error に文が入ると、入力欄の下に赤で出る
  ・hint に文を入れると、入力欄の下に灰色で説明が出る
  ★ リーダーが作った共通部品。メンバーは中身を変えない
-->
<script setup>
defineProps({
  label: { type: String, required: true },
  forId: { type: String, default: undefined },
  error: { type: String, default: '' },
  hint: { type: String, default: '' },
});
</script>

<template>
  <div :class="['field', { 'has-error': error }]">
    <label class="field-label" :for="forId">{{ label }}</label>
    <slot />
    <p v-if="hint" class="field-hint">{{ hint }}</p>
    <p class="field-error" role="alert">{{ error }}</p>
  </div>
</template>
