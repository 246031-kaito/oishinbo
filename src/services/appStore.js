/**
 * C06 appStore.js — ログイン中の情報の保持（内部設計書 Ver.1.12「C06」）
 *
 * 処理概要：ログイン中の利用者・世帯・家族の情報をメモリに持ち、Firestore の変化を監視して最新に保つ。
 * Vue の reactive にしてあるので、画面のテンプレートで使うと、値が変わったときに自動で表示が変わる。
 *
 * 画面での使い方：
 *   import { store } from '@/services/appStore.js';
 *   store.me（ログイン中の人の member）・store.members（家族）・store.household（世帯）
 *   store.isHost（ホストか）・store.isAdmin（管理者か）
 *   テンプレートでは <button v-if="store.isHost">…</button> のように書ける
 *
 * ★ リーダーが作った共通部品。メンバーは中身を変えない
 */
import { reactive, computed } from 'vue';
import { doc, getDoc, collection, onSnapshot } from 'firebase/firestore';
import { db } from './firebaseClient.js';
import { calcAge } from '@shared/goals.js';
import { todayKey } from '@shared/dateJst.js';

/** 画面から読む情報（書き換えは AppStore だけが行う） */
export const store = reactive({
  /** Firebase のログイン（uid・email・emailVerified）。ログインしていなければ null */
  authUser: null,
  /** users/{uid} の内容と uid */
  user: null,
  /** households/{householdId} の内容と id */
  household: null,
  /** 家族（年齢 age を計算済み） */
  members: [],
  /** ログイン中の人の member */
  me: null,
  /** 管理者か（カスタムクレーム admin） */
  isAdmin: false,
  /** ホストか */
  isHost: computed(() => store.me?.type === 'host'),
  /** 最初のログイン状態の確認が終わったか */
  ready: false,
});

let unsubs = [];
let resolveReady;
const readyPromise = new Promise((resolve) => { resolveReady = resolve; });

export default class AppStore {
  /** 最初のログイン状態の確認が終わるまで待つ（ルーターのガードで使う） */
  static waitReady() {
    return readyPromise;
  }

  /** 最初のログイン状態の確認が終わったことを知らせる（main.js が呼ぶ） */
  static markReady() {
    store.ready = true;
    resolveReady();
  }

  /**
   * 利用者・世帯・家族を読み込み、監視を始める
   * @param {import('firebase/auth').User} authUser
   */
  static async load(authUser) {
    AppStore.clear();
    store.authUser = { uid: authUser.uid, email: authUser.email, emailVerified: authUser.emailVerified };
    // 管理者か（トークンの admin クレーム）
    const token = await authUser.getIdTokenResult();
    store.isAdmin = token.claims.admin === true;
    // 1. users/{uid} を読む。householdId がなければここで終わる（世帯をまだ作っていない）
    const userSnap = await getDoc(doc(db, 'users', authUser.uid));
    store.user = userSnap.exists() ? { uid: authUser.uid, ...userSnap.data() } : { uid: authUser.uid };
    const hid = store.user.householdId;
    if (!hid) return;
    // 2. 世帯と家族を監視する（ほかの人が変えても自動で最新になる）
    await new Promise((resolve) => {
      let first = 2; // 世帯と家族の両方を1回読んだら resolve
      const done = () => { if (--first === 0) resolve(); };
      unsubs.push(onSnapshot(doc(db, 'households', hid), (snap) => {
        store.household = snap.exists() ? { id: hid, ...snap.data() } : null;
        done();
      }, done));
      unsubs.push(onSnapshot(collection(db, 'households', hid, 'members'), (snap) => {
        // 3. 年齢を足す。me は uid が同じ member
        const today = todayKey();
        store.members = snap.docs.map((d) => ({ id: d.id, ...d.data(), age: calcAge(d.data().birthDate, today) }));
        store.me = store.members.find((m) => m.uid === authUser.uid) ?? null;
        done();
      }, done));
    });
  }

  /** ログアウト時に消す */
  static clear() {
    unsubs.forEach((stop) => stop());
    unsubs = [];
    Object.assign(store, { authUser: null, user: null, household: null, members: [], me: null, isAdmin: false });
  }
}
