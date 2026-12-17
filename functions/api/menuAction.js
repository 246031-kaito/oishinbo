/**
 * F05 menuAction.js — 献立の決定・入れ替え・追加
 * 内部設計書 Ver.1.12「F05 menuAction.js」
 *
 * 処理概要：案を選ぶ（この献立にする）、料理を1品入れ替える、レシピ一覧・詳細から今日の献立に追加する。画面：01・02・03・04。
 *
 * 使うシート：L01 admin.js、L02 auth.js、L03 http.js、L05 menuEngine.js、K01 dateJst.js
 * 使われているシート：P07 HomeView.vue、P08 SwapView.vue、P09 RecipesView.vue
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）。入口は functions/index.js（L03 wrap で包む。{ once: true }）
 *
 * 送る：
 *   select    ：{ action, date, mealType: "dinner", planIndex }
 *   swap      ：{ action, date, mealType, planIndex, category, oldRecipeId, newRecipeId }
 *   addToMenu ：{ action, date, mealType, newRecipeId, category?, planIndex? }
 * 返す：{ menu: { mealType, plans, selectedPlan, swapped, portions, simple, comment, regenerateCount } }
 *
 * ★ 設計書に書いていなかったので決めたこと（チームで違う形にするなら直す）
 *   ・date は F04 と同じく今日か明日だけ。select は夕食だけ（昼食・朝食は1案なので選ぶものがない）。
 *   ・献立を作成中（F04 の generating が有効）のときは、select・swap・addToMenu とも 409（04b.W01）。作り直しと重ならないようにする。
 *   ・アレルゲンの確認は、世帯の家族全員で行う（給食で昼食を食べない家族も含める。厳しいほうにそろえる）。
 *     苦手な食材では止めない（家族が自分で選んだ料理のため）。
 *   ・addToMenu の案：planIndex を送ればその案、なければ選んだ案（selectedPlan）、まだ選んでいなければ1つ目（時短）の案。
 *     同じ区分の料理があれば入れ替え、なければ足す。selectedPlan は変えない。
 *   ・swap で、元の料理がもう入れ替わっていて新しい料理が入っているときは、書かずに今の献立を返す（2回目の送信と同じ扱い）。
 *     元の料理も新しい料理も見つからない（作り直されたなど）ときは 409（05.E01）。
 *   ・入れ替えたあとの案は、L05 replan で調理時間・材料費・補完度・補える栄養素を出し直す。
 *     料理のどれかが検索用データから消えていて出し直せないときは、料理だけを入れ替える（合計は前のまま）。
 *   ・swapped には1回の入れ替えごとに { mealType, planIndex, category, from（元の料理。追加のときは null）, to, by（uid）, at } を足す。
 *   ・メッセージ：アレルゲンを含む → 05.E02、献立がまだない → 06.E02（どちらも messages.js に足した。外部設計書にも足すこと）。
 *     レシピが見つからない → swap は 05.E01・addToMenu は 06.E01。区分が違う → 05.E01。
 */

import { db, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest } from '../lib/http.js';
import { requireHost } from '../lib/auth.js';
import MenuEngine from '../lib/menuEngine.js';
import { todayKey, addDays } from '../shared/dateJst.js';

const ACTIONS = ['select', 'swap', 'addToMenu'];
const MEAL_TYPES = ['dinner', 'lunch', 'breakfast'];
const CATEGORIES = ['staple', 'main', 'side', 'soup'];

/**
 * action（select・swap・addToMenu）で分ける
 * @param {Object} body 画面から送られた JSON（requestId は L03 wrap が確かめ済み）
 * @param {Object} ctx L03 wrap が作る（uid・householdId・member・isHost・isAdmin・deadline・requestId）
 * @returns {Promise<Object>} 画面に返す値（{ ok: true, data: 返す値 } になる）
 * try - catch：ApiError はそのまま投げる（L03 wrap が { code, messageId } の応答にする）。それ以外の Error は wrap が 500・E99 にしてログに残す
 * 処理内容詳細：内部設計書 Ver.1.12「F05 menuAction.js」
 */
export async function handler(body, ctx) {
  // 1. requireHost(ctx)（ログインの確認は L03 wrap が済ませている）
  requireHost(ctx);
  const input = checkBody(body);
  const menuRef = db.doc(`households/${ctx.householdId}/menus/${input.date}`);

  // 2. select：トランザクションで menus/{date} を読み、planIndex の案を selectedPlan に書く
  if (input.action === 'select') return select(menuRef, input, ctx);

  // 3. swap・addToMenu：レシピがアレルゲンを含まないか（食べる家族）サーバーでも確認する。含めば 400
  const engine = await makeEngine(ctx.householdId, input.date);
  const recipe = (await engine.loadRecipes([input.newRecipeId])).get(input.newRecipeId);
  if (!recipe) throw new ApiError(400, input.action === 'swap' ? '05.E01' : '06.E01');
  if (input.category && recipe.category !== input.category) throw new ApiError(400, '05.E01');
  if (await engine.allergenOf(recipe)) throw new ApiError(400, '05.E02');

  // 4・5. 同じ区分の料理を入れ替え（なければ足し）、swapped に元の料理を残す。受付の記録も同じトランザクションで書く
  return replaceDish(menuRef, input, recipe, engine, ctx);
}

