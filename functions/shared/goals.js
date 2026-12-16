/**
 * K03 goals.js — 目標値の計算
 * 内部設計書 Ver.1.12「K03 goals.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：家族ごとの1日の目標（エネルギー・たんぱく質・脂質・炭水化物・食物繊維・カルシウム・鉄・食塩）を、
 * 年齢・性別・身長・体重・活動量・目標から計算する。18歳未満は成長に必要な量（食事摂取基準の推定エネルギー必要量）に固定する。
 *
 * 使われているシート：C06 appStore.js、P03 SignUpView.vue、P04 MemberEditView.vue、F01 createHousehold.js、F02 saveMember.js
 * 利用するモジュール（実装するときに import する）：./data/dri.json（日本人の食事摂取基準の表）
 *   import DRI from './data/dri.json' with { type: 'json' };  （画面でもサーバーでも同じ書き方で読める）
 * 実行環境：ブラウザと Cloud Functions の両方（同じファイルを読み込む。画面からは import … from "@shared/〇〇.js" で読む）
 */

import DRI from './data/dri.json' with { type: 'json' };

/**
 * 身体活動レベル
 * @type {Object}
 * 初期値：{ low: 1.5, normal: 1.75, high: 2.0 }（実装するときに入れる）
 */
let ACTIVITY = {low: 1.5, normal: 1.75, high: 2.0};

/**
 * kcal/日。目標の強さ「ゆるめ」は半分
 * @type {Object}
 * 初期値：{ keep: 0, lose: -250, gain: 250 }（実装するときに入れる）
 */
let GOAL = { keep: 0, lose: -250, gain: 250 };

//小数第一位に収める
function round1(value){
  return Math.round(value * 10)/10;
}

// 性別の表記を 'male' / 'female' に揃える
function normalizeSex(sex) {
  if (!sex) return 'male';
  const v = String(sex).trim().toLowerCase();
  if (['female', 'f', 'woman', '女', '女性'].includes(v)) return 'female';
  return 'male';
}

// 年齢に合う dri.json の年齢区分オブジェクトを探す
function findAgeEntry(age) {
  if (typeof age !== 'number' || Number.isNaN(age)) return null;
  return DRI.ages.find((entry) => age >= entry.min && age <= entry.max) ?? null;
}

// 基礎代謝量（kcal/日）を計算する（年齢・性別・体重から算出）
function calcBmr(age, sex, weight) {
  const s = normalizeSex(sex);
  if (s === 'male') {
    if (age < 30) return 24.0 * weight;
    if (age < 50) return 22.3 * weight;
    return 21.5 * weight;
  }
  if (age < 30) return 22.1 * weight;
  if (age < 50) return 21.7 * weight;
  return 20.7 * weight;
}

// 目標の調整量（「ゆるめ」なら半分）を出す
function calcGoalDelta(member) {
  const goalKey = Object.prototype.hasOwnProperty.call(GOAL, member.goal) ? member.goal : 'keep';
  let delta = GOAL[goalKey];

  const width = String(member.goalWidth ?? member.goalPace ?? member.pace ?? '')
    .trim()
    .toLowerCase();
  if (['loose', 'mild', 'low', 'half', 'ゆるめ', '弱'].includes(width)) {
    delta *= 0.5;
  }
  return delta;
}

// 妊娠・授乳などの特殊条件の付加量を取り出す
function getSpecialDelta(member) {
  const key = member.special ?? member.specialCondition ?? member.condition;
  if (key && DRI.special && Object.prototype.hasOwnProperty.call(DRI.special, key)) {
    return DRI.special[key];
  }
  return {};
}

/**
 * 年齢
 * @param {string} birthDate
 * @param {string} todayKey
 * @returns {number}
 * 処理内容詳細：内部設計書 Ver.1.12「K03 goals.js」
 */
