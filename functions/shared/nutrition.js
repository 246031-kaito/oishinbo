/**
 * K02 nutrition.js — 栄養の計算
 * 内部設計書 Ver.1.12「K02 nutrition.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：栄養素の計算をまとめる。レシピの1人前の栄養素 × 食べた量の倍率で食事ごとの栄養を出し、1日の合計を目標で割って割合（％）・スコアにする。献立や入れ替えの「補完度」もここで計算する。
 *
 * 使われているシート：P08 SwapView.vue、P09 RecipesView.vue、P13 NutritionView.vue、L05 menuEngine.js、F06 recordMeal.js、F07 saveRecipe.js、F10 dailyBatch.js、F11 monthlyHealth.js
 * 実行環境：ブラウザと Cloud Functions の両方（同じファイルを読み込む。画面からは import … from "@shared/〇〇.js" で読む）
 */

/**
 * 8項目
 * @type {Array<string>}
 * 初期値：["energy","protein","fat","carbs","fiber","calcium","iron","salt"]（実装するときに入れる）
 */
let NUTRIENTS = ["energy","protein","fat","carbs","fiber","calcium","iron","salt"];

/**
 * ちょうどよい範囲（％）。食塩は上限だけ見る
 * @type {Object}
 * 初期値：{ low: 80, high: 120 }（実装するときに入れる）
 */
let RANGE = {low: 80, high: 120 };

/**
 * 未記録の食事を補うときの割合
 * @type {Object}
 * 初期値：{ breakfast: 0.25, lunch: 0.35, dinner: 0.4 }（実装するときに入れる）
 */
let MEAL_SHARE = {breakfast: 0.25, lunch: 0.35, dinner: 0.4};

/**
 * 量に合わせる
 * @param {Object} per1 （1人前の栄養素）
 * @param {number} ratio
 * @returns {Object}
 * 処理内容詳細：内部設計書 Ver.1.12「K02 nutrition.js」
 */

function scale(per1, ratio) {
  const result = {};
  NUTRIENTS.forEach(key => {
    //NUTRITIONの8項目にratioを掛け、小数第1位に丸める
    result[key] = Math.round((per1?.[key] ?? 0) * ( ratio ?? 0) * 10) / 10;
  });
  return result;
}

/**
 * 1日の合計
 * @param {Array<Object>} meals
 * @returns {Object}
 * 処理内容詳細：内部設計書 Ver.1.12「K02 nutrition.js」
 */
function sumDay(meals) {
  //totalで栄養素の合計を保存
  const total = {};

  //totalの初期値を0に
  for(const key of NUTRIENTS){
    total[key] = 0;
  }
  //mealsから1件分の食事データを取り出す
  for(const meal of meals){
    
    //pendingを飛ばす
    if(meal.pending){
      continue;
    }

    //8項目をそれぞれ足す
    for(const key of NUTRIENTS){
      total[key] += meal.nutrients?.[key] ?? 0;
    }
  }

  //合計を返す
  return total;
}

/**
 * 目標に対する割合
 * @param {Object} sum
 * @param {Object} target
 * @returns {Object}
 * 処理内容詳細：内部設計書 Ver.1.12「K02 nutrition.js」
 */
function ratios(sum, target) {
  //8項目の割合を保存
  const ratios = {};
  
  for(const key of NUTRIENTS) { 
    const t = target?.[key];
   if(!t){
    //targetが0の場合0を返す
    ratios[key] = null;
   } else {
    //項目ごとにsum / target * 100をし整数に丸める
    ratios[key] = Math.round(((sum?.[key] ?? 0) / t) * 100);
   }
  }

  return ratios;
}

/**
 * 過不足の判定
 * @param {string} key
 * @param {number} ratio
 * @returns {"low" | "ok" | "high"}
 * 処理内容詳細：内部設計書 Ver.1.12「K02 nutrition.js」
 */
/*
if(keyがsalt){
  if(ratioが100を超える){
    return "high";
  }
  return "ok";
}
if(ratioが80未満){
  return "low";
}
if(ratioが120を超える){
  return "high";
}
return "ok";
*/
function judge(key, ratio) {
  //keyがsaltか判定
  if(key === "salt") {
    //ratioが100を超えている
    if(ratio > 100) {
      return "high"
    }
    return "ok";
  }
  //ratioが80未満
  if(ratio < RANGE.low) {
    return "low";
  }
  //ratioが120を超える
  if(ratio > RANGE.high) {
    return "high";
  }
  return "ok";
}

