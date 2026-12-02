<!--
  App.vue — いちばん外側の画面
  ログイン後の画面（router.js の meta.nav がある画面）は、サイドメニューとヘッダーの枠（AppLayout）の中に出す。
  確認ダイアログとトーストは AppDialog が出す。
  ★ リーダーが作った共通部品。メンバーは中身を変えない
-->
<script setup>
import { useRoute } from 'vue-router';
import AppLayout from '@/components/AppLayout.vue';
import AppDialog from '@/components/AppDialog.vue';

const route = useRoute();
</script>

<template>
  <AppLayout v-if="route.meta.nav" :nav="route.meta.nav">
    <RouterView />
  </AppLayout>
  <RouterView v-else />
  <AppDialog />
</template>