/**
 * 送られた値を確かめる
 * @param {Object} body
 * @returns {{ action, date, mealType, planIndex, category, oldRecipeId, newRecipeId }}
 * @throws {ApiError} 400 E99
 */
function checkBody(body) {
  const b = body ?? {};
  const bad = (key) => new ApiError(400, 'E99', { fields: { [key]: 'E99' } });
  if (!ACTIONS.includes(b.action)) throw bad('action');
  const today = todayKey();
  if (b.date !== today && b.date !== addDays(today, 1)) throw bad('date');
  if (!MEAL_TYPES.includes(b.mealType)) throw bad('mealType');

  const planIndex = b.planIndex === undefined || b.planIndex === null ? null : Number(b.planIndex);
  if (planIndex !== null && (!Number.isInteger(planIndex) || planIndex < 0 || planIndex > 2)) throw bad('planIndex');
  const category = b.category === undefined || b.category === null || b.category === '' ? null : b.category;
  if (category !== null && !CATEGORIES.includes(category)) throw bad('category');
  const id = (v) => (typeof v === 'string' && /^[\w-]{1,128}$/.test(v) ? v : null);

  if (b.action === 'select') {
    if (b.mealType !== 'dinner') throw bad('mealType');
    if (planIndex === null) throw bad('planIndex');
  }
  if (b.action === 'swap') {
    if (planIndex === null && b.mealType === 'dinner') throw bad('planIndex');
    if (!category) throw bad('category');
    if (!id(b.oldRecipeId)) throw bad('oldRecipeId');
  }
  if (b.action !== 'select' && !id(b.newRecipeId)) throw bad('newRecipeId');

  return {
    action: b.action,
    date: b.date,
    mealType: b.mealType,
    planIndex,
    category,
    oldRecipeId: id(b.oldRecipeId),
    newRecipeId: id(b.newRecipeId),
  };
}

/**
 * 案を選ぶ（この献立にする）
 * @param {FirebaseFirestore.DocumentReference} menuRef
 * @param {Object} input
 * @param {Object} ctx
 * @returns {Promise<Object>}
 */
async function select(menuRef, input, ctx) {
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(menuRef);
    const data = checkMenu(snap, input.mealType);
    if (input.planIndex >= data.plans.length) throw new ApiError(400, 'E99', { fields: { planIndex: 'E99' } });

    const next = { ...data, selectedPlan: input.planIndex };
    if (data.selectedPlan !== input.planIndex) {
      tx.update(menuRef, { selectedPlan: input.planIndex, updatedAt: FieldValue.serverTimestamp() });
    }
    const result = { menu: toResult(next, input.mealType) };
    finishRequest(tx, ctx, result);
    return result;
  });
}

/**
 * 料理を1品入れ替える・足す（swap・addToMenu）
 * @param {FirebaseFirestore.DocumentReference} menuRef
 * @param {Object} input
 * @param {Object} recipe 新しい料理（L05 loadRecipes の形）
 * @param {MenuEngine} engine
 * @param {Object} ctx
 * @returns {Promise<Object>}
 */
async function replaceDish(menuRef, input, recipe, engine, ctx) {
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(menuRef);
    const data = checkMenu(snap, input.mealType);
    const category = recipe.category;

    // どの案を変えるか
    const plans = input.mealType === 'dinner' ? [...data.plans] : [data[input.mealType]];
    let index = 0;
    if (input.mealType === 'dinner') {
      index = input.planIndex ?? (Number.isInteger(data.selectedPlan) ? data.selectedPlan : 0);
      if (index >= plans.length) throw new ApiError(400, 'E99', { fields: { planIndex: 'E99' } });
    }
    const plan = plans[index];
    const dishes = Array.isArray(plan?.dishes) ? plan.dishes : [];

    // 同じ区分に同じレシピがもうある（2回目の送信・もう入れ替わっている）なら書かずに今の献立を返す
    const already = dishes.some((d) => d.category === category && d.recipeId === recipe.id);
    let from = null;
    if (!already && input.action === 'swap') {
      from = dishes.find((d) => d.category === category && d.recipeId === input.oldRecipeId) ?? null;
      if (!from) throw new ApiError(409, '05.E01'); // 献立が作り直された・ほかの端末で入れ替えた
    }
    if (!already && input.action === 'addToMenu') {
      from = dishes.find((d) => d.category === category) ?? null;
    }

    let next = data;
    if (!already) {
      const newDish = { recipeId: recipe.id, category, name: recipe.title, photoUrl: recipe.photoUrl ?? null };
      const newDishes = from
        ? dishes.map((d) => (d === from ? newDish : d))
        : [...dishes, newDish];
      const newPlan = await rebuildPlan(engine, plan, newDishes, recipe, from);
      plans[index] = newPlan;

      const entry = {
        mealType: input.mealType,
        planIndex: input.mealType === 'dinner' ? index : null,
        category,
        from: from ? { recipeId: from.recipeId, name: from.name ?? '' } : null,
        to: { recipeId: recipe.id, name: recipe.title },
        by: ctx.uid,
        at: new Date(),
      };
      const swapped = [...(Array.isArray(data.swapped) ? data.swapped : []), entry];
      const patch = { swapped, updatedAt: FieldValue.serverTimestamp() };
      if (input.mealType === 'dinner') patch.plans = plans;
      else patch[input.mealType] = plans[0];
      tx.update(menuRef, patch);
      next = { ...data, ...patch };
    }

    const result = { menu: toResult(next, input.mealType) };
    finishRequest(tx, ctx, result);
    return result;
  });
}

