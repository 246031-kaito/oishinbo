/**
 K03 goals.js — 目標値の計算
 内部設計書 Ver.1.12「K03 goals.js」のひな形。中身はシートの「処理内容詳細」を見て書く。

 処理概要：家族ごとの1日の目標（エネルギー・たんぱく質・脂質・炭水化物・食物繊維・カルシウム・鉄・食塩）を、
 年齢・性別・身長・体重・活動量・目標から計算する。18歳未満は成長に必要な量（食事摂取基準の推定エネルギー必要量）に固定する。

 使われているシート：C06 appStore.js、P03 SignUpView.vue、P04 MemberEditView.vue、F01 createHousehold.js、F02 saveMember.js
 利用するモジュール（実装するときに import する）：./data/dri.json（日本人の食事摂取基準の表）
   import DRI from './data/dri.json' with { type: 'json' };  （画面でもサーバーでも同じ書き方で読める）
 実行環境：ブラウザと Cloud Functions の両方（同じファイルを読み込む。画面からは import … from "@shared/〇〇.js" で読む）
 */

import DRI from './data/dri.json' with { type: 'json' };

/**
 身体活動レベル
 @type {Object}
 初期値：{ low: 1.5, normal: 1.75, high: 2.0 }（実装するときに入れる）
 */
const ACTIVITY = { low: 1.5, normal: 1.75, high: 2.0 };

/**
 kcal/日。目標の強さ「ゆるめ」は半分
 @type {Object}
 初期値：{ keep: 0, lose: -250, gain: 250 }（実装するときに入れる）
 */
const GOAL = { keep: 0, lose: -250, gain: 250 };

//小数第一位に収める
function round1(value){
  return Math.round(value * 10)/10;
}

//性別の表記を 'male' / 'female' に揃える
function normalizeSex(sex) {
  if (!sex) return null;
  const v = String(sex).trim().toLowerCase();
  if (['female', 'f', 'woman', '女', '女性'].includes(v)) return 'female';
  if (['male', 'm', 'man', '男', '男性'].includes(v)) return 'male';
  return null;
}

//年齢に合う dri.json の年齢区分オブジェクトを探す
function findAgeEntry(age) {
  if (typeof age !== 'number' || Number.isNaN(age)) return null;
  return DRI.ages.find((entry) => age >= entry.min && age <= entry.max) ?? null;
}

//基礎代謝量（kcal/日）を計算する（国立健康・栄養研究所の式）
function calcBmr(age, sex, height, weight) {
  const constant = sex === 'female' ? 0.9708 : 0.4235;
  return (0.0481 * weight + 0.0234 * height - 0.0138 * age - constant) * 1000 / 4.186;
}

//目標の調整量（「ゆるめ」なら半分）を出す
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

/**
 年齢
 @param {string} birthDate
 @param {string} todayKey
 @returns {number}
 処理内容詳細：内部設計書 Ver.1.12「K03 goals.js」
 */
function calcAge(birthDate, todayKey) {
  //1.年の差を出し、今年の誕生日がまだなら1を引く（"yyyy-MM-dd" の文字列のまま比べる）
  if (!birthDate || !todayKey) return null;
  const age = Number(todayKey.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return todayKey.slice(5) < birthDate.slice(5) ? age - 1 : age;
}

/**
 身長・体重が空欄のとき
 @param {number} age
 @param {string} sex
 @returns {{ height, weight }}
 処理内容詳細：内部設計書 Ver.1.12「K03 goals.js」
 */
function defaultBody(age, sex) {
  //1.dri.jsonの年齢・性別ごとの参照体位（平均）を返す
  const s = normalizeSex(sex) ?? 'male';
  const entry = findAgeEntry(age) ?? DRI.ages[DRI.ages.length - 1];
  const { height, weight } = entry[s];
  return { height, weight };
}

/**
 BMI
 @param {number} height
 @param {number} weight
 @returns {number}
 処理内容詳細：内部設計書 Ver.1.12「K03 goals.js」
 */
function bmi(height, weight) {
  //1.weight÷(height÷100)×2を小数1桁で返す（18.5未満なら「体重を減らす」を選べない）
  if (!height || !weight) return 0;
  const heightMeters = height / 100;
  return round1(weight / (heightMeters * heightMeters));
}

/**
 1日の目標
 @param {Object} member
 @param {string} todayKey
 @returns {Object}
 処理内容詳細：内部設計書 Ver.1.12「K03 goals.js」
 */
function calcTargets(member, todayKey) {
  if (!member) return null;

  //1.年齢を出し、3歳未満はnull(評価の対象外)
  const birthDate = member.birthDate ?? member.birthday;
  const age = calcAge(birthDate, todayKey);
  if (age === null || age < 3) return null;

  //性別が未設定・不正な場合はnullを返す
  const sex = normalizeSex(member.sex);
  if (!sex) return null;

  const entry = findAgeEntry(age) ?? DRI.ages[DRI.ages.length - 1];
  const driBase = entry[sex];

  //2.身長・体重がなければdefaultBody
  const bodyDefault = defaultBody(age, sex);
  const height =
    typeof member.height === 'number' && !Number.isNaN(member.height) && member.height > 0
      ? member.height
      : bodyDefault.height;
  const weight =
    typeof member.weight === 'number' && !Number.isNaN(member.weight) && member.weight > 0
      ? member.weight
      : bodyDefault.weight;

  //3.18歳以上:基礎代謝(国立健康・栄養研究所の式) × ACTIVITY + GOAL でエネルギーを出す。18歳未満は dri.json の推定エネルギー必要量。
  const rawActivity = member.activityLevel ?? member.activity;
  const activityFactor = Object.prototype.hasOwnProperty.call(ACTIVITY, rawActivity)
    ? ACTIVITY[rawActivity]
    : ACTIVITY.normal;

  let energy;
  if (age >= 18) {
    const bmr = calcBmr(age, sex, height, weight);
    const goalDelta = calcGoalDelta(member);
    energy = Math.round(bmr * activityFactor + goalDelta);
  } else {
    energy = Math.round(driBase.energy ?? 0);
  }

  //4.たんぱく質・脂質・炭水化物はエネルギー比(13〜20%・20〜30%・50〜65%の中央)からgにする。食物繊維・カルシウム・鉄・食塩は dri.json の年齢・性別の値(specialは参考表示のみ)。
  const protein = round1((energy * 0.165) / 4);
  const fat = round1((energy * 0.25) / 9);
  const carbs = round1((energy * 0.575) / 4);

  const fiber = round1(driBase.fiber ?? 0);
  const calcium = round1(driBase.calcium ?? 0);
  const iron = round1(driBase.iron ?? 0);
  const salt = round1(driBase.salt ?? 0);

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