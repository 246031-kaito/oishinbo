/**
 * K01 dateJst.js — 日本時間の日付
 * 内部設計書 Ver.1.12「K01 dateJst.js」
 *
 * 処理概要：サーバー（UTC）でもブラウザでも、日本時間（UTC+9）で「今日」「今月」を決めるための関数。日付は "yyyy-MM-dd" の文字列で扱い、Firestore のドキュメントIDにも使う。
 *
 * 使われているシート：C13 CalendarPopup.vue、P07 HomeView.vue、P11 CookedSheet.vue、P12 MealLogView.vue、P13 NutritionView.vue、L05 menuEngine.js、F04 createMenu.js、F10 dailyBatch.js、F11 monthlyHealth.js
 * 実行環境：ブラウザと Cloud Functions の両方（同じファイルを読み込む。画面からは import … from "@shared/〇〇.js" で読む）
 *
 * 考え方：Date の getHours() などは「その端末（サーバー）の時刻」で答えるので、サーバー（UTC）とブラウザ（日本）で答えが変わる。
 *   そこで「9時間足した Date を作り、getUTC〇〇() で読む」と、どこで動いても日本時間の年・月・日・時になる（toJst がこれ）。
 *   日付の文字列 "yyyy-MM-dd" は、Date.UTC で作って toISOString() で戻すと、時差でずれない。
 */

/**
 * 日本時間と UTC の差（9時間をミリ秒で）
 * @type {number}
 */
const JST_OFFSET = 9 * 60 * 60 * 1000;

/**
 * 日付の文字列の形（yyyy-MM-dd）
 * @type {RegExp}
 */
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * "yyyy-MM-dd" を、その日の 0時（UTC）の Date にする（中だけで使う）
 * @param {string} dateKey
 * @returns {Date}
 */
function keyToUtcDate(dateKey) {
  if (typeof dateKey !== 'string' || !DATE_KEY.test(dateKey)) {
    throw new TypeError(`日付は "yyyy-MM-dd" の文字列で渡してください：${dateKey}`);
  }
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/**
 * 日本時間に合わせた Date を返す。getUTCFullYear()・getUTCMonth()・getUTCDate()・getUTCHours()・getUTCDay() で読むと日本時間になる
 * （getHours() などで読まないこと。端末の時差がもう一度足されてしまう）
 * @param {Date} [now] （省略可。省略すると今）
 * @returns {Date}
 * 処理内容詳細：メソッド設計にないため、todayKey・mealTypeByTime と同じ考え方で作った（9時間足した Date を返す）
 */
function toJst(now = new Date()) {
  return new Date(now.getTime() + JST_OFFSET);
}

/**
 * 日本時間の今日を返す
 * @param {Date} [now] （省略可）
 * @returns {string}
 * 処理内容詳細：内部設計書 Ver.1.12「K01 dateJst.js」
 */
function todayKey(now = new Date()) {
  // 1. UTC の時刻に9時間を足し、その UTC の日付を "yyyy-MM-dd" にする（サーバーが UTC でも日本の日付になる）
  return toJst(now).toISOString().slice(0, 10);
}

/**
 * 月を返す
 * @param {string} dateKey
 * @returns {string} "yyyy-MM"
 * 処理内容詳細：内部設計書 Ver.1.12「K01 dateJst.js」
 */
function monthKey(dateKey) {
  // 1. "yyyy-MM-dd" の前の7文字が "yyyy-MM"。
  //    （new Date(dateKey) から getMonth() で読むと、端末の時差で前の月になることがあるので、文字のまま切り出す）
  keyToUtcDate(dateKey); // 形が正しいかだけ確かめる
  return dateKey.slice(0, 7);
}

/**
 * 時刻から食事の区分
 * @param {Date} [now] （省略可。省略すると今）
 * @returns {"breakfast" | "lunch" | "dinner"}
 * 処理内容詳細：内部設計書 Ver.1.12「K01 dateJst.js」
 */
function mealTypeByTime(now = new Date()) {
  // 1. 日本時間の「時」を取り出す（サーバーでもブラウザでも同じ答えになるように toJst を使う）
  const hour = toJst(now).getUTCHours();

  if (hour < 10) {
    // 10時より前なら朝食
    return 'breakfast';
  } else if (hour < 15) {
    // 15時より前なら昼食
    return 'lunch';
  } else {
    // それ以降は夕食
    return 'dinner';
  }
}

/**
 * 給食がない日か
 * @param {string} dateKey
 * @param {Array<string>} [holidays] 公開データの祝日（holidays.json。"yyyy-MM-dd" の一覧）
 * @param {Array<{from: string, to: string}>} [vacations] 家族の長期休み（members の vacations。from〜to はその日も含む）
 * @returns {boolean}
 * 処理内容詳細：内部設計書 Ver.1.12「K01 dateJst.js」
 */
function isHoliday(dateKey, holidays = [], vacations = []) {
  // 1. 土日なら true（getUTCDay：0＝日曜、6＝土曜）
  const day = keyToUtcDate(dateKey).getUTCDay();
  if (day === 0 || day === 6) {
    return true;
  }

  // 2. 公開データの祝日に入っていれば true
  if ((holidays ?? []).includes(dateKey)) {
    return true;
  }

  // 3. 家族の長期休みの期間（from〜to。両端の日も休み）なら true
  //    "yyyy-MM-dd" は文字の大小がそのまま日付の前後になるので、文字のまま比べる
  for (const v of vacations ?? []) {
    if (v && v.from && v.to && v.from <= dateKey && dateKey <= v.to) {
      return true;
    }
  }

  // 4. どれでもなければ給食がある日
  return false;
}

/**
 * 日付をずらす
 * @param {string} dateKey
 * @param {number} n ずらす日数（マイナスなら前の日）
 * @returns {string}
 * 処理内容詳細：内部設計書 Ver.1.12「K01 dateJst.js」
 */
function addDays(dateKey, n) {
  // 1. UTC の 0時の Date にして n 日足し、"yyyy-MM-dd" に戻す（月末・年末・うるう年も Date が自動で直す）
  const dt = keyToUtcDate(dateKey);
  dt.setUTCDate(dt.getUTCDate() + Number(n));
  return dt.toISOString().slice(0, 10);
}

export { todayKey, monthKey, toJst, mealTypeByTime, isHoliday, addDays };
