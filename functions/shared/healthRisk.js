/**
K04 healthRisk.js — 病気のリスクの目安
内部設計書 Ver.1.12「K04 healthRisk.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
*
処理概要：「わが家の健康の変化」で出す病気のリスクの目安を、研究の数値にあてはめて計算する。診断ではなく目安であることを画面に必ず出す。大人のみが対象。
*
使われているシート：P14 HealthView.vue、F11 monthlyHealth.js
実行環境：ブラウザと Cloud Functions の両方（同じファイルを読み込む。画面からは import … from "@shared/〇〇.js" で読む）
*/

/**
aune2017：野菜・果物200g/日ごとに 心臓病 RR0.92・脳卒中 RR0.84。reynolds2019：食物繊維8g/日ごとに 5〜27%低い。mhlw：食塩の目標量（男性7.5g・女性6.5g未満）
@type {Object}
*/
const SOURCES = {
  aune2017: {
    id: 'aune2017',
    unitGram: 200,
    heartDiseaseRR: 0.92,
    strokeRR: 0.84,
    //P14出典ダイアログ用（設計書・画面仕様に合わせて調整してください）
    title: 'Aune et al. (2017)',
    summary: '野菜・果物摂取量（200g/日あたり）と心血管疾患・がん・全死亡リスクの用量反応メタアナリシス',
    method: '野菜・果物摂取の増加量（g）を200g単位に換算し、相対リスク（RR）の累乗から変化率の目安を算出しています。',
  },
  reynolds2019: {
    id: 'reynolds2019',
    unitGram: 8,
    minReductionPct: 5,
    maxReductionPct: 27,
    title: 'Reynolds et al. (2019)',
    summary: '食物繊維・全粒穀物の摂取量と非感染性疾患リスクのシステマティックレビューおよびメタアナリシス',
    method: '食物繊維の増加量（g）をもとに変化率の目安を算出しています。研究の1単位（8g/日）を上限とし、最大で約−5〜−27%で止めています。',
  },
  mhlw: {
    id: 'mhlw',
    saltTarget: {
      male: 7.5,
      female: 6.5,
    },
    title: '厚生労働省「日本人の食事摂取基準」',
    summary: '生活習慣病の重症化予防を目的とした食塩摂取量の目標量（成人・1日あたり）',
    method: '現在の食塩摂取量（g/日）と、大人の目標量の平均（saltTargetG）の差分から、目標までの残り目安（g）を算出しています。',
  },
};

//数値を小数第1位に丸める補助関数
function round1(num) {
  return Math.round(num * 10) / 10;
}

//正の数（増えた量）を取り出す 増えていなければ0を返す
function getPositiveNumber(val) {
  if (typeof val === 'number' && !Number.isNaN(val) && val > 0) {
    return val;
  }
  return 0;
}

/**
リスクの目安を出す
@param {{ vegFruitG?: number, fiberG?: number, saltG?: number, saltTargetG?: number }} changes（大人の1日平均の変化・現在の量・目標）
@returns {Array<{ disease, value, text, sourceId }>}
処理内容詳細：内部設計書 Ver.1.12「K04 healthRisk.js」
 */
function estimate(changes) {
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) {
    return [];
  }

  const results = [];

  //1.脳卒中・心臓病：RRの(野菜・果物の増えた量÷200)乗を計算し、(1-値)×100を約-5％の形にする。野菜・果物が増えていなければならない。
  const vegIncrease = getPositiveNumber(changes.vegFruitG);

  if (vegIncrease > 0) {
    const steps = vegIncrease / SOURCES.aune2017.unitGram;
    //脳卒中
    const strokeRrPow = Math.pow(SOURCES.aune2017.strokeRR, steps);
    const strokePct = round1((1 - strokeRrPow) * 100);
    const strokeVal = -strokePct;
    results.push(
      {
        disease: '脳卒中',
        value: strokeVal,
        text: `約 ${strokeVal}%`,
        sourceId: SOURCES.aune2017.id,
      }
    );
    //心臓病
    const heartRrPow = Math.pow(SOURCES.aune2017.heartDiseaseRR, steps);
    const heartPct = round1((1 - heartRrPow) * 100);
    const heartVal = -heartPct;
    results.push(
      {
        disease: '心臓病',
        value: heartVal,
        text: `約 ${heartVal}%`,
        sourceId: SOURCES.aune2017.id,
      }
    );
  }

  //2.2型糖尿病・大腸がん：食物繊維の増えた量（上限8g）÷8×5～27％を範囲で出す
  const fiberIncrease = Math.min(
    SOURCES.reynolds2019.unitGram,
    getPositiveNumber(changes.fiberG)
  );

  if (fiberIncrease > 0) {
    const scale = fiberIncrease / SOURCES.reynolds2019.unitGram;
    const minVal = -round1(SOURCES.reynolds2019.minReductionPct * scale);
    const maxVal = -round1(SOURCES.reynolds2019.maxReductionPct * scale);

    for (const disease of ['2型糖尿病', '大腸がん']) {
      results.push({
        disease,
        value: { min: maxVal, max: minVal },
        text: `約 ${maxVal}〜${minVal}%`,
        sourceId: SOURCES.reynolds2019.id,
      });
    }
  }

  //3.高血圧：％では出さず、食塩の目標まであと何gかを出す（saltTargetG は F11 から受け取る）
  const currentSalt = changes.saltG;
  const targetSalt = changes.saltTargetG;
  if (
    typeof currentSalt === 'number' && !Number.isNaN(currentSalt) &&
    typeof targetSalt === 'number' && !Number.isNaN(targetSalt)
  ) {
    const remainingG = round1(Math.max(0, currentSalt - targetSalt));
    results.push(
      {
        disease: '高血圧',
        value: remainingG,
        text: remainingG === 0 ? '目標達成(0g)' : `目標まであと ${remainingG}g`,
        sourceId: SOURCES.mhlw.id,
      }
    );
  }

  //4.それぞれにsourceIdを付けて返す
  return results;
}

export { SOURCES, estimate };