/**
 * F04 createMenu.js — 献立の作成（AI）
 * 内部設計書 Ver.1.12「F04 createMenu.js」
 *
 * 処理概要：夕食の3つの案（と翌日の朝食・評価コメント）、または昼食・朝食の献立を作る。作成中の印で二重作成を防ぎ、Gemini が使えないときや答えがおかしいときは簡易献立に切り替える。作り直しは世帯で1日3回まで。画面：01 ホーム・01b。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js、L04 gemini.js、L05 menuEngine.js、K01 dateJst.js
 * 使われているシート：P07 HomeView.vue
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）。入口は functions/index.js（L03 wrap で包む。{ once: true, secrets: [GEMINI_API_KEY] }）
 *
 * 送る：{ date（今日か明日）, mealType（dinner・lunch・breakfast）, mode（create・regenerate） }
 * 返す：{ mealType, plans, portions, simple, comment, regenerateCount }（昼食・朝食の plans は1案）
 *
 * menus/{date} に書くもの（P07 HomeView.vue が watch で読む）：
 *   夕食：plans[3]・portions・simple・comment・regenerateCount・updatedAt（作り直しのときは selectedPlan・swapped を消す）
 *         翌日の朝食は、menus/{翌日}.breakfast にまだなければ書く
 *   昼食・朝食：lunch または breakfast に1案 { dishes, cookTime, cost, coverage, fills, simple, comment }（夕食の simple などは変えない）
 *
 * ★ 設計書に書いていなかったので決めたこと（チームで違う形にするなら直す）
 *   ・今日家で食べる家族：夕食・朝食は世帯の家族全員。昼食は、その日に給食がある家族（給食の曜日で、休日・長期休み・取り消した日でない）を除く。
 *   ・create で、もう献立があるときは作らずに今の献立を返す（2回押しても上書きしない。作り直しの回数も増やさない）。
 *     regenerate で、まだ献立がないときは create と同じにする（回数は増やさない）。
 *   ・作り直しの回数（regenerateCount）は、夕食・昼食・朝食で合わせて1日3回まで。
 *   ・候補が少なく、簡易献立でも主食も主菜も選べないときは 422（04.E01）。
 *   ・お知らせ（notices/menu_{date}_{mealType}）は、献立と同じトランザクションで書く（決まったIDなので二重に出ない）。
 */

import { randomUUID } from 'node:crypto';
import { db, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest, log } from '../lib/http.js';
import { requireHost } from '../lib/auth.js';
import GeminiClient, { GEMINI_API_KEY, UnavailableError } from '../lib/gemini.js';
import MenuEngine from '../lib/menuEngine.js';
import { todayKey, addDays, isHoliday } from '../shared/dateJst.js';
import holidays from '../shared/data/holidays.json' with { type: 'json' };

/**
 * 作成中の印の有効時間。関数の上限（60秒。index.js の timeoutSeconds）より長くする（まだ動いている処理の印が切れて、2つ目の作成が始まらないように）。強制終了で外れなくても90秒で切れる
 * @type {number}
 */
const LOCK_MS = 90000;

/**
 * AI を打ち切る時刻を、持ち時間の終わり（ctx.deadline）の何ミリ秒前にするか。書き込みと応答の時間を残す
 * @type {number}
 */
const AI_MARGIN_MS = 3000;

/**
 * @type {number}
 */
const REGEN_LIMIT = 3;

/** 答えがおかしかったときに、もう1回 AI に頼むのに必要な残り時間（ミリ秒） */
const AI_RETRY_MIN_MS = 8000;

const MEAL_TYPES = ['dinner', 'lunch', 'breakfast'];
const MODES = ['create', 'regenerate'];
const MEAL_LABEL = { dinner: '夕食', lunch: '昼食', breakfast: '朝食' };

