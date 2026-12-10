/**
 * K04 healthRisk.js — 病気のリスクの目安
 * 内部設計書 Ver.1.12「K04 healthRisk.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：「わが家の健康の変化」で出す病気のリスクの目安を、研究の数値にあてはめて計算する。診断ではなく目安であることを画面に必ず出す。大人のみが対象。
 *
 * 使われているシート：P14 HealthView.vue、F11 monthlyHealth.js
 * 実行環境：ブラウザと Cloud Functions の両方（同じファイルを読み込む。画面からは import … from "@shared/〇〇.js" で読む）
 */

/**
 * aune2017：野菜・果物200g/日ごとに 心臓病 RR0.92・脳卒中 RR0.84。reynolds2019：食物繊維8g/日ごとに 5〜27%低い。mhlw：食塩の目標量（男性7.5g・女性6.5g未満）
 * @type {Object}
 */
const SOURCES = {
  aune2017:{
    id: 'AUNE2017',
    unitGram: 200,
    heartDiseasePR: 0.92,
    strokePR: 0.84,
  },
  reynolds2019: {
    id: 'reynolds2019',
    unitGram: 8,
    minReductionPct: 5,
    maxReductionPct: 27,
  },
  mhlw: {
    id: 'mhlw',
    saltTarget:{
      male: 7.5,
      female: 6.5,
    },
  },
};

//数値を小数第1位に丸める補助関数
function round1(num) {
  return Math.round(num * 10) / 10;
}

//増えた量（正の数）を取り出す 増えていなければ0を返す
function getPositiveChange(changes, keys){
  for(const key of keys){
    const val = changes?.[key];
    if (typeof val === 'number' && !Number.isNaN(val) && val > 0){
      return val;
    }
  }
  return 0;
}

/**
 * リスクの目安を出す
 * @param {Object} changes （大人の1日平均の変化）
 * @returns {Array<{ disease, value, text, sourceId }>}
 * 処理内容詳細：内部設計書 Ver.1.12「K04 healthRisk.js」
 */
function estimate(changes) {
   if(!changes || typeof changes !== 'object'){
    return [];
   }

   const results = [];

   //1.脳卒中・心臓病：PRの(野菜の増えた量÷200)乗を計算し、(1-値)×100を約-5％の形にする。野菜が増えていなければならない。
   const vegIncrease = getPositiveChange(
    changes,[
    'vegetable',
    'vegetables',
    'veggie',
    'veg',
    'vegetableDiff',
    ]
   );

   if(vegIncrease > 0){
    const steps = vegIncrease / SOURCES.aune2017.unitGram;
    //脳卒中
    const strokeRrPow = Math.pow(SOURCES.aune2017.strokePR, steps);
    const strokePct = round1((1-strokeRrPow)*100);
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

   //2.2型糖尿病・大腸がん：食物繊維の増えた量÷8×5～27％を範囲で出す
   const fiberIncrease = getPositiveChange(
    changes,[
    'fiber',
    'dietaryFiber',
    'fiberDiff',
    ]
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

   //3.高血圧：％では出さず、食塩の目標まであと何gかを出す
   const currentSalt = changes.salt ?? changes.saltIntake ?? changes.currentSalt;
   if(typeof currentSalt === 'number' && !Number.isNaN(currentSalt)){
    const sex = changes.sex === 'female' ? 'female' : 'male';
    const targetSalt = SOURCES.mhlw.saltTarget[sex];
    const remainingG = round1(Math.max(0,currentSalt - targetSalt));
    results.push(
      {
        disease: '高血圧',
        value: remainingG,
        text: remainingG === 0 ? '目標達成(0g)' : '目標まであと ${remainingG}g',
        sourceId: SOURCES.mhlw.id,
      }
    );
   }

   //4.それぞれにsourceIdを付けて返す
   return results;
}

export { SOURCES, estimate };
