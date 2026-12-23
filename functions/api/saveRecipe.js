/**
- F07 saveRecipe.js — レシピの投稿
- 内部設計書 Ver.1.12「F07 saveRecipe.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
- 処理概要：レシピの新規保存・下書き・編集・削除。成分表と g 換算表から1人前の栄養素・材料費を計算し、アレルゲンと栄養タグを付け、NGワードを確認する。公開範囲に合わせて検索用データを作る。写真は画面が一時フォルダ（tmp）に送ったものを、保存に成功したときだけ正式な場所に移す。画面：13 レシピ投稿・04 レシピ詳細。
 *
- 使うシート：L01 admin.js、L02 auth.js、L03 http.js、K02 nutrition.js
- 使われているシート：P10 RecipeDetailView.vue、P18 RecipePostView.vue
- 利用するモジュール（実装するときに import する）：../lib/admin.js, ../lib/auth.js, ../lib/http.js, ../shared/nutrition.js, ../shared/data/foods.json・gram.json・allergens.json・prices.json, ../data/ngWords.json
-   （JSON は  import foods from '../shared/data/foods.json' with { type: 'json' };  のように with を付けて読む）
- 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）。入口は functions/index.js（L03 wrap で包む）
 */

import { getDownloadURL } from 'firebase-admin/storage';
import { db, bucket, FieldValue } from '../lib/admin.js';
import { ApiError, finishRequest, log } from '../lib/http.js';
import foods from '../shared/data/foods.json' with { type: 'json' };
import grams from '../shared/data/gram.json' with { type: 'json' };
import allergensData from '../shared/data/allergens.json' with { type: 'json' };
import prices from '../shared/data/prices.json' with { type: 'json' };
import ngWords from '../data/ngWords.json' with { type: 'json' };
import { NUTRIENTS } from '../shared/nutrition.js';

const DAILY_REF = {
  protein: 65,
  fiber: 20,
  calcium: 700,
  iron: 8.5,
};
const TAG_KEYS = ['protein', 'fiber', 'calcium', 'iron'];
const CATEGORIES = ['staple', 'main', 'side', 'soup', 'other'];
const GENRES = ['japanese', 'western', 'chinese', 'other'];
const VISIBILITIES = ['public', 'household'];

const foodById = new Map(
  Array.isArray(foods)
    ? foods.map((f) => [f.id ?? f.foodId, f])
    : Object.entries(foods || {}).map(([k, v]) => [k, { id: k, ...v }])
);
const ngList = Array.isArray(ngWords) ? ngWords : ngWords?.words || [];
const round1 = (n) => Math.round(n * 10) / 10;

function hasNgWord(...texts) {
  const text = texts.filter(Boolean).join('\n').toLowerCase();
  return ngList.some((w) => w && text.includes(String(w).toLowerCase()));
}

function toGrams(food, amount, unit) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) {
    throw new ApiError(400, '11.E03', { fields: { ingredients: '11.E03' } });
  }

  //1.g・kg
  if (unit === 'g') return num;
  if (unit === 'kg') return num * 1000;

  const foodId = food?.id ?? food?.foodId;
  const gramFood = foodId ? grams?.foods?.[foodId] : null;

  //2.foods[食品ID].units にあれば 量×その g
  const unitGram = gramFood?.units?.[unit] ?? food?.units?.[unit];
  if (typeof unitGram === 'number' && Number.isFinite(unitGram) && unitGram > 0) {
    return num * unitGram;
  }

  //3.volume にあれば 量×ml×gPerMl（書いていなければ defaultGPerMl）
  const volMl = grams?.volume?.[unit];
  if (typeof volMl === 'number' && Number.isFinite(volMl) && volMl > 0) {
    const rawGPerMl = gramFood?.gPerMl ?? food?.gPerMl ?? grams?.defaultGPerMl ?? 1;
    const gPerMl = typeof rawGPerMl === 'number' && Number.isFinite(rawGPerMl) && rawGPerMl > 0 ? rawGPerMl : 1;
    return num * volMl * gPerMl;
  }

  //4.approx にあれば その g
  const approxGram = grams?.approx?.[unit];
  if (typeof approxGram === 'number' && Number.isFinite(approxGram) && approxGram >= 0) {
    return approxGram;
  }

  //5.どれでもなければエラー
  throw new ApiError(400, '11.E03', { fields: { ingredients: '11.E03' } });
}