/**
 * 入れ替えたあとの案（調理時間・材料費・補完度を出し直す）
 * @param {MenuEngine} engine
 * @param {Object} plan 元の案
 * @param {Array<Object>} dishes 入れ替えたあとの料理
 * @param {Object} recipe 新しい料理（候補の形）
 * @param {Object|null} from 元の料理（追加のときは null）
 * @returns {Promise<Object>}
 */
async function rebuildPlan(engine, plan, dishes, recipe, from) {
  // 元の料理も一緒に読む（出し直せないときの差し引きに使う）
  const recipes = await engine.loadRecipes([...dishes.map((d) => d.recipeId), from?.recipeId]);
  recipes.set(recipe.id, recipe);
  const list = dishes.map((d) => recipes.get(d.recipeId));
  if (list.every(Boolean)) {
    // 種類（quick など）・昼食や朝食のコメントなど、案のほかの項目はそのまま残す
    return { ...plan, ...(await engine.replan(list, plan.type ?? null)) };
  }
  // 料理のどれかが検索用データから消えている：料理だけを入れ替え、時間と材料費は差し引きで直す
  const old = from ? recipes.get(from.recipeId) : null;
  return {
    ...plan,
    dishes,
    cookTime: Math.max(0, (Number(plan.cookTime) || 0) - (old?.time ?? 0) + recipe.time),
    cost: Math.max(0, Math.round((Number(plan.cost) || 0) - (old?.cost ?? 0) + recipe.cost)),
  };
}

/**
 * アレルゲンを確かめるための MenuEngine（世帯の家族全員を「食べる家族」にする）
 * @param {string} householdId
 * @param {string} date
 * @returns {Promise<MenuEngine>}
 */
async function makeEngine(householdId, date) {
  const [houseSnap, memberSnap] = await Promise.all([
    db.doc(`households/${householdId}`).get(),
    db.collection(`households/${householdId}/members`).get(),
  ]);
  const members = memberSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  return new MenuEngine({ id: householdId, ...(houseSnap.exists ? houseSnap.data() : {}) }, members, date);
}

/**
 * 献立があるか・作成中でないかを確かめる
 * @param {FirebaseFirestore.DocumentSnapshot} snap
 * @param {string} mealType
 * @returns {Object} menus/{date} の中身
 * @throws {ApiError} 400 06.E02（献立がまだない）・409 04b.W01（作成中）
 */
function checkMenu(snap, mealType) {
  const data = snap.exists ? snap.data() : null;
  const has = mealType === 'dinner'
    ? Array.isArray(data?.plans) && data.plans.length > 0
    : Array.isArray(data?.[mealType]?.dishes) && data[mealType].dishes.length > 0;
  if (!has) throw new ApiError(400, '06.E02');
  const until = toMillis(data.generating?.expiresAt);
  if (until && until > Date.now()) throw new ApiError(409, '04b.W01');
  return data;
}

/**
 * 画面に返す献立
 * @param {Object} data menus/{date}（書いたあとの内容）
 * @param {string} mealType
 * @returns {Object}
 */
function toResult(data, mealType) {
  const plan = mealType === 'dinner' ? null : data[mealType] ?? null;
  return {
    mealType,
    plans: mealType === 'dinner' ? data.plans ?? [] : plan ? [plan] : [],
    selectedPlan: mealType === 'dinner' && Number.isInteger(data.selectedPlan) ? data.selectedPlan : null,
    swapped: (Array.isArray(data.swapped) ? data.swapped : [])
      .filter((s) => (s.mealType ?? 'dinner') === mealType)
      .map((s) => ({ ...s, at: s.at ? new Date(toMillis(s.at)).toISOString() : null })),
    portions: (mealType === 'dinner' ? data.portions : plan?.portions) ?? null,
    simple: Boolean(mealType === 'dinner' ? data.simple : plan?.simple),
    comment: (mealType === 'dinner' ? data.comment : plan?.comment) ?? '',
    regenerateCount: data.regenerateCount ?? 0,
  };
}

/**
 * Timestamp・Date・数字をミリ秒にする
 * @param {*} v
 * @returns {number}
 */
function toMillis(v) {
  if (!v) return 0;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (v instanceof Date) return v.getTime();
  return Number(v) || 0;
}
