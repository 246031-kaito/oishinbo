<!--
  P04 MemberEditView.vue — 家族メンバーの追加・編集（会員登録の STEP2 も同じ画面）
  外部設計書 Ver.1.1「15_家族メンバー編集画面設計書」・URL：#/member?id=〇〇（追加は id=new）・#/member?step=2（会員登録の STEP2）
  内部設計書 Ver.1.12「P04」

  処理概要：家族の追加・編集・削除。目標値の計算に使う情報、アレルギー・苦手な食材、給食を登録する。
  呼ぶ API：F02 saveMember.js、F03 invite.js
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, reactive, computed, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族
import { ApiError } from '@/services/apiClient.js';         // API のエラー
import Validator from '@/services/validator.js';            // 入力チェック
import PublicData from '@/services/publicData.js';          // 公開データ（食品など）
import * as goals from '@shared/goals.js';                  // 計算（画面とサーバーで同じもの）
import { todayKey } from '@shared/dateJst.js';              // 日本時間の今日
import { text } from '@/services/messages.js';             // メッセージの文（ヒントに出す）
import FormField from '@/components/FormField.vue';         // 入力欄の枠（見出し・エラー）

const { message, messageType, errors, busy, showError, showInfo, clearMessage, setErrors, toast, confirm, submit, go, params } = usePage();

// ---- 選べる値（画面に出す文字 → API に送る値）
const TYPE_OPTIONS = [{ label: 'ファミリー', value: 'family' }, { label: '管理メンバー', value: 'managed' }];
const SEX_OPTIONS = [{ label: '女の子', value: 'female' }, { label: '男の子', value: 'male' }];
const ACTIVITY_OPTIONS = [{ label: '低い', value: 'low' }, { label: 'ふつう', value: 'normal' }, { label: '高い', value: 'high' }];
const GOAL_OPTIONS = [{ label: '体重を減らす', value: 'lose' }, { label: '維持する', value: 'keep' }, { label: '体重を増やす', value: 'gain' }];
const LUNCH_OPTIONS = [{ label: '学校給食', value: 'school' }, { label: '保育園の給食', value: 'nursery' }, { label: 'なし', value: 'none' }];
const WEEKDAYS = [{ label: '月', value: 1 }, { label: '火', value: 2 }, { label: '水', value: 3 }, { label: '木', value: 4 }, { label: '金', value: 5 }];
/** 特定原材料8品目 */
const ALLERGENS = ['卵', '乳', '小麦', 'えび', 'かに', 'そば', '落花生', 'くるみ'];
/** 苦手な食材は20件まで */
const MAX_DISLIKES = 20;

/** API が返す項目名 → この画面の入力欄の id */
const FIELD_OF_API = {
  displayName: 'displayNameField',
  birthDate: 'birthYear',
  sex: 'sexSelect',
  height: 'heightField',
  weight: 'weightField',
  goal: 'goalSeg',
};

// ---- 画面のデータ
/** 入力欄の値。テンプレートの v-model で入力欄とつながる */
const form = reactive({
  displayNameField: '',   // 家族内で表示する名前
  typeSeg: 'managed',     // 種類（初期値：管理メンバー）
  birthYear: '',          // 生年月日（年）
  birthMonth: '',         // 生年月日（月）
  birthDay: '',           // 生年月日（日）
  sexSelect: '',          // 性別
  heightField: '',        // 身長（任意）
  weightField: '',        // 体重（任意）
  activitySeg: 'normal',  // 普段の活動量（初期値：ふつう）
  goalSeg: 'keep',        // 目標（初期値：維持する）
  specialCheck: false,    // 妊娠中・授乳中・食事制限がある
  allergens: [],          // アレルギー
  otherAllergenField: '', // アレルギー（その他）の入力
  dislikes: [],           // 苦手な食材
  dislikeField: '',       // 苦手な食材の検索
  lunchTypeSeg: 'none',   // 給食の種類（初期値：なし）
  lunchDays: [],          // 給食がある曜日
});

/** 編集する家族（追加のときは null） @type {import('vue').Ref<Object|null>} */
const member = ref(null);

/** 会員登録の STEP2 か（?step=2） */
const isStep2 = computed(() => params.step === '2');

