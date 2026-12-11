<!--
  P15 SettingsView.vue — 設定
  外部設計書 Ver.1.1「13_設定画面設計書」（画面ID：SETTINGS）・URL：#/settings
  内部設計書 Ver.1.12「P15」

  処理概要：家族管理（追加・招待リンク）、家族と食事の設定、アカウントと通知、ログアウト、アカウント削除を行う。家族管理と健康の変化の設定はホストのみ。（外部設計書：13 設定画面）
  呼ぶ API：F03 invite.js

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, reactive } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import AuthService from '@/services/authService.js';        // ログイン・会員登録
import AccountDeleteDialog from '@/views/AccountDeleteDialog.vue';// AccountDeleteDialog
import { db } from '@/services/firebaseClient.js';          // Firestore（設定の保存）
import { doc, updateDoc } from 'firebase/firestore';

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, busy, submit, showError, showInfo, confirm, toast, go } = usePage();

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 入力欄の値。保存済みの設定から初期値を決める（設定がなければ、お知らせ・健康の変化はオン、管理メンバーはオフ） */
const form = reactive({
  noticeToggle: store.user?.settings?.showNotice !== false, // お知らせを表示する
  progressChartToggle: store.household?.settings?.showProgress !== false, // 健康の変化を表示する
  includeManagedToggle: store.household?.settings?.progressIncludeManaged === true, // 管理メンバーも健康の変化に表示する
});

/** 作った招待リンク { memberId, code, expiresAt, url } @type {Object | null} */
const invite = ref(null);

/** 家族管理 に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：members[] */
const memberCardsList = ref(['家族管理（見本）']);

/** AccountDeleteDialog を開いているか（true にすると開く） */
const showAccountDeleteDialog = ref(false);

// ---- ボタンを押したときの動き（関数）
/**
 * 招待リンクを送る
 * @param {string} memberId
 */
async function onSendInvite(memberId) {
  // 1. submit("invite", { action: "issue", memberId })。
  const result = await submit('invite', { action: 'issue', memberId });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // 2. https://(サイト)/#/join?c=コード を表示し、13.I01（有効期限）を出す。
  const url = `${location.origin}${import.meta.env.BASE_URL}#/join?c=${result.code}`;
  invite.value = { memberId, code: result.code, expiresAt: result.expiresAt, url };
  const member = store.members.find((m) => m.id === memberId);
  showInfo('13.I01', {
    名前: member?.name ?? '家族',
    コード: result.code,
    日時: formatExpires(result.expiresAt),
  });
}
/**
 * 有効期限を「12月10日 15:30」の形にする（読めなければ「24時間後」）
 * @param {string | number | { _seconds: number }} value
 * @returns {string}
 */
function formatExpires(value) {
  const ms = value && typeof value === 'object' && '_seconds' in value ? value._seconds * 1000 : value;
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return '24時間後';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getMonth() + 1}月${d.getDate()}日 ${hh}:${mm}`;
}

/**
 * コピーする
 */
async function onCopy() {
  if (!invite.value) return;
  // 1. navigator.clipboard.writeText(リンク) → 13.I02。
  try {
    await navigator.clipboard.writeText(invite.value.url);
    toast('13.I02');
  } catch {
    showError('E99');
  }
}

/**
 * LINEで送る
 */
async function onLine() {
  if (!invite.value) return;
  // 2. LINE は https://line.me/R/msg/text/?（案内文＋リンクを encodeURIComponent）を開く。使えなければコピーと同じ。
  const text = `おいしん坊に参加してください。\n${invite.value.url}`;
  const opened = window.open(`https://line.me/R/msg/text/?${encodeURIComponent(text)}`, '_blank');
  if (!opened) await onCopy();
}

/**
 * 切り替えを保存する
 * @param {string} key 'showNotice' | 'showProgress' | 'progressIncludeManaged'
 * @param {boolean} value
 */
async function onToggle(key, value) {
  try {
    if (key === 'showNotice') {
      // 1. お知らせを表示する → users/{uid}.settings.showNotice。
      await updateDoc(doc(db, 'users', store.authUser.uid), { 'settings.showNotice': value });
    } else {
      // 2. 健康の変化を表示する・管理メンバーも表示 → households/{id}.settings（ホストのみ。セキュリティルールでも確認）。
      if (!store.isHost) return;
      await updateDoc(doc(db, 'households', store.household.id), { [`settings.${key}`]: value });
    }
  } catch {
    showError('E99'); // 保存できなかった（ルールで断られた・通信が切れたなど）
  }
}

/**
 * 長期休みの期間
 */
async function onVacation() {
  // 1. 終了日が開始日より前なら 13.E01。
  // 2. 対象の家族の vacations に保存する（saveMember）。
  // TODO ここに書く
}

/**
 * ログアウト
 */
