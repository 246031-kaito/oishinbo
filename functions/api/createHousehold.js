/**
 * F01 createHousehold.js — 会員登録（世帯とホストの作成）
 * 内部設計書 Ver.1.12「F01 createHousehold.js」・API入出力項目 F01・トランザクション仕様 T05
 *
 * 処理概要：会員登録のステップ1。世帯とホストのメンバーを作り、目標値を計算して保存する。画面：07 会員登録（P03 SignUpView.vue）。
 *
 * 送る値（requestId のほか）：
 *   householdName・name・displayName・birthDate・sex（必須）
 *   height・weight・activityLevel・goal・goalWidth・special・allergens・dislikes（なくてもよい）
 * 返す値：{ householdId, memberId }（本人の2回目の送信でも同じ値）
 * エラー：400（入力。fields に項目ごとのメッセージ）・409 E93（ほかの世帯に入っている）・401 E90
 */

import { db, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest, log } from '../lib/http.js';
import { calcAge, calcTargets } from '../shared/goals.js';
import { todayKey } from '../shared/dateJst.js';

/** 選べる値（API入出力項目 F01・データ項目定義） */
const SEX = ['male', 'female'];
const ACTIVITY = ['low', 'normal', 'high'];
const GOAL = ['keep', 'lose', 'gain'];
const GOAL_WIDTH = ['standard', 'loose'];

/** 数の範囲（画面 P03 の入力チェックと同じ） */
const RANGE = {
  age: { min: 18, max: 120, label: '年齢' },
  height: { min: 100, max: 250, label: '身長（cm）' },
  weight: { min: 20, max: 300, label: '体重（kg）' },
};

/**
 * 世帯とホストを作る
 * @param {Object} body 画面から送られた JSON（requestId は L03 wrap が確かめ済み）
 * @param {Object} ctx L03 wrap が作る（uid・householdId・member・isHost・isAdmin・deadline・requestId）
 * @returns {Promise<{ householdId: string, memberId: string }>}
 * @throws {ApiError} 400（入力）・409 E93（ほかの世帯に入っている）
 */
export async function handler(body, ctx) {
  // 1. ログインの確認は L03 wrap（index.js の { allowUnverified: true }）が済ませている
  const uid = ctx.uid;
  const today = todayKey();

  // 2. 入力を外部設計書 07 のルールで確かめる（画面と同じチェックをサーバーでも行う）
  const input = validate(body, today);

  // 3. goals.calcTargets でホストの目標を出す
  const targets = makeTargets(input, today, ctx);

  // 4. トランザクション（T05）：users/{uid} を読み、世帯がなければ4つと受付の記録を一度に書く
  const userRef = db.doc(`users/${uid}`);
  return db.runTransaction(async (tx) => {
    const userSnap = await tx.get(userRef);
    const existingId = userSnap.exists ? userSnap.get('householdId') : null;

    // 世帯がもうある：ホストが自分なら2回目の送信として今の世帯を返す。ほかの世帯なら 409
    if (existingId) {
      const houseSnap = await tx.get(db.doc(`households/${existingId}`));
      if (!houseSnap.exists || houseSnap.get('hostUid') !== uid) throw new ApiError(409, 'E93');
      const memberSnap = await tx.get(
        db.collection(`households/${existingId}/members`).where('uid', '==', uid).limit(1),
      );
      const result = { householdId: existingId, memberId: memberSnap.empty ? null : memberSnap.docs[0].id };
      finishRequest(tx, ctx, result);
      return result;
    }

    // 世帯がない：households・members・goalHistory・users を書く
    const houseRef = db.collection('households').doc();
    const memberRef = houseRef.collection('members').doc();
    const now = FieldValue.serverTimestamp();

    tx.set(houseRef, {
      name: input.householdName,
      hostUid: uid,
      settings: { showProgress: true, progressIncludeManaged: false },
      createdAt: now,
    });
    tx.set(memberRef, {
      type: 'host',
      uid,
      name: input.name,
      displayName: input.displayName,
      birthDate: input.birthDate,
      sex: input.sex,
      height: input.height,
      weight: input.weight,
      activityLevel: input.activityLevel,
      goal: input.goal,
      goalWidth: input.goalWidth,
      special: input.special,
      allergens: input.allergens,
      dislikes: input.dislikes,
      lunchType: null,
      lunchDays: [],
      vacations: [],
      cancelledLunch: [],
      // 1日の目標（F02 saveMember と同じく member にも持つ。L05・P08 などはここを先に読む）
      targets: targets ?? null,
      createdAt: now,
    });
    if (targets) {
      tx.set(memberRef.collection('goalHistory').doc(today), { date: today, targets, createdAt: now });
    }
    // settings は今ある値を消さないよう merge で書く（初めての人は showNotice: true になる）
    tx.set(userRef, { householdId: houseRef.id, settings: { showNotice: true } }, { merge: true });

    // 5. { householdId, memberId } を返す（受付の記録も同じトランザクションで「処理済み」にする）
    const result = { householdId: houseRef.id, memberId: memberRef.id };
    finishRequest(tx, ctx, result);
    return result;
  });
}