/** 追加か（id がない・"new"） */
const isNew = computed(() => !member.value);

/** ホスト本人を編集しているか（種類・削除・招待は出さない） */
const isHostMember = computed(() => member.value?.type === 'host');

/** 苦手な食材の候補（検索の結果） */
const dislikeCandidates = ref([]);

/** 招待リンク（発行したら出す） */
const inviteLink = ref('');

/** 目標値のめやす（画面の確認用。保存はサーバーで計算） */
const targetsPreview = ref(null);

const today = todayKey();
const thisYear = Number(today.slice(0, 4));
const yearOptions = Array.from({ length: 121 }, (_, i) => thisYear - i);
const monthOptions = Array.from({ length: 12 }, (_, i) => i + 1);
const dayOptions = computed(() => {
  const days = form.birthYear && form.birthMonth ? new Date(Number(form.birthYear), Number(form.birthMonth), 0).getDate() : 31;
  return Array.from({ length: days }, (_, i) => i + 1);
});

/** 生年月日（"yyyy-MM-dd"）。そろっていなければ "" */
const birthDate = computed(() => {
  if (!form.birthYear || !form.birthMonth || !form.birthDay) return '';
  return `${form.birthYear}-${String(form.birthMonth).padStart(2, '0')}-${String(form.birthDay).padStart(2, '0')}`;
});

/** 年齢 */
const age = computed(() => (birthDate.value ? goals.calcAge(birthDate.value, today) : null));

/** 18歳未満（目標は「標準」に固定） */
const isChild = computed(() => age.value !== null && age.value < 18);

/** BMI が 18.5 未満か */
const bmiTooLow = computed(() => {
  const height = Number(form.heightField);
  const weight = Number(form.weightField);
  return height > 0 && weight > 0 && weight / (height / 100) ** 2 < 18.5; // K03 bmi と同じ式
});

/** 招待リンクを出してよいか（管理メンバー・まだ参加していないファミリー） */
const canInvite = computed(() => member.value && !isHostMember.value && !member.value.uid);

/** 入力チェックのルール（外部設計書 15 のデータバリデーション） */
const schema = computed(() => ({
  displayNameField: {
    required: { id: '15.E01', vars: { 項目名: '家族内で表示する名前' } },
    custom: (value) => (store.members.some((m) => m.id !== member.value?.id && !m.leftAt && m.displayName === value.trim()) ? '15.E03' : null),
  },
  birthYear: { required: { id: '15.E01', vars: { 項目名: '生年月日' } }, custom: () => (birthDate.value ? null : { id: '15.E01', vars: { 項目名: '生年月日' } }) },
  sexSelect: { required: { id: '15.E01', vars: { 項目名: '性別' } } },
  heightField: range('身長（cm）', 50, 250),
  weightField: range('体重（kg）', 2, 300),
}));

function range(label, min, max) {
  const error = { id: '15.E02', vars: { 項目名: label, 最小: min, 最大: max } };
  return { min: { n: min, ...error }, max: { n: max, ...error } };
}

// ---- 画面を開いたときの処理
onMounted(() => {
  // 1. params の id から store.members を探す。"new"・なしなら空の家族にする
  const id = params.id;
  if (!id || id === 'new') return;
  const found = store.members.find((m) => m.id === id);
  if (!found) {
    showError('E99');
    return;
  }
  member.value = found;
  const [y, m, d] = (found.birthDate ?? '').split('-');
  Object.assign(form, {
    displayNameField: found.displayName ?? '',
    typeSeg: found.type === 'family' ? 'family' : 'managed',
    birthYear: y ? Number(y) : '',
    birthMonth: m ? Number(m) : '',
    birthDay: d ? Number(d) : '',
    sexSelect: found.sex ?? '',
    heightField: found.height ?? '',
    weightField: found.weight ?? '',
    activitySeg: found.activityLevel ?? 'normal',
    goalSeg: found.goal ?? 'keep',
    specialCheck: !!found.special,
    allergens: [...(found.allergens ?? [])],
    dislikes: [...(found.dislikes ?? [])],
    lunchTypeSeg: found.lunchType ?? 'none',
    lunchDays: [...(found.lunchDays ?? [])],
  });
  onBirthChange();
});

