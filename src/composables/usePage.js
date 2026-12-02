/**
 * C08 usePage.js — 画面の共通処理（内部設計書 Ver.1.12「C08」。前の basePage.js の代わり）
 *
 * 処理概要：どの画面でも使う処理をまとめる。画面上部のメッセージ、入力欄の下のエラー、
 * 確認ダイアログ・トースト、API の呼び出し（二重送信を防ぐ受付番号つき）、Firestore の監視（画面を離れたら自動で止める）。
 *
 * 画面（.vue）での使い方：
 *   import { usePage } from '@/composables/usePage.js';
 *   const { message, messageType, errors, busy, showError, showInfo, setErrors,
 *           toast, confirm, submit, call, watchFirestore, go, params } = usePage();
 *
 * ★ リーダーが作った共通部品。メンバーは中身を変えない
 */
import { ref, reactive, onUnmounted, nextTick } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { onSnapshot } from 'firebase/firestore';
import ApiClient, { ApiError } from '@/services/apiClient.js';
import Dialog from '@/services/dialog.js';
import { text } from '@/services/messages.js';

/** 結果を確かめるときの間隔と、あきらめるまでの時間（内部設計書 3.1） */
const RETRY_INTERVAL_MS = 5000;
const RETRY_LIMIT_MS = 90000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** メッセージID（'01.E03'）か { id, vars } を文にする */
function toText(idOrObj, vars) {
  if (idOrObj && typeof idOrObj === 'object') return text(idOrObj.id, idOrObj.vars ?? {});
  return text(idOrObj, vars ?? {});
}

export function usePage() {
  const router = useRouter();
  const route = useRoute();

  /** 画面上部のメッセージ（空なら出ない） */
  const message = ref('');
  /** 'error'（赤）・'warn'（黄）・'info'（青） */
  const messageType = ref('error');
  /** 入力欄の下のエラー { 項目名: 文 } */
  const errors = reactive({});
  /** API を呼んでいる間 true（ボタンを :disabled="busy" にする） */
  const busy = ref(false);

  /** 受付番号（ボタンごと）。答えが決まるまで同じ番号を使う */
  const pending = new Map();
  /** Firestore の監視の解除 */
  const stops = [];
  let alive = true;

  onUnmounted(() => {
    alive = false;
    stops.forEach((stop) => stop());
    pending.clear();
  });

  /** 画面上部に赤いメッセージを出す（例：showError('01.E03')） */
  function showError(id, vars) {
    messageType.value = 'error';
    message.value = toText(id, vars);
  }

  /** 画面上部にお知らせ（青）・注意（黄）を出す（例：showInfo('01b.I01')、showInfo('04.W01', {}, 'warn')） */
  function showInfo(id, vars, type = 'info') {
    messageType.value = type;
    message.value = toText(id, vars);
  }

  /** 画面上部のメッセージと入力欄のエラーを消す */
  function clearMessage() {
    message.value = '';
    Object.keys(errors).forEach((k) => delete errors[k]);
  }

  /**
   * Validator.validate の結果を入力欄の下に出す
   * @param {Object} result { 項目名: メッセージID }
   * @returns {boolean} エラーがあれば true（そのときは return して処理をやめる）
   */
  function setErrors(result) {
    Object.keys(errors).forEach((k) => delete errors[k]);
    const names = Object.keys(result);
    names.forEach((name) => { errors[name] = toText(result[name]); });
    // 最初のエラーの入力欄にカーソルを移す（入力欄の id を項目名と同じにしておく）
    if (names.length) nextTick(() => document.getElementById(names[0])?.focus());
    return names.length > 0;
  }

  /** トースト（画面下に3秒）。例：toast('15.I03') */
  function toast(id, vars) {
    Dialog.toast(id, vars);
  }

  /** 確認ダイアログ。OK なら true。例：if (!(await confirm('04.W02'))) return; */
  function confirm(id, vars, options) {
    return Dialog.confirm(id, vars, options);
  }

  /**
   * 書き込みの API を受付番号つきで呼ぶ（時間切れ・2回押しでも二重に処理しない）
   * 失敗したときは画面上部にメッセージを出して null を返す。
   * @param {string} name 関数の名前（例：'saveMember'）
   * @param {Object} body 送る内容（例：{ action: 'add', member: {…} }）
   * @param {{ onRequestId?: Function, showError?: boolean }} [options] showError: false にすると、エラーを出さずに投げる
   * @returns {Promise<Object|null>} 成功した結果（失敗は null）
   */
  async function submit(name, body = {}, options = {}) {
    // 1. 同じボタンで同じ内容なら、前の受付番号を使う
    const key = `${name}:${body.action ?? body.mode ?? ''}`;
    const bodyKey = JSON.stringify(body);
    let entry = pending.get(key);
    if (!entry || entry.bodyKey !== bodyKey) {
      entry = { requestId: crypto.randomUUID(), bodyKey, sentAt: Date.now() };
      pending.set(key, entry);
    }
    options.onRequestId?.(entry.requestId);
    clearMessage();
    busy.value = true;
    try {
      // 2. 呼ぶ。E98（時間切れ・通信が切れた）・E95（処理中）なら5秒ごとに同じ番号で確かめる
      for (;;) {
        try {
          const data = await ApiClient.call(name, body, { requestId: entry.requestId });
          pending.delete(key); // 3. 成功
          clearMessage();
          return data;
        } catch (e) {
          const waiting = e instanceof ApiError && (e.messageId === 'E98' || e.messageId === 'E95');
          if (!waiting) { pending.delete(key); throw e; } // 6. 答えが決まったエラー
          if (!alive) throw e; // 画面を離れた
          if (Date.now() - entry.sentAt > RETRY_LIMIT_MS) throw new ApiError('E97'); // 5. 90秒たっても分からない（番号は残す）
          showInfo('E98', {}, 'warn'); // 4. 「結果を確認しています」
          await sleep(RETRY_INTERVAL_MS);
        }
      }
    } catch (e) {
      if (options.showError === false) throw e;
      showError(e.messageId ?? 'E99');
      if (e.fields) setErrors(e.fields); // サーバーが項目ごとのエラーを返したら、入力欄の下にも出す
      return null;
    } finally {
      busy.value = false; // 7.
    }
  }

  /**
   * 読むだけの API を呼ぶ（受付番号なし）。失敗したらメッセージを出して null を返す
   */
  async function call(name, body = {}, options = {}) {
    busy.value = true;
    try {
      return await ApiClient.call(name, body, options);
    } catch (e) {
      if (options.showError === false) throw e;
      showError(e.messageId ?? 'E99');
      return null;
    } finally {
      busy.value = false;
    }
  }

  /**
   * Firestore を監視する（画面を離れたら自動で止める）
   * 例：watchFirestore(doc(db, 'households', hid, 'menus', todayKey()), (snap) => { menu.value = snap.data() ?? null; });
   */
  function watchFirestore(refOrQuery, callback) {
    const stop = onSnapshot(refOrQuery, callback, () => showError('E99'));
    stops.push(stop);
    return stop;
  }

  /** 画面を移る。例：go('/home')、go('/recipe', { id: 'abc' }) */
  function go(path, queryParams) {
    return router.push({ path, query: queryParams });
  }

  return {
    message, messageType, errors, busy,
    showError, showInfo, clearMessage, setErrors,
    toast, confirm, submit, call, watchFirestore, go,
    /** URL の ? 以降（例：#/recipe?id=abc なら params.id が 'abc'）。Firestore の query と名前がぶつからないように params にしている */
    params: route.query,
    route,
  };
}