function calcAge(birthDate, todayKey) {
  //1.年の差を出し、今年の誕生日がまだなら1を引く（"yyyy-MM-dd" の文字列のまま比べる）
  if (!birthDate || !todayKey) return null;
  const age = Number(todayKey.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return todayKey.slice(5) < birthDate.slice(5) ? age - 1 : age;
}

/**
 * 身長・体重が空欄のとき
 * @param {number} age
 * @param {string} sex
 * @returns {{ height, weight }}
 * 処理内容詳細：内部設計書 Ver.1.12「K03 goals.js」
 */
function defaultBody(age, sex) {
  //1.dri.joinの年齢・性別ごとの参照体位（平均）を返す
  const s = normalizeSex(sex);
  const entry = findAgeEntry(age) ?? DRI.ages[DRI.ages.length - 1];
  const {height, weight} = entry[s];
  return {height, weight};
}

/**
 * BMI
 * @param {number} height
 * @param {number} weight
 * @returns {number}
 * 処理内容詳細：内部設計書 Ver.1.12「K03 goals.js」
 */
function bmi(height, weight) {
  //1.weight÷(hight÷100)×2を小数1桁で返す()18.5未満なら「体重を減らす」を選べない
  if(!height || !weight) return 0;
  const  heightMeters = height/100;
  return round1(weight/(heightMeters*heightMeters));
}

/**
 * 1日の目標
 * @param {Object} member
 * @param {string} todayKey
 * @returns {Object}
 * 処理内容詳細：内部設計書 Ver.1.12「K03 goals.js」
 */
function calcTargets(member, todayKey) {
  if (!member) return null;

  //1.年齢を出し、3 歳未満は null(評価の対象外)
  const birthDate = member.birthDate ?? member.birthday;
  const age = calcAge(birthDate, todayKey);
  if (age === null || age < 3) return null;

  const sex = normalizeSex(member.sex);
  const entry = findAgeEntry(age) ?? DRI.ages[DRI.ages.length - 1];
  const driBase = entry[sex];

  //2.身長・体重がなければ defaultBody
  const bodyDefault = defaultBody(age, sex);
  const weight =
    typeof member.weight === 'number' && !Number.isNaN(member.weight) && member.weight > 0
      ? member.weight
      : bodyDefault.weight;

  //3.18 歳以上:基礎代謝(国立健康・栄養研究所の式)× ACTIVITY + GOAL でエネルギーを出す。18 歳未満は dri.json の推定エネルギー必要量。
  const rawActivity = member.activityLevel ?? member.activity;
  const activityFactor = Object.prototype.hasOwnProperty.call(ACTIVITY, rawActivity)
    ? ACTIVITY[rawActivity]
    : ACTIVITY.normal;
  const specialDelta = getSpecialDelta(member);

  let energy;
  if (age >= 18) {
    const bmr = calcBmr(age, sex, weight);
    const goalDelta = calcGoalDelta(member);
    energy = Math.round(bmr * activityFactor + goalDelta + (specialDelta.energy ?? 0));
  } else {
    energy = Math.round((driBase.energy ?? 0) + (specialDelta.energy ?? 0));
  }

  //4.たんぱく質・脂質・炭水化物はエネルギー比(13〜20%・20〜30%・50〜65%の中央)から g にする。食物繊維・カルシウム・鉄・食塩は dri.json の年齢・性別の値(妊娠中・授乳中は付加量を足す)。
  const protein = round1((energy * 0.165) / 4);
  const fat = round1((energy * 0.25) / 9);
  const carbs = round1((energy * 0.575) / 4);

  const fiber = round1((driBase.fiber ?? 0) + (specialDelta.fiber ?? 0));
  const calcium = round1((driBase.calcium ?? 0) + (specialDelta.calcium ?? 0));
  const iron = round1((driBase.iron ?? 0) + (specialDelta.iron ?? 0));
  const salt = round1((driBase.salt ?? 0) + (specialDelta.salt ?? 0));

  return {
    energy,
    protein,
    fat,
    carbs,
    fiber,
    calcium,
    iron,
    salt,
  };
}

export { calcAge, calcTargets, defaultBody, bmi };