// ---- ボタンを押したときの動き（関数）
/**
 * 年齢による表示の切り替え
 */
function onBirthChange() {
  if (Number(form.birthDay) > dayOptions.value.length) form.birthDay = '';
  clearMessage();
  if (age.value === null) return;
  // 1. 18歳未満なら目標を「維持する（標準）」に固定して 15.I02 を出す
  if (isChild.value) {
    form.goalSeg = 'keep';
    showInfo('15.I02');
  }
  // 2. 3歳未満なら 15.I01（評価の対象外）を出す
  if (age.value < 3) showInfo('15.I01');
  // 3. 目標値のめやすを goals.calcTargets で計算し直す（画面の確認用。K03 ができるまでは出さない）
  updatePreview();
}

/** 身長・体重を変えたとき：BMI の確認と、めやすの計算し直し */
function onBodyChange() {
  if (bmiTooLow.value && form.goalSeg === 'lose') form.goalSeg = 'keep';
  updatePreview();
}

/** 目標値のめやすを出す（K03 がまだ書けていないときは何も出さない） */
function updatePreview() {
  try {
    targetsPreview.value = birthDate.value ? goals.calcTargets(toMember(), today) : null;
  } catch {
    targetsPreview.value = null;
  }
}

/** アレルギーのチップを押したとき（付ける・外す） */
function toggleAllergen(name) {
  const i = form.allergens.indexOf(name);
  if (i >= 0) form.allergens.splice(i, 1);
  else form.allergens.push(name);
}

/** アレルギー（その他）を足す */
function addOtherAllergen() {
  const name = form.otherAllergenField.trim().slice(0, 20);
  if (name && !form.allergens.includes(name)) form.allergens.push(name);
  form.otherAllergenField = '';
}

/**
 * 苦手な食材の候補
 */
async function onDislikeInput() {
  // 1. PublicData.searchFoods で候補を出し、選んだらチップを足す（20件まで）
  try {
    dislikeCandidates.value = await PublicData.searchFoods(form.dislikeField, 10);
  } catch {
    dislikeCandidates.value = []; // 食品のデータ（foods.json）がまだないとき
  }
}

/** 候補を選んで、苦手な食材に足す */
function addDislike(name) {
  if (form.dislikes.length >= MAX_DISLIKES || form.dislikes.includes(name)) return;
  form.dislikes.push(name);
  form.dislikeField = '';
  dislikeCandidates.value = [];
}

/** 苦手な食材を外す */
function removeDislike(name) {
  form.dislikes = form.dislikes.filter((d) => d !== name);
}

/** 給食の曜日のチップを押したとき */
function toggleLunchDay(day) {
  if (form.lunchTypeSeg === 'none') return;
  const i = form.lunchDays.indexOf(day);
  if (i >= 0) form.lunchDays.splice(i, 1);
  else form.lunchDays.push(day);
  form.lunchDays.sort();
}

/**
 * 保存する
 */
async function onSave() {
  clearMessage();
  // 1. 入力チェック（表示名：必須・10文字・世帯で重ならない 15.E03、生年月日：必須）
  if (setErrors(Validator.validate({ ...form }, schema.value))) return;
  // 2. submit("saveMember", { action: "create" | "update", memberId, member })
  let result;
  try {
    result = await submit('saveMember', {
      action: isNew.value ? 'create' : 'update',
      ...(isNew.value ? {} : { memberId: member.value.id }),
      member: toMember(),
      lunchType: form.lunchTypeSeg,
      lunchDays: form.lunchTypeSeg === 'none' ? [] : [...form.lunchDays],
    }, { showError: false });
  } catch (e) {
    showError(e.messageId ?? 'E99');
    if (e instanceof ApiError && e.fields) setErrors(toFormErrors(e.fields));
    return;
  }
  if (!result) return;
  // 3. STEP2 なら完了の画面へ。それ以外は「保存しました」を出して設定へ
  if (isStep2.value) {
    go('/signup/done');
    return;
  }
  toast('15.I03');
  go('/settings');
}

/**
 * 削除する
 */