/**
 * 入力を確かめて、保存する形にそろえる
 * @param {Object} body
 * @param {string} today "yyyy-MM-dd"
 * @returns {Object} そろえた値
 * @throws {ApiError} 400（fields に { 項目名: { id, vars } }）
 */
function validate(body, today) {
  const fields = {};
  const required = (key, label) => {
    fields[key] = { id: '02.E01', vars: { 項目名: label } };
  };
  const range = (key, { min, max, label }) => {
    fields[key] = { id: '02.E06', vars: { 項目名: label, 最小: min, 最大: max } };
  };

  // 文字（前後の空白を取る）。必須と文字数
  const householdName = text(body.householdName);
  const name = text(body.name);
  const displayName = text(body.displayName);
  if (!householdName) required('householdName', '世帯名');
  else if (householdName.length > 20) range('householdName', { min: 1, max: 20, label: '世帯名（文字数）' });
  if (!name) required('name', 'お名前');
  else if (name.length > 20) range('name', { min: 1, max: 20, label: 'お名前（文字数）' });
  if (!displayName) required('displayName', '家族内で表示する名前');
  else if (displayName.length > 10) range('displayName', { min: 1, max: 10, label: '家族内で表示する名前（文字数）' });

  // 生年月日（"yyyy-MM-dd" で本当にある日）と年齢（ホストは18歳以上）
  const birthDate = text(body.birthDate);
  if (!isDateKey(birthDate) || birthDate > today) required('birthDate', '生年月日');
  else {
    const age = calcAge(birthDate, today);
    if (age < RANGE.age.min || age > RANGE.age.max) range('birthDate', RANGE.age);
  }

  // 性別
  const sex = text(body.sex);
  if (!SEX.includes(sex)) required('sex', '性別');

  // 身長・体重（空なら null。計算のときに食事摂取基準の参照体位で補う）
  const height = num(body.height);
  const weight = num(body.weight);
  if (Number.isNaN(height) || (height !== null && (height < RANGE.height.min || height > RANGE.height.max))) range('height', RANGE.height);
  if (Number.isNaN(weight) || (weight !== null && (weight < RANGE.weight.min || weight > RANGE.weight.max))) range('weight', RANGE.weight);

  // 活動量・目標・目標の強さ（空ならふつう・維持・標準。"mid" は "normal" と同じに扱う）
  let activityLevel = text(body.activityLevel) || 'normal';
  if (activityLevel === 'mid') activityLevel = 'normal';
  if (!ACTIVITY.includes(activityLevel)) required('activityLevel', '普段の活動量');
  const goal = text(body.goal) || 'keep';
  if (!GOAL.includes(goal)) required('goal', '目標');
  const goalWidth = text(body.goalWidth) || 'standard';
  if (!GOAL_WIDTH.includes(goalWidth)) required('goalWidth', '目標の強さ');

  if (Object.keys(fields).length) {
    const first = Object.values(fields)[0];
    throw new ApiError(400, first.id, { fields });
  }

  // BMI が 18.5 未満なら「体重を減らす」は選べない（02.W01。K03 bmi と同じ式）
  if (goal === 'lose' && height && weight && weight / (height / 100) ** 2 < 18.5) {
    throw new ApiError(400, '02.W01', { fields: { goal: '02.W01' } });
  }

  return {
    householdName,
    name,
    displayName,
    birthDate,
    sex,
    height,
    weight,
    activityLevel,
    goal,
    goalWidth,
    special: text(body.special).slice(0, 20) || null,
    allergens: list(body.allergens),
    dislikes: list(body.dislikes),
  };
}

/**
 * ホストの1日の目標を出す（K03 calcTargets）
 * K03 がまだ書けていない（「未実装」で止まる）あいだだけは、目標なしで世帯を作れるようにする。
 * K03 ができたら、この try - catch はそのままでよい（未実装のエラーが出なくなるだけ）。
 * @returns {Object|null}
 */
function makeTargets(input, today, ctx) {
  try {
    return calcTargets(input, today) ?? null;
  } catch (e) {
    if (!String(e?.message ?? '').startsWith('未実装')) throw e;
    log('WARN', { fn: 'createHousehold', requestId: ctx.requestId, uid: ctx.uid, msg: 'K03 calcTargets が未実装のため、目標（goalHistory）を書かずに世帯を作った' });
    return null;
  }
}

/** 文字にして前後の空白を取る（文字でなければ ""） */
function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/** 数にする（空なら null、数でなければ NaN） */
function num(value) {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
}

/** 文字の並びにする（空・重なりを除き、30個・各20文字まで） */
function list(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(text).filter(Boolean).map((s) => s.slice(0, 20)))].slice(0, 30);
}

/** "yyyy-MM-dd" で、本当にある日か */
function isDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}