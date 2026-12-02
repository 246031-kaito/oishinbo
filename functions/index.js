/**
 * functions/index.js — API と定期処理の入口（内部設計書 Ver.1.12「API仕様一覧」「定期処理一覧」）
 *
 * ここに書いた名前が、そのまま API の名前（URL の最後）になる。
 *   本番：https://asia-northeast1-<プロジェクトID>.cloudfunctions.net/createMenu
 *   エミュレーター：http://127.0.0.1:5001/<プロジェクトID>/asia-northeast1/createMenu
 * 中身（handler）は api/〇〇.js・jobs/〇〇.js に書く。ここは「どの API が、どの条件で動くか」だけを決める。
 *
 * 本番に入れる：firebase deploy --only functions（リーダー。Firebase の手順書 7.）
 * ★ リーダーが作った共通部品。API を足すときはリーダーに相談
 */
import { setGlobalOptions } from 'firebase-functions/v2';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { wrap } from './lib/http.js';
import { GEMINI_API_KEY } from './lib/gemini.js';
import * as F01 from './api/createHousehold.js';
import * as F02 from './api/saveMember.js';
import * as F03 from './api/invite.js';
import * as F04 from './api/createMenu.js';
import * as F05 from './api/menuAction.js';
import * as F06 from './api/recordMeal.js';
import * as F07 from './api/saveRecipe.js';
import * as F08 from './api/community.js';
import * as F09 from './api/deleteAccount.js';
import * as F10 from './jobs/dailyBatch.js';
import * as F11 from './jobs/monthlyHealth.js';
import * as F12 from './api/adminTask.js';

// すべての関数を東京（Firestore と同じ場所）で動かす
setGlobalOptions({ region: 'asia-northeast1' });

// ---- API（画面から呼ぶ）
// once：書き込みの API（受付番号を確かめ、二重に処理しない）
// allowUnverified：メールアドレスが未確認でも通す（true・'signup'＝世帯を作ってから24時間）
// auth：false ならログインしていなくても呼べる
export const createHousehold = wrap('createHousehold', F01.handler, { once: true, allowUnverified: true });
export const saveMember = wrap('saveMember', F02.handler, { once: true, allowUnverified: 'signup' });
export const invite = wrap('invite', F03.handler, {
  once: (body) => body.action !== 'verify', // verify（招待コードの確認）は読むだけ
  auth: (body) => body.action !== 'verify', // verify はログイン前に呼ぶ
  allowUnverified: (body) => body.action === 'join',
});
export const createMenu = wrap('createMenu', F04.handler, { once: true, secrets: [GEMINI_API_KEY] });
export const menuAction = wrap('menuAction', F05.handler, { once: true });
export const recordMeal = wrap('recordMeal', F06.handler, { once: true, secrets: [GEMINI_API_KEY] });
export const saveRecipe = wrap('saveRecipe', F07.handler, { once: true });
export const community = wrap('community', F08.handler, { once: true });
export const deleteAccount = wrap('deleteAccount', F09.handler, { once: true, allowUnverified: true });
export const adminTask = wrap('adminTask', F12.handler, { once: (body) => body.action === 'rerunMonthly' });

// ---- 定期処理（Cloud Scheduler が起動する。無料で使えるのは1つのアカウントで3つまで）
// B01 日次処理：日本時間 0:05〜2:55 の10分ごと
export const dailyBatch = onSchedule(
  { schedule: '5-55/10 0-2 * * *', timeZone: 'Asia/Tokyo', timeoutSeconds: 60, retryCount: 0, secrets: [GEMINI_API_KEY] },
  () => F10.run(),
);
// B02 月の集計：毎日 日本時間 0:40・1:40・2:40（集計が済んでいなければ集計する）
export const monthlyHealth = onSchedule(
  { schedule: '40 0-2 * * *', timeZone: 'Asia/Tokyo', timeoutSeconds: 60, retryCount: 0 },
  () => F11.run(),
);