async function onDelete() {
  // 1. confirm(15.W02)
  if (!(await confirm('15.W02', { 名前: member.value.displayName }, { danger: true, okLabel: '削除する' }))) return;
  // 2. submit("saveMember", { action: "delete", memberId })
  const result = await submit('saveMember', { action: 'delete', memberId: member.value.id });
  if (!result) return;
  // 3. 設定へ
  go('/settings');
}

/**
 * 招待リンクを送って切り替え
 */
async function onInviteSwitch() {
  // 1. submit("invite", { action: "issue", memberId })
  const result = await submit('invite', { action: 'issue', memberId: member.value.id });
  if (!result) return;
  // 2. 設定画面と同じく、リンク・LINE で送る・コピーを出す
  inviteLink.value = `${location.origin}${import.meta.env.BASE_URL}#/join?c=${encodeURIComponent(result.code)}`;
}

/** 招待リンクをコピーする */
async function copyInvite() {
  try {
    await navigator.clipboard.writeText(inviteLink.value);
    toast('13.I02'); // コピーしました（設定画面と同じメッセージ）
  } catch {
    showError('E99');
  }
}

/** LINE で送る画面を開く */
function shareLine() {
  const message = `おいしん坊の招待リンクです。開いて参加してください。\n${inviteLink.value}`;
  window.open(`https://line.me/R/share?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
}

/** 戻る（STEP2 は完了の画面、それ以外は設定へ） */
function onBack() {
  go(isStep2.value ? '/signup/done' : '/settings');
}

/** 入力欄の値を、API に送る member の形にする */
function toMember() {
  return {
    name: member.value?.name ?? form.displayNameField.trim(),
    displayName: form.displayNameField.trim(),
    type: isHostMember.value ? 'host' : form.typeSeg,
    birthDate: birthDate.value,
    sex: form.sexSelect,
    height: form.heightField === '' ? null : Number(form.heightField),
    weight: form.weightField === '' ? null : Number(form.weightField),
    activityLevel: form.activitySeg,
    goal: isChild.value ? 'keep' : form.goalSeg,
    goalWidth: isChild.value ? 'standard' : (member.value?.goalWidth ?? 'standard'),
    special: form.specialCheck ? (member.value?.special || 'restricted') : null,
    allergens: [...form.allergens],
    dislikes: [...form.dislikes],
  };
}

/** サーバーのエラー（API の項目名）を、この画面の入力欄の id に置きかえる */
function toFormErrors(fields) {
  const out = {};
  for (const [key, error] of Object.entries(fields)) out[FIELD_OF_API[key] ?? key] = error;
  return out;
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <!-- 会員登録の STEP2 のときはステップを出す -->
        <p v-if="isStep2" class="steps">
          <span class="steps__item is-done">1 あなたの情報</span>
          <span class="steps__item is-current">2 家族の登録</span>
          <span class="steps__item">3 完了</span>
        </p>
        <!-- No.2 pageTitle -->
        <h1 class="page-title">{{ isNew ? '家族を追加' : '家族を編集' }}</h1>
      </div>
      <!-- No.1 backButton：‹（戻る） -->
      <button type="button" class="btn btn-ghost" @click="onBack">‹ 戻る</button>
    </header>

    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>

    <section class="card stack">
      <!-- No.4 memberSummary：編集のときだけ -->
      <p v-if="member" class="muted">
        {{ member.displayName }}（{{ isHostMember ? 'ホスト' : member.type === 'family' ? 'ファミリー' : '管理メンバー' }}）
        <template v-if="age !== null">・{{ age }}歳</template>
      </p>

      <!-- No.5 displayNameField：必須／1〜10文字／世帯の中で重ならない -->
      <FormField label="家族内で表示する名前" for-id="displayNameField" :error="errors.displayNameField" hint="ホーム・健康の変化・食事記録で家族に表示します">
        <input id="displayNameField" v-model="form.displayNameField" class="input" maxlength="10" placeholder="ゆい">
      </FormField>

      <!-- No.6 typeSeg：種類（ホスト本人のときは出さない） -->
      <div v-if="!isHostMember" class="field">
        <span class="field-label">種類</span>
        <div class="segmented">
          <label v-for="o in TYPE_OPTIONS" :key="o.value"><input v-model="form.typeSeg" type="radio" :value="o.value"><span>{{ o.label }}</span></label>
        </div>
        <p class="field-hint">ファミリーは自分のスマホで使う人、管理メンバーはホストが代わりに記録する人（小さい子など）</p>
      </div>

      <!-- No.7 inviteSwitchLink：管理メンバー・未参加のファミリーのとき -->
      <div v-if="canInvite" class="stack-sm">
        <button type="button" class="btn btn-link" :disabled="busy" @click="onInviteSwitch">招待リンクを送って切り替え ›</button>
        <div v-if="inviteLink" class="stack-sm">
          <input class="input" :value="inviteLink" readonly aria-label="招待リンク">
          <div class="row">
            <button type="button" class="btn btn-outline btn-sm" @click="copyInvite">コピー</button>
            <button type="button" class="btn btn-outline btn-sm" @click="shareLine">LINE で送る</button>
          </div>
          <p class="field-hint">リンクは24時間有効です</p>
        </div>
      </div>

      <!-- No.8 生年月日（年・月・日）。横に年齢 -->
      <FormField label="生年月日" for-id="birthYear" :error="errors.birthYear">
        <div class="inline-row">
          <select id="birthYear" v-model="form.birthYear" class="input" @change="onBirthChange">
            <option value="">年</option>
            <option v-for="y in yearOptions" :key="y" :value="y">{{ y }}</option>
          </select>
          <select v-model="form.birthMonth" class="input" aria-label="月" @change="onBirthChange">
            <option value="">月</option>
            <option v-for="m in monthOptions" :key="m" :value="m">{{ m }}</option>
          </select>
          <select v-model="form.birthDay" class="input" aria-label="日" @change="onBirthChange">
            <option value="">日</option>
            <option v-for="d in dayOptions" :key="d" :value="d">{{ d }}</option>
          </select>
          <span v-if="age !== null" class="muted">{{ age }}歳</span>
        </div>
      </FormField>

      <!-- No.9 sexSelect：必須 -->
      <FormField label="性別" for-id="sexSelect" :error="errors.sexSelect">
        <select id="sexSelect" v-model="form.sexSelect" class="input">
          <option value="">選んでください</option>
          <option v-for="o in SEX_OPTIONS" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
      </FormField>

      <!-- No.10・11 身長・体重（任意） -->
      <FormField label="身長（cm・任意）" for-id="heightField" :error="errors.heightField" :hint="form.heightField === '' ? text('02.I01') : ''">
        <input id="heightField" v-model="form.heightField" type="number" step="0.1" class="input" @change="onBodyChange">
      </FormField>
      <FormField label="体重（kg・任意）" for-id="weightField" :error="errors.weightField" :hint="form.weightField === '' ? text('02.I01') : ''">
        <input id="weightField" v-model="form.weightField" type="number" step="0.1" class="input" @change="onBodyChange">
      </FormField>

      <!-- No.12〜15 くわしい設定（活動量・目標・妊娠中など）。最初は閉じておく -->
      <details class="stack">
        <summary class="field-label">くわしい設定（活動量：{{ ACTIVITY_OPTIONS.find((o) => o.value === form.activitySeg)?.label }}）</summary>
        <div class="field">
          <span class="field-label">普段の活動量</span>
          <div class="segmented">
            <label v-for="o in ACTIVITY_OPTIONS" :key="o.value"><input v-model="form.activitySeg" type="radio" :value="o.value" @change="updatePreview"><span>{{ o.label }}</span></label>
          </div>
        </div>
        <div :class="['field', { 'has-error': errors.goalSeg }]">
          <span class="field-label">目標</span>
          <div class="segmented">
            <label v-for="o in GOAL_OPTIONS" :key="o.value">
              <input v-model="form.goalSeg" type="radio" :value="o.value" :disabled="isChild || (o.value === 'lose' && bmiTooLow)" @change="updatePreview"><span>{{ o.label }}</span>
            </label>
          </div>
          <p v-if="isChild" class="field-hint">{{ text('15.I02') }}</p>
          <p v-else-if="bmiTooLow" class="field-hint">{{ text('15.W01') }}</p>
          <p class="field-error">{{ errors.goalSeg }}</p>
        </div>
        <label class="checkbox">
          <input id="specialCheck" v-model="form.specialCheck" type="checkbox">
          妊娠中・授乳中・食事制限がある
        </label>
        <p v-if="form.specialCheck" class="field-hint">{{ text('02.W02') }}</p>
      </details>

      <!-- 目標値のめやす（K03 ができると出る） -->
      <p v-if="targetsPreview?.energy" class="muted">1日の目標のめやす：{{ Math.round(targetsPreview.energy) }} kcal（保存するとサーバーで計算し直します）</p>

      <!-- No.16・17 アレルギー（特定原材料8品目＋その他） -->
      <div class="field">
        <span class="field-label">アレルギー（タップして選ぶ）</span>
        <div class="row">
          <button v-for="name in ALLERGENS" :key="name" type="button" :class="['chip', { 'is-selected': form.allergens.includes(name) }]" @click="toggleAllergen(name)">{{ name }}</button>
          <button v-for="name in form.allergens.filter((a) => !ALLERGENS.includes(a))" :key="name" type="button" class="chip is-selected" @click="toggleAllergen(name)">{{ name }} ×</button>
        </div>
        <div class="inline-row">
          <input v-model="form.otherAllergenField" class="input" maxlength="20" placeholder="その他（例：キウイ）" aria-label="その他のアレルギー" @keydown.enter.prevent="addOtherAllergen">
          <button type="button" class="btn btn-outline btn-sm" @click="addOtherAllergen">足す</button>
        </div>
        <p class="field-hint">⚠ 登録した食材を使うレシピは、献立・入れ替えの候補・おすすめに出てきません。みんなのレシピで見つけたときは、レシピに注意を表示します</p>
      </div>

      <!-- No.18 苦手な食材（成分表の食品から選ぶ・20件まで） -->
      <div class="field">
        <label class="field-label" for="dislikeField">苦手な食材（{{ form.dislikes.length }}／{{ MAX_DISLIKES }}）</label>
        <div v-if="form.dislikes.length" class="row">
          <button v-for="name in form.dislikes" :key="name" type="button" class="chip is-selected" @click="removeDislike(name)">{{ name }} ×</button>
        </div>
        <input id="dislikeField" v-model="form.dislikeField" class="input" placeholder="食材の名前を2文字以上（例：ピーマン）" :disabled="form.dislikes.length >= MAX_DISLIKES" @input="onDislikeInput">
        <div v-if="dislikeCandidates.length" class="row">
          <button v-for="food in dislikeCandidates" :key="food.id ?? food.name" type="button" class="chip" @click="addDislike(food.name)">{{ food.name }}</button>
        </div>
      </div>

      <!-- No.19・20 給食 -->
      <div class="field">
        <span class="field-label">給食の種類</span>
        <div class="segmented">
          <label v-for="o in LUNCH_OPTIONS" :key="o.value"><input v-model="form.lunchTypeSeg" type="radio" :value="o.value"><span>{{ o.label }}</span></label>
        </div>
      </div>
      <div class="field">
        <span class="field-label">給食がある曜日</span>
        <div class="row">
          <button v-for="d in WEEKDAYS" :key="d.value" type="button" :disabled="form.lunchTypeSeg === 'none'" :class="['chip', { 'is-selected': form.lunchDays.includes(d.value) }]" @click="toggleLunchDay(d.value)">{{ d.label }}</button>
        </div>
        <p class="field-hint">選んだ曜日は、昼食に給食を自動で記録します</p>
      </div>

      <!-- No.21・22・3 ボタン -->
      <div class="row-between">
        <button v-if="member && !isHostMember" type="button" class="btn btn-danger" :disabled="busy" @click="onDelete">この家族を削除</button>
        <span v-else />
        <div class="row">
          <button type="button" class="btn btn-outline" @click="onBack">{{ isStep2 ? 'あとで登録する' : 'キャンセル' }}</button>
          <button type="button" class="btn btn-primary" :disabled="busy" @click="onSave">保存する</button>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* 生年月日の年・月・日や、入力欄とボタンを横に並べる */
.inline-row { display: flex; gap: var(--space-2); align-items: center; }
.inline-row .input { width: auto; flex: 1; min-width: 0; }
</style>
