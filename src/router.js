/**
 * C02 router.js — 画面の切り替え（内部設計書 Ver.1.12「C02」。Vue Router を使う）
 *
 * 処理概要：URL の # のあと（#/home など）を見て、表示する画面（views/〇〇View.vue）を切り替える。
 * ログインが必要な画面・ホストだけの画面・管理者だけの画面の確認（ガード）もここで行う。
 * GitHub Pages は URL ごとのファイルを用意できないので、# を使う方式（createWebHashHistory）にする。
 *
 * meta.access：public（ログイン前でも見られる）・member（ログインした家族）・host（ホストだけ）・admin（管理者だけ）
 * meta.nav：サイドメニューで緑にする項目（ない画面は枠を出さない）
 *
 * ★ リーダーが作った共通部品。画面を足すときは routes に1行足す（リーダーに相談）
 */
import { createRouter, createWebHashHistory } from 'vue-router';
import AppStore, { store } from '@/services/appStore.js';
import Dialog from '@/services/dialog.js';

const routes = [
  { path: '/', redirect: '/home' },
  // ---- ログイン前（枠なし）
  { path: '/login', component: () => import('@/views/LoginView.vue'), meta: { access: 'public' } }, // P01
  { path: '/signup', component: () => import('@/views/SignUpView.vue'), meta: { access: 'public' } }, // P03
  { path: '/join', component: () => import('@/views/JoinFamilyView.vue'), meta: { access: 'public' } }, // P06
  // ---- 会員登録の続き（枠なし・ホスト）
  { path: '/member', component: () => import('@/views/MemberEditView.vue'), meta: { access: 'host', nav: 'settings' } }, // P04
  { path: '/signup/done', component: () => import('@/views/SignUpDoneView.vue'), meta: { access: 'host' } }, // P05
  // ---- ログイン後（枠あり）
  { path: '/home', component: () => import('@/views/HomeView.vue'), meta: { access: 'member', nav: 'home' } }, // P07
  { path: '/swap', component: () => import('@/views/SwapView.vue'), meta: { access: 'host', nav: 'home' } }, // P08
  { path: '/recipes', component: () => import('@/views/RecipesView.vue'), meta: { access: 'member', nav: 'recipes' } }, // P09
  { path: '/recipe', component: () => import('@/views/RecipeDetailView.vue'), meta: { access: 'member', nav: 'recipes' } }, // P10
  { path: '/meal-log', component: () => import('@/views/MealLogView.vue'), meta: { access: 'member', nav: 'meal-log' } }, // P12
  { path: '/nutrition', component: () => import('@/views/NutritionView.vue'), meta: { access: 'member', nav: 'nutrition' } }, // P13
  { path: '/health', component: () => import('@/views/HealthView.vue'), meta: { access: 'member', nav: 'health' } }, // P14
  { path: '/settings', component: () => import('@/views/SettingsView.vue'), meta: { access: 'member', nav: 'settings' } }, // P15
  { path: '/admin', component: () => import('@/views/AdminMenuView.vue'), meta: { access: 'admin', nav: 'settings' } }, // P16
  { path: '/recipe-post', component: () => import('@/views/RecipePostView.vue'), meta: { access: 'member', nav: 'recipe-post' } }, // P18
  // 登録がない URL はホームへ
  { path: '/:pathMatch(.*)*', redirect: '/home' },
];

/** メールアドレスの確認が済んでいなくても開ける画面（会員登録・世帯参加の途中） */
export const VERIFY_ALLOWED = ['/signup', '/member', '/signup/done', '/join'];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

/** アクセス権を確認する（だめなら移動先を返す） */
router.beforeEach(async (to) => {
  // ログイン状態の最初の確認が終わるまで待つ（読み込み直したときにログイン画面へ飛ばないように）
  await AppStore.waitReady();
  const access = to.meta.access ?? 'member';
  // 1. public（ログイン・会員登録・世帯参加）は表示してよい。ただし、もうログインして世帯もある人がログイン画面を開いたらホームへ
  if (access === 'public') {
    const loggedIn = store.authUser?.emailVerified && store.user?.householdId;
    return to.path === '/login' && loggedIn && !to.query.verify ? { path: '/home' } : true;
  }
  // 2. ログインしていなければログイン画面へ
  if (!store.authUser) return { path: '/login' };
  // メールアドレスの確認が済んでいなければ、確認メールの再送を出す
  if (!store.authUser.emailVerified && !VERIFY_ALLOWED.includes(to.path)) return { path: '/login', query: { verify: '1' } };
  // 世帯がまだなければ会員登録（世帯の作成）へ
  if (!store.user?.householdId && !VERIFY_ALLOWED.includes(to.path)) return { path: '/signup' };
  // 3. ホストだけの画面
  if (access === 'host' && !store.isHost) {
    Dialog.toast('E91');
    return { path: '/home' };
  }
  // 4. 管理者だけの画面
  if (access === 'admin' && !store.isAdmin) return { path: '/settings' };
  return true;
});

export default router;