/**
 * 献立を作る
 * @param {Object} body 画面から送られた JSON（requestId は L03 wrap が確かめ済み）
 * @param {Object} ctx L03 wrap が作る（uid・householdId・member・isHost・isAdmin・deadline・requestId）
 * @returns {Promise<Object>} 画面に返す値（{ ok: true, data: 返す値 } になる）
 * try - catch：失敗したら finally で #unlock(token)。Function が強制終了して finally が動かなくても、印は expiresAt（90秒）で切れるので、次の作成で上書きできる。ApiError はそのまま投げる（L03 wrap がエラーの応答にする）
 * 処理内容詳細：内部設計書 Ver.1.12「F04 createMenu.js」
 */
export async function handler(body, ctx) {
  // 1. requireHost(ctx)（ログインの確認は L03 wrap が済ませている）。date が今日（日本時間）か明日であること
  requireHost(ctx);
  const { date, mealType, mode } = checkBody(body);
  const hid = ctx.householdId;
  const menuRef = db.doc(`households/${hid}/menus/${date}`);

  // すでに献立がある create・まだ献立がない regenerate は、印を付ける前に分ける（印を付けずに返せるものは返す）
  const before = (await menuRef.get()).data() ?? {};
  if (mode === 'create' && hasMenu(before, mealType)) return result(before, mealType);

  // 3. regenerate のときは regenerateCount < 3 を確認（01 W02）
  if (mode === 'regenerate' && hasMenu(before, mealType) && (before.regenerateCount ?? 0) >= REGEN_LIMIT) {
    throw new ApiError(409, '04.W02');
  }

  // 2. 作成中の印を付ける（有効な印があれば 409。画面は 01b 状態3）
  const token = randomUUID();
  await lock(hid, date, ctx.uid, token, ctx.requestId);
  try {
    // 4. 今日家で食べる家族を決め、候補を選ぶ
    const [householdSnap, membersSnap] = await Promise.all([
      db.doc(`households/${hid}`).get(),
      db.collection(`households/${hid}/members`).get(),
    ]);
    const members = membersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const eaters = pickEaters(members, date, mealType);
    if (!eaters.length) throw new ApiError(422, '04.E01');
    const engine = new MenuEngine({ id: hid, ...householdSnap.data() }, eaters, date);
    const candidates = await engine.pickCandidates();

    // 5・6. AI で作る。だめなら簡易献立
    const menu = await makeMenu(engine, candidates, mealType, ctx);
    if (!menu.plans.length) throw new ApiError(422, '04.E01');

    // 7. トランザクションで、印が自分のものか確かめてから書く（受付の記録・8. お知らせも同じトランザクション）
    return await save(menuRef, { hid, date, mealType, mode, token, menu, ctx });
  } finally {
    // 書けたときは save が印を消している（token が違うので何もしない）。失敗したときだけ、ここで外れる
    await unlock(hid, date, token).catch((e) => log('WARN', { fn: 'createMenu', msg: '印を外せなかった（90秒で切れる）', error: String(e?.message ?? e) }));
  }
}

/**
 * 送られた値を確かめる
 * @param {Object} body
 * @returns {{ date: string, mealType: string, mode: string }}
 */
function checkBody(body) {
  const { date, mealType, mode } = body ?? {};
  const today = todayKey();
  if (date !== today && date !== addDays(today, 1)) throw new ApiError(400, 'E99', { fields: { date: 'E99' } });
  if (!MEAL_TYPES.includes(mealType)) throw new ApiError(400, 'E99', { fields: { mealType: 'E99' } });
  if (!MODES.includes(mode)) throw new ApiError(400, 'E99', { fields: { mode: 'E99' } });
  return { date, mealType, mode };
}

/**
 * その食事の献立がもうあるか
 * @param {Object} data menus/{date}
 * @param {string} mealType
 * @returns {boolean}
 */
function hasMenu(data, mealType) {
  if (mealType === 'dinner') return Array.isArray(data.plans) && data.plans.length > 0;
  return Boolean(data[mealType]?.dishes?.length);
}

/**
 * 画面に返す値
 * @param {Object} data menus/{date}（または書いた内容）
 * @param {string} mealType
 * @returns {Object}
 */
