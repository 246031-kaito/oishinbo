<!--
  P15 SettingsView.vue — 設定
  外部設計書 Ver.1.1「13_設定画面設計書」（画面ID：SETTINGS）・URL：#/settings
  内部設計書 Ver.1.12「P15」

  処理概要：家族管理（追加・招待リンク）、家族と食事の設定、アカウントと通知、ログアウト、アカウント削除を行う。家族管理と健康の変化の設定はホストのみ。（外部設計書：13 設定画面）
  呼ぶ API：F02 saveMember.js, F03 invite.js

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, reactive, computed, watch } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import AuthService from '@/services/authService.js';        // ログイン・会員登録
import AccountDeleteDialog from '@/views/AccountDeleteDialog.vue';// AccountDeleteDialog
import { db } from '@/services/firebaseClient.js';          // Firestore（設定の保存）
import { doc, updateDoc } from 'firebase/firestore';

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, busy, submit, showError, showInfo, confirm, toast, go } = usePage();

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 入力欄の値。保存済みの設定から初期値を決める（設定がなければ、お知らせ・がんばりグラフはオン、管理メンバーはオフ） */
const form = reactive({
  noticeToggle: store.user?.settings?.showNotice !== false, // お知らせを表示する
  progressChartToggle: store.household?.settings?.showProgress !== false, // がんばりグラフを表示する
  includeManagedToggle: store.household?.settings?.progressIncludeManaged === true, // 管理メンバーもグラフに表示する
});

/** 作った招待リンク { memberId, code, expiresAt, url } @type {Object | null} */
const invite = ref(null);

/** AccountDeleteDialog を開いているか（true にすると開く） */
const showAccountDeleteDialog = ref(false);

/** 家族一覧（store.members をそのまま使う） */
const memberList = computed(() => store.members ?? []);

// ---- 表示用の変換ヘルパー（種別・年齢・目標・給食・アレルギー）
const TYPE_LABELS = {
  host: 'ホスト',
  family: 'ファミリー',
  managed: '管理メンバー',
};

const GOAL_LABELS = {
  lose: '減量',
  keep: '維持',
  gain: '増量',
};

const LUNCH_LABELS = {
  none: '給食なし',
  school: '学校給食',
  nursery: '保育園給食',
};

/** 生年月日（yyyy-MM-dd）から満年齢を計算する */
function formatAge(birthDate) {
  if (!birthDate) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate);
  if (!m) return '';
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const now = new Date();
  let age = now.getFullYear() - y;
  const curMo = now.getMonth() + 1;
  const curD = now.getDate();
  if (curMo < mo || (curMo === mo && curD < d)) age -= 1;
  return age >= 0 ? `${age}歳` : '';
}

/** メンバーカードの要約文を組み立てる */
function formatMemberSummary(member) {
  const parts = [];
  const typeLabel = TYPE_LABELS[member.type] ?? member.type ?? '';
  if (typeLabel) parts.push(typeLabel);

  const age = formatAge(member.birthDate);
  if (age) parts.push(age);

  const goalLabel = GOAL_LABELS[member.goal];
  if (goalLabel) parts.push(`目標：${goalLabel}`);

  const lunchLabel = LUNCH_LABELS[member.lunchType];
  if (lunchLabel && member.lunchType !== 'none') parts.push(lunchLabel);

  const allergens = Array.isArray(member.allergens) ? member.allergens.filter(Boolean) : [];
  if (allergens.length > 0) parts.push(`アレルギー：${allergens.join('・')}`);

  return parts.join(' ／ ');
}

// ---- 長期休みの入力データ（lunchType が school / nursery の家族だけ対象）
const schoolMembers = computed(() =>
  (store.members ?? []).filter((m) => m.lunchType === 'school' || m.lunchType === 'nursery')
);

/** 長期休みパネルを開いているか */
const showVacationForm = ref(false);
/** 選択中のメンバーID一覧（最初は対象全員にチェックを入れる） */
const selectedVacationMemberIds = ref([]);
/** 追加する長期休みの開始日・終了日 */
const vacationForm = reactive({
  from: '',
  to: '',
});