/**
 * スコア（100点）
 * @param {Object} ratios
 * @returns {number}
 * 処理内容詳細：内部設計書 Ver.1.12「K02 nutrition.js」
 */
/*
100-(範囲外の差 * 1.25)

1.合計点を保存する変数を作る
2.栄養を1つずつ取り出す
3.過不足を判定
4.点数を100点に設定し、必要に応じて減点
5.最低点を0にして合計
6.平均点を返す
*/
function score(ratios) {
  //1.合計点をtotalに保存
  let total = 0;
  let count = 0;

  for(const key of NUTRIENTS) {
    //2.栄養を1つずつ取り出す
    const ratio = ratios?.[key];
    
    //割合が null / 未設定の項目は評価対象外で飛ばす
    if(ratio == null){
      continue;
    }

    //3.過不足を判定
    const result = judge(key, ratio);

    //4.点数の初期値を100に設定
    let point = 100;

    //100-(範囲外の差 * 1.25)
    if(result === "low"){
      point -= (80 - ratio) * 1.25;
    }else if(result === "high"){
      if(key === "salt"){
        point -= (ratio - 100) * 1.25;
      }else{
        point -= (ratio - 120) * 1.25;
      }
    }

    //5.最低点を0に設定
    total += Math.max(0, point);
    count++;
  }

  if(count === 0){
    return 0;
  }

  //6.平均点を返す
  return Math.round(total / count);
}

/**
 * 未記録の1食を補う
 * @param {Object} sum
 * @param {Array<string>} missingMeals
 * @param {Object} target
 * @returns {{ sum, provisional }}
 * 処理内容詳細：内部設計書 Ver.1.12「K02 nutrition.js」
 */
/*
target × MEAL_SHARE[その食事]

1.記録済みの食事数を確認
2.未記録の食事数を確認
3.未記録の食事名を取得
4.食事ごとの割合を取得
5.8項目の栄養素を処理
6.sumに推定した栄養素を加算
7.補完したことを記録して結果を返す
*/
function fillMissing(sum, missingMeals, target) {
  const nextSum = {...sum};
  const missing = missingMeals ?? [];

  //1.記録済みの食事数を確認
  const recomendedMeals = 3 - missing.length;

  //2.未記録の食事数が1食だけなら栄養素を補完
  if(recomendedMeals < 2 || missing.length!== 1 || !target){
    return{sum: nextSum, provisional: false};
  }

  //3.未記録の食事名を取得
  const meal = missing[0];

  //4.食事ごとの割合を取得
  const share = MEAL_SHARE[meal];

  if(share == null){
    return {sum: nextSum, provisional: false};
  }

  //5.8項目の栄養素を推定して合計に加算
  for(const key of NUTRIENTS){
    nextSum[key] = (nextSum[key] ?? 0) + (target?.[key] ?? 0) * share;
  }

  //7.補完したことを記録して結果を返す
  return{
    sum: nextSum,
    provisional: true,
  };
}

/**
 * 補完度（％）
 * @param {Object} per1
 * @param {Object} lacking （不足量）
 * @returns {number}
 * 処理内容詳細：内部設計書 Ver.1.12「K02 nutrition.js」
 */
function coverage(per1, lacking) {
  //重みを合計
  let weightedTotal = 0;
  //不足量を合計
  let totalLacking = 0;

  //不足している項目を取り出す
  for(const key of Object.keys(lacking ?? {})){
      //不足量を取得
      const amount = lacking[key];
      //不足していなければスキップ
      if(amount == null || amount <= 0) continue;

      const ratio = Math.min((per1?.[key] ?? 0) / amount, 1)

      //重みをつけて合計
     weightedTotal += ratio * amount;
      //不足量を合計
      totalLacking += amount;
  }

    //不足していなければ0を返す
    if(totalLacking === 0) return 0;

    //加重平均を計算して%にして返す
    return(weightedTotal / totalLacking) * 100;
}

export { NUTRIENTS, scale, sumDay, ratios, judge, score, coverage, fillMissing };
