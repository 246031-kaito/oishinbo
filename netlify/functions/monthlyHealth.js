/**
 * F11 monthlyHealth.js — 月の集計（健康の変化）
 * 内部設計書 Ver.1.9「F11 monthlyHealth.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：前の月の栄養の平均と、使い始めた月からの変化・合計・家族ごとの変化を集計して healthSummaries に保存する。毎日起動するのは「毎月1日に必ず動かす」ためではなく、「1日に失敗した月を、次の日以降に自動でやり直す」ため。集計の本体は runMonthly(month, options) として export し、管理者の手動のやり直し（F12 adminTask）からも使う（定期処理の Function は POST の body を受け取れないため、手動の入口は別の Function にする）。11 健康の変化と 10 栄養管理（月ごと）はこの結果を読む。
 *
 * 使うシート：L01 admin.js、L03 http.js、K02 nutrition.js、K04 healthRisk.js、K01 dateJst.js
 * 使われているシート：F12 adminTask.js
 * 利用するモジュール（実装するときに import する）：_lib/admin.js, _lib/http.js, shared/nutrition.js, shared/healthRisk.js, shared/dateJst.js
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）。毎日 UTC 15:40・16:40・17:40（日本時間 0:40・1:40・2:40）に起動する。cron は UTC で「日本時間の1日」を1行で書けない（日本時間1日0時30分は UTC では前の月の最終日）ため、毎日 UTC 15:30 に起動して「集計が済んでいない月があるか」を確かめる。済んでいれば数ミリ秒で終わる
 */

/**
 * 集計していない月を集計する
 * @param {Object} event （HTTP リクエスト。body は JSON）
 * @param {Object} context
 * @returns {Promise<{ statusCode, body }>}
 * try - catch：1世帯で失敗しても次の世帯へ進み、処理済みの印を書かない（次の起動でやり直す）
 * 処理内容詳細：内部設計書 Ver.1.9「F11 monthlyHealth.js」
 */
export const handler = async (event, context) => {
  throw new Error('未実装：monthlyHealth.js handler');
};

export const config = { schedule: "40 15-17 * * *" };

/**
 * runMonthly（処理概要を見る）
 * 処理内容詳細：内部設計書 Ver.1.9「F11 monthlyHealth.js」
 */
export async function runMonthly(month, options) {
  throw new Error('未実装：runMonthly');
}