// 対象の家族の顔ぶれが変わったときだけ、全員にチェックを入れ直す（期間を保存しただけでは戻さない）
watch(
  () => schoolMembers.value.map((m) => m.id).join(','),
  () => {
    selectedVacationMemberIds.value = schoolMembers.value.map((m) => m.id);
  },
  { immediate: true }
);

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
    名前: member?.displayName ?? member?.name ?? '家族',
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
      // 2. がんばりグラフを表示する・管理メンバーも表示 → households/{id}.settings（ホストのみ。セキュリティルールでも確認）。
      if (!store.isHost) return;
      await updateDoc(doc(db, 'households', store.household.id), { [`settings.${key}`]: value });
    }
  } catch {
    showError('E99'); // 保存できなかった（ルールで断られた・通信が切れたなど）
  }
}

/**
 * 長期休みの期間を追加保存する
 */
async function onVacation() {
  if (!vacationForm.from || !vacationForm.to) return;
  // 1. 終了日が開始日より前なら 13.E01。
  if (vacationForm.to < vacationForm.from) {
    showError('13.E01');
    return;
  }
  if (selectedVacationMemberIds.value.length === 0) return;

  // 2. チェックした家族ごとに、既存の vacations に新しい期間を足して saveMember を呼ぶ。
  const newPeriod = { from: vacationForm.from, to: vacationForm.to };
  for (const memberId of selectedVacationMemberIds.value) {
    const member = schoolMembers.value.find((m) => m.id === memberId);
    if (!member) continue;
    const currentVacations = Array.isArray(member.vacations) ? member.vacations : [];
    if (currentVacations.some((v) => v.from === newPeriod.from && v.to === newPeriod.to)) continue; // 同じ期間はもう入っている
    const nextVacations = [...currentVacations, newPeriod].sort((a, b) => a.from.localeCompare(b.from)); // 日付の順に並べる
    const res = await submit('saveMember', {
      action: 'update',
      memberId,
      vacations: nextVacations,
    });
    if (!res) return; // 失敗時は submit 側でエラー表示済み
  }

  vacationForm.from = '';
  vacationForm.to = '';
}

/**
 * 登録済みの長期休み期間を1件削除する
 * @param {Object} member
 * @param {number} index
 */