function getAllergensByFood(food) {
  const result = new Set();
  const name = String(food?.name ?? food?.foodName ?? '').trim();
  const byFoodName = allergensData?.byFoodName;
  if (!name || !byFoodName || typeof byFoodName !== 'object') return result;

  for (const [foodNameKey, entry] of Object.entries(byFoodName)) {
    if (!foodNameKey) continue;
    if (name === foodNameKey || name.includes(foodNameKey) || foodNameKey.includes(name)) {
      const codes = Array.isArray(entry) ? entry : entry?.allergens || entry?.items || [];
      codes.forEach((c) => c && result.add(String(c)));
    }
  }
  return result;
}

function calcMetrics(ingredients = [], servings = 1, { draft = false } = {}) {
  const sum = Object.fromEntries(NUTRIENTS.map((k) => [k, 0]));
  let totalCost = 0;
  const allergens = new Set();

  for (const item of ingredients) {
    const food = foodById.get(item?.foodId);
    if (!food) {
      if (draft) continue;
      throw new ApiError(400, '11.E02', { fields: { ingredients: '11.E02' } });
    }

    let g;
    try {
      g = toGrams(food, item.amount, item.unit);
    } catch (e) {
      if (draft) continue;
      throw e;
    }

    const rate = g / 100;

    for (const k of NUTRIENTS) {
      sum[k] += Number(food.nutrients?.[k] ?? food[k] ?? 0) * rate;
    }

    const unitPrice = Number(prices?.[item.foodId]?.pricePer100g ?? 0);
    if (Number.isFinite(unitPrice) && unitPrice > 0) {
      totalCost += unitPrice * rate;
    }

    getAllergensByFood(food).forEach((a) => allergens.add(a));
  }

  const nutrients = Object.fromEntries(NUTRIENTS.map((k) => [k, round1(sum[k] / servings)]));
  const cost = Math.round(totalCost / servings);
  const tags = TAG_KEYS.filter((k) => DAILY_REF[k] && nutrients[k] >= DAILY_REF[k] * 0.3);

  return { nutrients, cost, allergens: [...allergens], tags };
}

function validateInput(recipe, draft) {
  if (!recipe || typeof recipe !== 'object') throw new ApiError(400, '11.E01');

  const title = (recipe.title || '').trim();
  if (!title || title.length > 50) {
    throw new ApiError(400, '11.E01', { fields: { title: '11.E01' } });
  }

  const stepTexts = (recipe.steps || []).map((s) => s?.text || '');
  if (hasNgWord(title, recipe.description, ...stepTexts)) {
    throw new ApiError(400, '11.E05');
  }
  if (draft) return;

  const fields = {};
  if (!CATEGORIES.includes(recipe.category)) fields.category = '11.E01';
  if (!GENRES.includes(recipe.genre)) fields.genre = '11.E01';
  if (!VISIBILITIES.includes(recipe.visibility)) fields.visibility = '11.E01';

  const time = Number(recipe.time);
  if (!Number.isInteger(time) || time < 1 || time > 600) fields.time = '11.E03';

  const servings = Number(recipe.servings);
  if (!Number.isInteger(servings) || servings < 1 || servings > 20) fields.servings = '11.E03';

  if (!Array.isArray(recipe.ingredients) || !recipe.ingredients.length || recipe.ingredients.length > 30) {
    fields.ingredients = '11.E01';
  }
  if (!Array.isArray(recipe.steps) || !recipe.steps.length || recipe.steps.length > 20) {
    fields.steps = '11.E01';
  } else if (recipe.steps.some((s) => !s?.text?.trim())) {
    fields.steps = '11.E01';
  }

  if (Object.keys(fields).length) {
    throw new ApiError(400, Object.values(fields)[0], { fields });
  }
}

//tmpから正式なパスへコピー（失敗には500 E99tmpは残す）
async function movePhoto(path, uid, recipeId, oldOfficial, copied, tmpFiles) {
  if (!path) return null;
  if (typeof path !== 'string' || path.includes('..')) throw new ApiError(400, '11.E01');

  const tmpPrefix = `recipeImages/${uid}/tmp/`;
  const destPrefix = `recipeImages/${uid}/${recipeId}/`;

  if (path.startsWith(destPrefix) && oldOfficial.has(path)) return path;
  if (!path.startsWith(tmpPrefix)) throw new ApiError(403, 'E91');

  const fileName = path.slice(tmpPrefix.length);
  if (!fileName || fileName.includes('/')) throw new ApiError(400, '11.E01');

  const b = bucket();
  const src = b.file(path);
  const dest = b.file(`${destPrefix}${fileName}`);

  try {
    const [exists] = await dest.exists();
    if (!exists) {
      await src.copy(dest);
      copied.push(dest);
    }
    tmpFiles.push(src);
    return dest.name;
  } catch {
    throw new ApiError(500, 'E99');
  }
}