async function onLogout() {
  // 1. confirm(13.W01) → AuthService.logout()。
  if (!(await confirm('13.W01'))) return; // キャンセルなら何もしない
  try {
    await AuthService.logout();
    go('/login'); // ログアウトしたら、ログイン画面へ
  } catch {
    showError('E99');
  }
}

/**
 * アカウント削除
 */
async function onDeleteAccount() {
  // 2. AccountDeleteDialog.open()。（ダイアログを開くだけ。削除は P17 の onDelete が行う）
  showAccountDeleteDialog.value = true;
}
</script>

<template>
  <div class="page">
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.1 addMemberButton：家族を追加  ホストのみ -->
      <button type="button" class="btn btn-outline" @click="go('/member')">家族を追加</button>

      <!-- No.2 sendInviteLinkButton：招待リンクを送る  ホストのみ -->
      <!-- TODO memberId に渡す値を入れる（家族のカードごとに付けるときに直す。今は動きの確認用） -->
      <button type="button" class="btn btn-primary" :disabled="busy" @click="onSendInvite(null)">招待リンクを送る</button>

      <!-- No.3 memberCards：家族管理  名前・種類（ホスト・ファミリー・管理メンバー）・年齢（生年月日から計算）・目標・アレルギー・給食  表示するデータ：members[] -->
      <!-- ↓ くり返し：memberCardsList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div class="list">
        <div v-for="(row, index) in memberCardsList" :key="index" class="list-row">{{ row }}</div>
      </div>

      <!-- No.4 memberCardLink：家族のカード（›）  家族メンバー編集画面へ -->
      <!-- TODO 「家族のカード（›）」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-link">家族のカード（›）</button>

      <!-- No.5 inviteLinkBox：招待リンク  有効期限（24時間）を表示  表示するデータ：invite.url -->
      <p v-if="invite" class="muted">招待リンク：{{ invite.url }}（24時間有効）</p>

      <!-- No.6 lineButton：LINEで送る  LINEのアプリを開いてリンクを送る -->
      <button type="button" class="btn btn-outline" :disabled="!invite" @click="onLine">LINEで送る</button>

      <!-- No.7 copyButton：⧉ コピー  リンクをコピーする -->
      <button type="button" class="btn btn-outline" :disabled="!invite" @click="onCopy">⧉ コピー</button>

      <!-- No.8 vacationItem：長期休みの期間  夏休み・冬休みの開始日と終了日 -->
      <button type="button" class="btn btn-outline" @click="onVacation">長期休みの期間</button>

      <!-- No.9 schoolLunchItem：給食の自動記録 -->
      <!-- TODO 「給食の自動記録」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">給食の自動記録</button>

      <!-- No.10 allergyItem：アレルギー食材  家族ごとの設定の一覧。編集は家族メンバー編集画面 -->
      <!-- TODO 「アレルギー食材」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">アレルギー食材</button>

      <!-- No.11 profileItem：登録情報の変更  自分の家族メンバー編集画面へ -->
      <button type="button" class="btn btn-outline" @click="go('/member')">登録情報の変更</button>

      <!-- No.12 noticeToggle：お知らせを表示する  初期値：オン -->
      <label class="checkbox">
        <input id="noticeToggle" v-model="form.noticeToggle" type="checkbox" class="toggle"
          @change="onToggle('showNotice', form.noticeToggle)">
        お知らせを表示する
      </label>

      <!-- No.13 progressChartToggle：健康の変化を表示する  ホストのみ。家族全員の画面に表示  初期値：オン -->
      <label class="checkbox">
        <input id="progressChartToggle" v-model="form.progressChartToggle" type="checkbox" class="toggle"
          @change="onToggle('showProgress', form.progressChartToggle)">
        健康の変化を表示する
      </label>

      <!-- No.14 includeManagedToggle：管理メンバーも健康の変化に表示する  ホストのみ  初期値：オフ -->
      <label class="checkbox">
        <input id="includeManagedToggle" v-model="form.includeManagedToggle" type="checkbox" class="toggle"
          @change="onToggle('progressIncludeManaged', form.includeManagedToggle)">
        管理メンバーも健康の変化に表示する
      </label>

      <!-- No.15 adminMenuItem：管理メニュー  管理者のみ表示 -->
      <button type="button" class="btn btn-outline" @click="go('/admin')">管理メニュー</button>

      <!-- No.16 logoutLink：ログアウト -->
      <button type="button" class="btn btn-link" @click="onLogout">ログアウト</button>

      <!-- No.17 deleteAccountButton：アカウントを削除  アカウント削除のダイアログを開く -->
      <button type="button" class="btn btn-outline" @click="onDeleteAccount">アカウントを削除</button>
    </section>

    <!-- AccountDeleteDialog（showAccountDeleteDialog が true のときだけ出る） -->
    <AccountDeleteDialog v-if="showAccountDeleteDialog" @close="showAccountDeleteDialog = false" />
  </div>
</template>