async function onRemoveVacation(member, index) {
  const currentVacations = Array.isArray(member.vacations) ? member.vacations : [];
  const nextVacations = currentVacations.filter((_, i) => i !== index);
  await submit('saveMember', {
    action: 'update',
    memberId: member.id,
    vacations: nextVacations,
  });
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
      <button v-if="store.isHost" type="button" class="btn btn-outline" @click="go('/member')">家族を追加</button>

      <!-- No.3 memberCards & No.4 memberCardLink & No.2 sendInviteLinkButton：家族管理  表示するデータ：members[] -->
      <div class="list">
        <div v-for="member in memberList" :key="member.id" class="list-row">
          <!-- No.4 memberCardLink：家族のカード（›）  家族メンバー編集画面へ -->
          <button
            type="button"
            class="btn btn-link"
            @click="go(`/member?id=${encodeURIComponent(member.id)}`)"
          >
            <span>{{ member.displayName ?? member.name }}</span>
            <span v-if="formatMemberSummary(member)" class="muted">（{{ formatMemberSummary(member) }}）</span>
            <span> ›</span>
          </button>

          <!-- No.2 sendInviteLinkButton：招待リンクを送る  ホストのみ（未連携のファミリーアカウントに表示） -->
          <button
            v-if="store.isHost && member.type === 'family' && !member.uid"
            type="button"
            class="btn btn-primary"
            :disabled="busy"
            @click="onSendInvite(member.id)"
          >
            招待リンクを送る
          </button>
        </div>
      </div>

      <!-- No.5 inviteLinkBox：招待リンク  有効期限（24時間）を表示  表示するデータ：invite.url -->
      <p v-if="invite" class="muted">招待リンク：{{ invite.url }}（24時間有効）</p>

      <!-- No.6 lineButton：LINEで送る  LINEのアプリを開いてリンクを送る -->
      <button type="button" class="btn btn-outline" :disabled="!invite" @click="onLine">LINEで送る</button>

      <!-- No.7 copyButton：⧉ コピー  リンクをコピーする -->
      <button type="button" class="btn btn-outline" :disabled="!invite" @click="onCopy">⧉ コピー</button>

      <!-- No.8 vacationItem：長期休みの期間  夏休み・冬休みの開始日と終了日（ホストのみ） -->
      <button v-if="store.isHost" type="button" class="btn btn-outline" @click="showVacationForm = !showVacationForm">長期休みの期間</button>

      <div v-if="store.isHost && showVacationForm" class="card stack">
        <p v-if="schoolMembers.length === 0" class="muted">給食のある家族がいません</p>
        <template v-else>
          <!-- 対象の家族（最初は全員にチェック済み） -->
          <div class="stack">
            <label v-for="m in schoolMembers" :key="m.id" class="checkbox">
              <input v-model="selectedVacationMemberIds" type="checkbox" :value="m.id">
              {{ m.displayName ?? m.name }}（{{ m.lunchType === 'school' ? '学校' : '保育園' }}）
            </label>
          </div>

          <!-- 開始日・終了日の入力 -->
          <label class="stack">
            <span>開始日</span>
            <input v-model="vacationForm.from" type="date" class="input">
          </label>
          <label class="stack">
            <span>終了日</span>
            <input v-model="vacationForm.to" type="date" class="input">
          </label>

          <button
            type="button"
            class="btn btn-primary"
            :disabled="busy || !vacationForm.from || !vacationForm.to || selectedVacationMemberIds.length === 0"
            @click="onVacation"
          >
            期間を追加する
          </button>

          <!-- 登録済みの長期休み一覧（削除ボタン付き） -->
          <div v-for="m in schoolMembers" :key="`${m.id}-vacations`" class="stack">
            <template v-if="Array.isArray(m.vacations) && m.vacations.length > 0">
              <p class="muted">{{ m.displayName ?? m.name }}の登録済み期間</p>
              <div v-for="(v, idx) in m.vacations" :key="idx" class="list-row">
                <span>{{ v.from }} 〜 {{ v.to }}</span>
                <button type="button" class="btn btn-link" :disabled="busy" @click="onRemoveVacation(m, idx)">削除</button>
              </div>
            </template>
          </div>
        </template>
      </div>

      <!-- No.9 schoolLunchItem：給食の自動記録（編集は家族メンバー編集画面） -->
      <button type="button" class="btn btn-outline" @click="go('/member')">給食の自動記録</button>

      <!-- No.10 allergyItem：アレルギー食材  家族ごとの設定の一覧。編集は家族メンバー編集画面 -->
      <button type="button" class="btn btn-outline" @click="go('/member')">アレルギー食材</button>

      <!-- No.11 profileItem：登録情報の変更  自分の家族メンバー編集画面へ -->
      <button
        type="button"
        class="btn btn-outline"
        @click="go(store.myMember ? `/member?id=${encodeURIComponent(store.myMember.id)}` : '/member')"
      >
        登録情報の変更
      </button>

      <!-- No.12 noticeToggle：お知らせを表示する  初期値：オン -->
      <label class="checkbox">
        <input id="noticeToggle" v-model="form.noticeToggle" type="checkbox" class="toggle"
          @change="onToggle('showNotice', form.noticeToggle)">
        お知らせを表示する
      </label>

      <!-- No.13 progressChartToggle：がんばりグラフを表示する  ホストのみ。家族全員の画面に表示  初期値：オン -->
      <label v-if="store.isHost" class="checkbox">
        <input id="progressChartToggle" v-model="form.progressChartToggle" type="checkbox" class="toggle"
          @change="onToggle('showProgress', form.progressChartToggle)">
        がんばりグラフを表示する
      </label>

      <!-- No.14 includeManagedToggle：管理メンバーもグラフに表示する  ホストのみ  初期値：オフ -->
      <label v-if="store.isHost" class="checkbox">
        <input id="includeManagedToggle" v-model="form.includeManagedToggle" type="checkbox" class="toggle"
          @change="onToggle('progressIncludeManaged', form.includeManagedToggle)">
        管理メンバーもグラフに表示する
      </label>

      <!-- No.15 adminMenuItem：管理メニュー  管理者のみ表示 -->
      <button v-if="store.isAdmin" type="button" class="btn btn-outline" @click="go('/admin')">管理メニュー</button>

      <!-- No.16 logoutLink：ログアウト -->
      <button type="button" class="btn btn-link" @click="onLogout">ログアウト</button>

      <!-- No.17 deleteAccountButton：アカウントを削除  アカウント削除のダイアログを開く -->
      <button type="button" class="btn btn-outline" @click="onDeleteAccount">アカウントを削除</button>
    </section>

    <!-- AccountDeleteDialog（showAccountDeleteDialog が true のときだけ出る） -->
    <AccountDeleteDialog v-if="showAccountDeleteDialog" @close="showAccountDeleteDialog = false" />
  </div>
</template>