async function deleteSubcollection(colRef) {
  const snap = await colRef.limit(500).get();
  if (snap.empty) return;
  const batch = db.batch();
  snap.docs.forEach((d) => batch.delete(d.ref));
  await batch.commit();
  if (snap.size === 500) await deleteSubcollection(colRef);
}

async function handleSave(body, ctx, existingDoc) {
  const { recipeId, draft = false, recipe } = body;
  if (typeof draft !== 'boolean') throw new ApiError(400, '11.E01');

  validateInput(recipe, draft);
  if (!draft && recipe.visibility === 'household' && !ctx.householdId) {
    throw new ApiError(403, 'E91');
  }

  const prev = existingDoc?.exists ? existingDoc.data() : null;
  const oldOfficial = new Set([
    ...(prev?.imagePaths || []),
    ...(prev?.steps || []).map((s) => s?.photo).filter(Boolean),
  ]);

  const servings = Number(recipe.servings) || 1;
  const metrics = calcMetrics(recipe.ingredients || [], servings, { draft });

  const copied = [];
  const tmpFiles = [];
  const imagePaths = [];
  const steps = [];
  let photoUrl = null;

  try {
    for (const p of (recipe.imagePaths || []).slice(0, 5)) {
      const moved = await movePhoto(p, ctx.uid, recipeId, oldOfficial, copied, tmpFiles);
      if (moved) imagePaths.push(moved);
    }

    for (const s of recipe.steps || []) {
      const photo = s?.photo ? await movePhoto(s.photo, ctx.uid, recipeId, oldOfficial, copied, tmpFiles) : null;
      steps.push({ text: (s?.text || '').trim(), ...(photo ? { photo } : {}) });
    }

    if (imagePaths[0]) {
      photoUrl = await getDownloadURL(bucket().file(imagePaths[0]));
    }
  } catch (e) {
    await Promise.allSettled(copied.map((f) => f.delete({ ignoreNotFound: true })));
    throw e instanceof ApiError ? e : new ApiError(500, 'E99');
  }

  const rawDisplayName = ctx?.member?.displayName;
  const authorName =
    typeof rawDisplayName === 'string' && rawDisplayName.trim()
      ? rawDisplayName.trim()
      : null;

  const visibility = VISIBILITIES.includes(recipe.visibility) ? recipe.visibility : 'household';
  const docData = {
    title: recipe.title.trim(),
    imagePaths,
    photoUrl,
    time: Number(recipe.time) || 0,
    servings,
    description: (recipe.description || '').trim(),
    genre: GENRES.includes(recipe.genre) ? recipe.genre : 'other',
    category: CATEGORIES.includes(recipe.category) ? recipe.category : 'main',
    makeAhead: Boolean(recipe.makeAhead),
    ingredients: (recipe.ingredients || []).map((i) => ({
      foodId: i.foodId,
      amount: i.amount === '' || i.amount == null ? null : Number(i.amount),
      unit: i.unit ?? null,
    })),
    steps,
    visibility,
    householdId: ctx.householdId || null,
    authorUid: ctx.uid,
    authorName,
    ...metrics,
    draft,
    hidden: prev?.hidden ?? false,
    deleted: false,
    reviewedOk: prev?.reviewedOk ?? false,
    updatedAt: FieldValue.serverTimestamp(),
  };

  const result = {
    recipeId,
    nutrients: metrics.nutrients,
    allergens: metrics.allergens,
    tags: metrics.tags,
  };

  const batch = db.batch();
  const recipeRef = db.collection('recipes').doc(recipeId);
  const pubIdx = db.collection('searchIndex').doc(recipeId);
  const hhIdx = ctx.householdId
    ? db.collection('households').doc(ctx.householdId).collection('searchIndex').doc(recipeId)
    : null;

  batch.set(recipeRef, docData, { merge: true });

  if (draft || docData.hidden) {
    batch.delete(pubIdx);
    if (hhIdx) batch.delete(hhIdx);
  } else {
    const idxData = {
      title: docData.title,
      category: docData.category,
      genre: docData.genre,
      time: docData.time,
      cost: docData.cost,
      tags: docData.tags,
      allergens: docData.allergens,
      nutrients: docData.nutrients,
      makeAhead: docData.makeAhead,
      description: docData.description.slice(0, 50),
      authorName: docData.authorName,
      imagePath: imagePaths[0] || null,
      photoUrl,
    };
    if (visibility === 'public') {
      batch.set(pubIdx, idxData);
      if (hhIdx) batch.delete(hhIdx);
    } else {
      batch.delete(pubIdx);
      if (hhIdx) batch.set(hhIdx, idxData);
    }
  }

  finishRequest(batch, ctx, result);

  try {
    await batch.commit();
  } catch {
    await Promise.allSettled(copied.map((f) => f.delete({ ignoreNotFound: true })));
    throw new ApiError(500, 'E99');
  }

  //成功後にtmpと外れた古い正式画像を掃除
  const activeSet = new Set([...imagePaths, ...steps.map((s) => s.photo).filter(Boolean)]);
  const b = bucket();
  const staleDeletes = [...oldOfficial]
    .filter((p) => !activeSet.has(p))
    .map((p) => b.file(p).delete({ ignoreNotFound: true }));

  await Promise.allSettled([
    ...tmpFiles.map((f) => f.delete({ ignoreNotFound: true })),
    ...staleDeletes,
  ]);

  return result;
}