function result(data, mealType) {
  if (mealType === 'dinner') {
    return {
      mealType,
      plans: data.plans ?? [],
      portions: data.portions ?? null,
      simple: Boolean(data.simple),
      comment: data.comment ?? '',
      regenerateCount: data.regenerateCount ?? 0,
    };
  }
  const plan = data[mealType] ?? null;
  return {
    mealType,
    plans: plan ? [plan] : [],
    portions: plan?.portions ?? null,
    simple: Boolean(plan?.simple),
    comment: plan?.comment ?? '',
    regenerateCount: data.regenerateCount ?? 0,
  };
}

/**
 * 今日家で食べる家族
 * @param {Array<Object>} members
 * @param {string} date
 * @param {string} mealType
 * @returns {Array<Object>}
 */
function pickEaters(members, date, mealType) {
  if (mealType !== 'lunch') return members;
  // 昼食：給食がある家族は除く（F10 dailyBatch の給食の自動記録と同じ判定）
  const [y, m, d] = date.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 1＝月曜〜5＝金曜
  return members.filter((mem) => {
    const hasLunch = (mem.lunchType === 'school' || mem.lunchType === 'nursery')
      && (mem.lunchDays ?? []).map(Number).includes(weekday)
      && !isHoliday(date, holidays, mem.vacations ?? [])
      && !(mem.cancelledLunch ?? []).includes(date);
    return !hasLunch;
  });
}

/**
 * AI で献立を作る。答えがおかしければ時間があるときだけもう1回。だめなら簡易献立
 * @param {MenuEngine} engine
 * @param {Array<Object>} candidates
 * @param {string} mealType
 * @param {Object} ctx
 * @returns {Promise<Object>} menuEngine の toMenu・simpleMenu の形
 */
async function makeMenu(engine, candidates, mealType, ctx) {
  // 5. const aiDeadline = ctx.deadline − AI_MARGIN_MS
  const aiDeadline = (ctx.deadline ?? Date.now() + 20000) - AI_MARGIN_MS;
  if (!candidates.length) return engine.simpleMenu(candidates, mealType);

  const gemini = new GeminiClient(GEMINI_API_KEY.value());
  const prompt = engine.buildPrompt(candidates, mealType);
  const schema = MenuEngine.schema(mealType);
  try {
    for (let attempt = 1; attempt <= 2; attempt++) {
      if (attempt === 2 && aiDeadline - Date.now() < AI_RETRY_MIN_MS) break;
      const output = await gemini.generateJson(prompt, schema, { deadline: aiDeadline });
      if (engine.validate(output, candidates, mealType)) return engine.toMenu(output, candidates, mealType);
      log('WARN', { fn: 'createMenu', requestId: ctx.requestId, attempt, msg: 'AI の答えが条件を守っていない' });
    }
  } catch (e) {
    // 6. UnavailableError のときも simpleMenu（01b 状態4）
    if (!(e instanceof UnavailableError)) throw e;
    log('WARN', { fn: 'createMenu', requestId: ctx.requestId, msg: 'AI が使えないので簡易献立にする', error: e.message });
  }
  return engine.simpleMenu(candidates, mealType);
}

/**
 * 献立を書く（T03）。印が自分のものでなければ書かずに 409
 * @param {Object} menuRef
 * @param {Object} p { hid, date, mealType, mode, token, menu, ctx }
 * @returns {Promise<Object>} 画面に返す値
 */
