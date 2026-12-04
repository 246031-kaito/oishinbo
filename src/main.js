/**
 * C01 main.js — 起動処理（内部設計書 Ver.1.12「C01」）
 *
 * 処理概要：アプリの入口。Vue の画面（App.vue）とルーターを動かし、ログイン状態の変化に合わせて
 * 利用者・世帯の情報を読み込み、ふさわしい画面へ移す。
 *
 * ★ リーダーが作った共通部品。メンバーは中身を変えない
 */
import { createApp } from 'vue';
import App from './App.vue';
import router, { VERIFY_ALLOWED } from './router.js';
import AuthService from './services/authService.js';
import AppStore, { store } from './services/appStore.js';
import Dialog from './services/dialog.js';
import './css/base.css';
import './css/layout.css';
import './css/components.css';

/**
 * ログイン状態が変わったときに、利用者と世帯を読み込んで画面を移す
 * @param {import('firebase/auth').User | null} user
 */
async function onAuthChanged(user) {
  const current = router.currentRoute.value;
  try {
    // 1. ログアウト：情報を消してログイン画面へ（ログイン前の画面ならそのまま）
    if (!user) {
      AppStore.clear();
      if (store.ready && current.meta.access !== 'public') await router.replace('/login');
      return;
    }
    // 3. 利用者・世帯・家族を読み込む
    await AppStore.load(user);
    if (!store.ready) return; // 最初の1回は、ルーターのガードが行き先を決める
    // 2. メールアドレスが未確認なら、会員登録・世帯参加の途中以外は確認メールの再送へ
    if (!user.emailVerified && !VERIFY_ALLOWED.includes(current.path)) {
      await router.replace({ path: '/login', query: { verify: '1' } });
      return;
    }
    // 4. 世帯がない（Google で初めてログインした・世帯の作成の途中）なら会員登録へ。招待リンクで参加するときはそのまま
    if (!store.user?.householdId) {
      if (current.path === '/join' && current.query.c) return;
      if (current.path !== '/signup') await router.replace('/signup');
      return;
    }
    // 世帯があれば、ログイン画面にいるときだけホームへ
    if (current.path === '/login') await router.replace('/home');
  } catch {
    Dialog.toast('E99', {}, { error: true });
    await AuthService.logout();
  } finally {
    if (!store.ready) AppStore.markReady();
  }
}

AuthService.onChange(onAuthChanged);
createApp(App).use(router).mount('#app');
