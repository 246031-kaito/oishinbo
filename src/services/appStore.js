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
/** 読み込みの番号（新しい load が始まったら、古い load は途中でやめる。監視が二重にならないように） */
let loadGen = 0;
/** いちばん新しい load（古い load は、これが終わるのを待ってから終わる） */
let current = null;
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
   * 読み直しの間も前の値は残す（一瞬 null になると、ルーターのガードが会員登録の画面へ移してしまうため）
   * 新しい load が始まったら古い load は途中でやめ、新しい load が終わるのを待ってから終わる
   * @param {import('firebase/auth').User} authUser
   * @returns {Promise<void>}
   */
  static load(authUser) {
    // 別の人がログインしたときは、前の人の値を残さない
    if (store.authUser && store.authUser.uid !== authUser.uid) AppStore.clear();
    AppStore.#stopWatching();
    const gen = loadGen;
    const run = (async () => {
      const stale = () => gen !== loadGen;
      store.authUser = { uid: authUser.uid, email: authUser.email, emailVerified: authUser.emailVerified };
      // 管理者か（トークンの admin クレーム）
      const token = await authUser.getIdTokenResult();
      if (stale()) return current;
      store.isAdmin = token.claims.admin === true;
      // 1. users/{uid} を読む。householdId がなければここで終わる（世帯をまだ作っていない）
      const userRef = doc(db, 'users', authUser.uid);
      const userSnap = await getDoc(userRef);
      if (stale()) return current;
      store.user = userSnap.exists() ? { uid: authUser.uid, ...userSnap.data() } : { uid: authUser.uid };
      const hid = store.user.householdId ?? null;
      // users/{uid} も監視する（ほかの端末で変えた設定を反映する）。世帯が変わったときは全部読み直す
      unsubs.push(onSnapshot(userRef, (snap) => {
        const next = snap.exists() ? { uid: authUser.uid, ...snap.data() } : { uid: authUser.uid };
        if ((next.householdId ?? null) !== hid) {
          AppStore.load(authUser).catch(() => {});
          return;
        }
        store.user = next;
      }, () => {}));
      if (!hid) {
        Object.assign(store, { household: null, members: [], me: null });
        return undefined;
      }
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
      return undefined;
    })();
    current = run;
    return run;
  }

  /** 監視を止め、動いている load を古いものにする（値は残す） */
  static #stopWatching() {
    loadGen++;
    unsubs.forEach((stop) => stop());
    unsubs = [];
  }

  /** ログアウト時に消す */
  static clear() {
    AppStore.#stopWatching();
    current = null;
    Object.assign(store, { authUser: null, user: null, household: null, members: [], me: null, isAdmin: false });
  }
}
