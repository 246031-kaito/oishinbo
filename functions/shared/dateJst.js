/**
 * K01 dateJst.js — 日本時間の日付
 * 内部設計書 Ver.1.12「K01 dateJst.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：サーバー（UTC）でもブラウザでも、日本時間（UTC+9）で「今日」「今月」を決めるための関数。日付は "yyyy-MM-dd" の文字列で扱い、Firestore のドキュメントIDにも使う。
 *
 * 使われているシート：C13 CalendarPopup.vue、P07 HomeView.vue、P11 CookedSheet.vue、P12 MealLogView.vue、P13 NutritionView.vue、L05 menuEngine.js、F04 createMenu.js、F10 dailyBatch.js、F11 monthlyHealth.js
 * 実行環境：ブラウザと Cloud Functions の両方（同じファイルを読み込む。画面からは import … from "@shared/〇〇.js" で読む）
 */

/**
 * @type {number}
 */
const JST_OFFSET = 9 * 60 * 60 * 1000;

/**
 * 日本時間の今日を返す
 * @param {Date} [now] （省略可）
 * @returns {string}
 * 処理内容詳細：内部設計書 Ver.1.12「K01 dateJst.js」
 */
function todayKey(now = new Date()) {
  // 1. UTC の時刻に9時間を足し、その UTC の日付を "yyyy-MM-dd" にする（サーバーが UTC でも日本の日付になる）
  return new Date(now.getTime() + JST_OFFSET).toISOString().slice(0, 10);
}

/**
 * 月を返す
 * @param {string} dateKey
 * @returns {string}
 * 処理内容詳細：内部設計書 Ver.1.12「K01 dateJst.js」
 */
function monthKey(dateKey) {
  const dt = new Date(dateKey)

  const parts = new Intl.DateTimeFormat("ja-JP", {
    timeZone:"Asia/Tokyo",//日本時間に固定
    year:"numeric",//年を取得
    month:"2-digit"//月を２桁で取得
  }).formatToParts(dt);//年と月を個別に取り出す

  const y = parts.find(part => part.type === "year").value;
  const m = parts.find(part => part.type === "month").value;
  
  return y + "-" + m;
}

/**
 * 時刻から食事の区分
 * @param {Date} now
 * @returns {"breakfast" | "lunch" | "dinner"}
 * 処理内容詳細：内部設計書 Ver.1.12「K01 dateJst.js」
 */
function mealTypeByTime(now) {
  //現在の時間を取得
  const hour = now.getHours();

  if(hour < 10){
    //10時より前なら朝食
    return "breakfast";
  }else if(hour < 15){
    //15時より前なら昼食
    return "lunch"
  }else{
    //それ以降は夕食
    return "dinner"
  }
}

/**
 * 給食がない日か
 * @param {string} dateKey
 * @param {Array<string>} holidays
 * @param {Array<Object>} vacations
 * @returns {boolean}
 * 処理内容詳細：内部設計書 Ver.1.12「K01 dateJst.js」
 */

/*
今日が休日か判定する

日付を年月日に分解
曜日を取得

if(今日が土日){
  return true;
}else(今日が祝日){
    holidays.jsonから祝日データを取得
    return true;
}else(今日が長期休み){
　　return true;
}else{
　　return false;
}
*/
function isHoliday(dateKey, holidays, vacations) { 
  //日付を年月日に分解
  const[year, month, day] = dateKey.split("-").map(Number);
  
  //曜日を取得
  const dayOfWeek = new Date(
    Date.UTC(year, month -1, day)
  ).getUTCDay();

  if(dayOfWeek === 0 || dayOfWeek === 6){
    //今日が土日ならtrue
    return true;
  }else if(holidays.includes(dateKey)){
    //holidaysにdateKeyが含まれていたらtrue
    return true;
  /*}else if(長期休み){
    未実装
  */
  }else{
    return false;
  }
}

/**
 * 日付をずらす
 * @param {string} dateKey
 * @param {number} n
 * @returns {string}
 * 処理内容詳細：内部設計書 Ver.1.12「K01 dateJst.js」
 */
function addDays(dateKey, n) {
  // 日付を年月日に分解
  const [year, month, day] = dateKey.split("-").map(Number);

  // n日後の日付を取得
  const dt = new Date(Date.UTC(year, month - 1, day + n));

  // yyyy-MM-dd形式で返す
  return dt.toISOString().slice(0, 10);
}

/**
 * toJst（設計書の公開（export）にある。メソッド設計にはないので、ほかのシートを見て作る）
 */
function toJst() {
  throw new Error('未実装：toJst');
}

export { todayKey, monthKey, toJst, mealTypeByTime, isHoliday, addDays };