async function handleDelete(body, ctx, existingDoc) {
  const { recipeId } = body;
  if (!existingDoc?.exists) throw new ApiError(400, '11.E01');

  const recipeRef = db.collection('recipes').doc(recipeId);
  const pubIdx = db.collection('searchIndex').doc(recipeId);
  const hhId = existingDoc.data()?.householdId || ctx.householdId;
  const hhIdx = hhId ? db.collection('households').doc(hhId).collection('searchIndex').doc(recipeId) : null;
  const result = { recipeId, deleted: true };

  const batch = db.batch();
  batch.update(recipeRef, {
    deleted: true, hidden: true,
    deletedAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  batch.delete(pubIdx);
  if (hhIdx) batch.delete(hhIdx);
  finishRequest(batch, ctx, result);

  await batch.commit();

  //コミット済みを優先し、後片付けの失敗はログだけ出してスルー
  try { await deleteSubcollection(recipeRef.collection('comments')); }
  catch (e) { log('WARN', { fn: 'saveRecipe', requestId: ctx.requestId, uid: ctx.uid, step: 'deleteComments', msg: String(e) }); }

  try { await bucket().deleteFiles({ prefix: `recipeImages/${ctx.uid}/${recipeId}/`, force: true }); }
  catch (e) { log('WARN', { fn: 'saveRecipe', requestId: ctx.requestId, uid: ctx.uid, step: 'deletePhotos', msg: String(e) }); }

  return result;
}

/**
action（save・delete）で分ける
@param {Object} body 画面から送られたJSON（requestIdはL03wrapが確かめ済み）
@param {Object} ctx L03 wrap が作る（uid・householdId・member・isHost・isAdmin・deadline・requestId）
@returns {Promise<Object>} 画面に返す値（{ ok: true, data: 返す値 } になる）
try catch：写真のコピーに失敗 → 500（E99）。tmpはそのまま残す（画面は答えが決まった失敗のときだけ消す。残ってもF10が消す）
処理内容詳細：内部設計書 Ver.1.12「F07 saveRecipe.js」
 */
export async function handler(body, ctx) {
  //ログインの確認はL03wrapが済ませている（ctx.uid・ctx.householdId・ctx.member・ctx.isHost・ctx.isAdmin）
  const { action, recipeId } = body || {};
  if (!recipeId || typeof recipeId !== 'string' || recipeId.includes('/')) {
    throw new ApiError(400, '11.E01');
  }

  const recipeRef = db.collection('recipes').doc(recipeId);
  const existingDoc = await recipeRef.get();

  if (existingDoc.exists) {
    const data = existingDoc.data();
    if (data?.deleted || data?.authorUid !== ctx.uid) {
      throw new ApiError(403, 'E91');
    }
  }

  if (action === 'save') return handleSave(body, ctx, existingDoc);
  if (action === 'delete') return handleDelete(body, ctx, existingDoc);
  throw new ApiError(400, '11.E01');
}