async function save(menuRef, { hid, date, mealType, mode, token, menu, ctx }) {
  const nextRef = db.doc(`households/${hid}/menus/${addDays(date, 1)}`);
  const noticeRef = db.doc(`households/${hid}/notices/menu_${date}_${mealType}`);
  return db.runTransaction(async (tx) => {
    const [snap, nextSnap] = await Promise.all([tx.get(menuRef), mealType === 'dinner' ? tx.get(nextRef) : null]);
    const data = snap.data() ?? {};
    // 7. generating.token が自分の token と同じときだけ書く。違えば 409（二重の献立を作らない）
    if (data.generating?.token !== token) throw new ApiError(409, '04b.W01');

    // 印を付ける前に、ほかの端末が献立を書き終えていた（create）・上限に達していた（regenerate）ときは、書かずに印だけ外す
    if (mode === 'create' && hasMenu(data, mealType)) {
      tx.update(menuRef, { generating: FieldValue.delete() });
      const res = result(data, mealType);
      finishRequest(tx, ctx, res);
      return res;
    }
    const regenerating = mode === 'regenerate' && hasMenu(data, mealType);
    if (regenerating && (data.regenerateCount ?? 0) >= REGEN_LIMIT) throw new ApiError(409, '04.W02');
    const regenerateCount = (data.regenerateCount ?? 0) + (regenerating ? 1 : 0);
    const patch = { generating: FieldValue.delete(), regenerateCount, updatedAt: FieldValue.serverTimestamp() };
    let written;
    if (mealType === 'dinner') {
      Object.assign(patch, { plans: menu.plans, portions: menu.portions, simple: menu.simple, comment: menu.comment });
      if (regenerating) Object.assign(patch, { selectedPlan: FieldValue.delete(), swapped: FieldValue.delete() });
      written = { ...data, ...patch, regenerateCount };
      // 翌日の朝食：まだなければ書く（あれば、家族が作ったものを上書きしない）
      if (menu.nextBreakfast && !nextSnap?.data()?.breakfast) {
        tx.set(nextRef, { breakfast: { ...menu.nextBreakfast, simple: menu.simple, fromDinner: date } }, { merge: true });
      }
    } else {
      const plan = { ...menu.plans[0], simple: menu.simple, comment: menu.comment, portions: menu.portions };
      patch[mealType] = plan;
      written = { ...data, [mealType]: plan, regenerateCount };
    }
    tx.set(menuRef, patch, { merge: true });

    // 8. 「夕食の献立ができました」のお知らせを足す
    tx.set(noticeRef, {
      type: 'menu',
      text: `${date === todayKey() ? '今日' : '明日'}の${MEAL_LABEL[mealType]}の献立ができました`,
      link: '#/home',
      createdAt: FieldValue.serverTimestamp(),
      readBy: [],
    });

    const res = result(written, mealType);
    finishRequest(tx, ctx, res);
    return res;
  });
}

/**
 * 作成中の印を付ける
 * @param {string} householdId
 * @param {string} date
 * @param {string} uid
 * @param {string} token
 * @param {string} requestId
 * @returns {Promise<void>}
 * @throws ApiError(409)
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.12「F04 createMenu.js」
 */
async function lock(householdId, date, uid, token, requestId) {
  const ref = db.doc(`households/${householdId}/menus/${date}`);
  // 1. db.runTransaction で menus/{date} を読む。4. 2つのリクエストが同時に来ても、印を書けるのは1つだけ
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const g = snap.data()?.generating;
    const now = Date.now();
    // 2. generating があり、expiresAt が今より後なら、uid に関係なく 409
    if (g && toMillis(g.expiresAt) > now) throw new ApiError(409, '04b.W01');
    // 3. ない・切れていれば { token, by, requestId, expiresAt } を書く（期限切れの印は上書きして引き継ぐ）
    tx.set(ref, { generating: { token, by: uid, requestId, expiresAt: new Date(now + LOCK_MS) } }, { merge: true });
  });
}

/**
 * 作成中の印を外す（自分の印だけ）
 * @param {string} householdId
 * @param {string} date
 * @param {string} token
 * @returns {Promise<void>}
 * このファイルの中だけで使う（private）
 * 処理内容詳細：内部設計書 Ver.1.12「F04 createMenu.js」
 */
async function unlock(householdId, date, token) {
  const ref = db.doc(`households/${householdId}/menus/${date}`);
  // 1. db.runTransaction で menus/{date} を読む
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    // 2. generating.token が自分の token と同じときだけ消す。違えば何もしない
    if (snap.data()?.generating?.token === token) tx.update(ref, { generating: FieldValue.delete() });
  });
}

/**
 * Timestamp・Date・数のどれでもミリ秒にする
 * @param {*} v
 * @returns {number}
 */
function toMillis(v) {
  if (!v) return 0;
  if (typeof v.toMillis === 'function') return v.toMillis();
  return new Date(v).getTime() || 0;
}
