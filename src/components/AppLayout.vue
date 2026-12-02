<!--
  C07 AppLayout.vue — 画面の枠（サイドメニュー・ヘッダー）（内部設計書 Ver.1.12「C07」）
  PC は左のサイドメニュー（幅204px）、スマホは画面下のメニュー（CSS の layout.css で切り替え）。
  ヘッダーにはお知らせのベル（未読の点）とログイン中の人の名前を出す。
  ★ リーダーが作った共通部品。メンバーは中身を変えない
-->
<script setup>
import { ref, computed, watch, onUnmounted } from 'vue';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '@/services/firebaseClient.js';
import { store } from '@/services/appStore.js';
import NoticesPopup from '@/views/NoticesPopup.vue';

defineProps({
  /** 緑にするメニュー（router.js の meta.nav） */
  nav: { type: String, default: '' },
});

/** メニューの項目（外部設計書の sideNav） */
const NAV = [
  { key: 'home', label: 'ホーム', to: '/home' },
  { key: 'recipes', label: 'レシピ', to: '/recipes' },
  { key: 'meal-log', label: '食事記録', to: '/meal-log' },
  { key: 'nutrition', label: '栄養管理', to: '/nutrition' },
  { key: 'health', label: '健康の変化', to: '/health' },
  { key: 'recipe-post', label: 'レシピ投稿', to: '/recipe-post' },
  { key: 'settings', label: '設定', to: '/settings' },
];

const showNotices = ref(false);
const hasUnread = ref(false);
/** ベルを出すか（設定の「お知らせを表示」） */
const showBell = computed(() => store.user?.settings?.showNotice !== false);

// 未読の監視：新しい順に30件を監視し、readBy に自分がいないものがあれば点を出す（C07 watchUnread）
let stop = null;
watch(
  () => [store.household?.id, showBell.value],
  ([hid, bell]) => {
    stop?.();
    stop = null;
    hasUnread.value = false;
    if (!hid || !bell) return;
    const q = query(collection(db, 'households', hid, 'notices'), orderBy('createdAt', 'desc'), limit(30));
    stop = onSnapshot(q, (snap) => {
      const uid = store.authUser?.uid;
      hasUnread.value = snap.docs.some((d) => !(d.data().readBy ?? []).includes(uid));
    });
  },
  { immediate: true },
);
onUnmounted(() => stop?.());
</script>

<template>
  <div class="app-shell">
    <nav class="side-nav" aria-label="メニュー">
      <p class="side-nav__logo"><span class="side-nav__logo-mark" />おいしん坊</p>
      <RouterLink
        v-for="item in NAV"
        :key="item.key"
        :to="item.to"
        :class="['side-nav__link', { 'is-active': item.key === nav }]"
      >
        {{ item.label }}
      </RouterLink>
      <div v-if="store.household" class="side-nav__household">
        <strong>{{ store.household.name }}</strong>
        <p class="muted">家族 {{ store.members.length }}人</p>
      </div>
    </nav>
    <div class="app-main">
      <header class="app-header">
        <button
          v-if="showBell"
          type="button"
          :class="['app-header__bell', { 'has-unread': hasUnread }]"
          aria-label="お知らせ"
          @click="showNotices = !showNotices"
        >
          🔔
        </button>
        <span>{{ store.me?.displayName ?? '' }}</span>
      </header>
      <NoticesPopup v-if="showNotices" @close="showNotices = false" />
      <slot />
    </div>
  </div>
</template>
