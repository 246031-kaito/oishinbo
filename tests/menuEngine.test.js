// L05 menuEngine.js の単体テスト（npm test で動く。先に npm --prefix functions install をしておく）
// Firestore には触らず、メモリの中の仮のデータベース（fakeDb）を渡して確かめる。
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.GCLOUD_PROJECT ??= 'demo-test'; // admin.js の初期化のため（本物には接続しない）
const { default: MenuEngine } = await import('../functions/lib/menuEngine.js');

// ---- 仮のデータベース（collection().where().get()・doc()・getAll() だけ）
function fakeDb(data) {
  const snap = (path, v) => ({ id: path.split('/').pop(), exists: v !== undefined, data: () => v });
  const query = (path, filters = []) => ({
    where: (field, op, value) => query(path, [...filters, [field, op, value]]),
    get: async () => {
      const prefix = `${path}/`;
      const docs = Object.entries(data)
        .filter(([p]) => p.startsWith(prefix) && !p.slice(prefix.length).includes('/'))
        .filter(([, v]) => filters.every(([f, op, val]) => (op === '>=' ? v[f] >= val : op === '<=' ? v[f] <= val : v[f] === val)))
        .map(([p, v]) => snap(p, v));
      return { docs };
    },
  });
  return {
    collection: (path) => query(path),
    doc: (path) => ({ path }),
    getAll: async (...refs) => refs.map((r) => snap(r.path, data[r.path])),
  };
}

const N = (o) => ({ energy: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, calcium: 0, iron: 0, salt: 0, ...o });
const recipe = (category, title, time, cost, nutrients, extra = {}) => ({ title, category, time, cost, nutrients: N(nutrients), allergens: [], ...extra });

const HID = 'h1';
const DATE = '2026-12-10';
const adult = { id: 'm1', birthDate: '1990-01-01', sex: 'female', height: 160, weight: 55, activityLevel: 'normal', goal: 'keep', allergens: [], dislikes: [] };
const child = { id: 'm2', birthDate: '2018-05-01', sex: 'male', allergens: ['卵'], dislikes: ['ピーマン 果実 生'] };

function baseData() {
  return {
    'searchIndex/r01': recipe('staple', 'ごはん', 5, 40, { energy: 234, carbs: 55, protein: 3.8 }),
    'searchIndex/r02': recipe('staple', '玄米ごはん', 5, 60, { energy: 228, carbs: 50, fiber: 2.1, protein: 4.2 }),
    'searchIndex/r03': recipe('staple', 'トースト', 3, 30, { energy: 200, carbs: 30 }, { allergens: ['小麦'] }),
    'searchIndex/r10': recipe('main', '鮭の塩焼き', 15, 180, { protein: 18, calcium: 10, iron: 0.4, salt: 1.2 }),
    'searchIndex/r11': recipe('main', '親子丼の具', 20, 150, { protein: 22, iron: 1.2 }, { allergens: ['卵'] }),
    'searchIndex/r12': recipe('main', 'レバニラ炒め', 20, 160, { protein: 20, iron: 6.5 }),
    'searchIndex/r13': recipe('main', '豚の生姜焼き', 10, 200, { protein: 17, iron: 0.8 }),
    'searchIndex/r14': recipe('main', 'ピーマンの肉詰め', 25, 170, { protein: 15, fiber: 1.5 }),
    'searchIndex/r20': recipe('side', 'ほうれん草のおひたし', 5, 60, { fiber: 2.0, iron: 1.5, calcium: 40 }),
    'searchIndex/r21': recipe('side', 'ひじきの煮物', 15, 50, { fiber: 3.5, iron: 2.5, calcium: 80 }),
    'searchIndex/r22': recipe('side', 'きゅうりの浅漬け', 3, 30, { fiber: 0.5 }),
    'searchIndex/r30': recipe('soup', '豆腐とわかめのみそ汁', 10, 50, { protein: 4, calcium: 60, salt: 1.5 }),
    'searchIndex/r99': recipe('main', '下書き', 10, 100, { protein: 10 }, { draft: true }),
    [`households/${HID}/searchIndex/h01`]: recipe('side', '家の小松菜炒め', 8, 70, { calcium: 120, iron: 2.0, fiber: 1.5 }),
    // 苦手な食材の確認用の材料（ピーマン＝F058）
    'recipes/r01': { ingredients: [{ foodId: 'F001' }] }, 'recipes/r02': { ingredients: [{ foodId: 'F002' }] },
    'recipes/r03': { ingredients: [{ foodId: 'F003' }] }, 'recipes/r10': { ingredients: [{ foodId: 'F024' }] },
    'recipes/r11': { ingredients: [{ foodId: 'F009' }, { foodId: 'F036' }] }, 'recipes/r12': { ingredients: [{ foodId: 'F068' }] },
    'recipes/r13': { ingredients: [{ foodId: 'F016' }] }, 'recipes/r14': { ingredients: [{ foodId: 'F058' }, { foodId: 'F023' }] },
    'recipes/r20': { ingredients: [{ foodId: 'F053' }] }, 'recipes/r21': { ingredients: [{ foodId: 'F080' }] },
    'recipes/r22': { ingredients: [{ foodId: 'F057' }] }, 'recipes/r30': { ingredients: [{ foodId: 'F042' }, { foodId: 'F075' }] },
    'recipes/h01': { ingredients: [{ foodId: 'F054' }] },
    // 2日前に作った料理（除く）・10日前に作った料理（除かない）
    [`households/${HID}/meals/a`]: { date: '2026-12-08', recipeId: 'r13', kind: 'home' },
    [`households/${HID}/meals/b`]: { date: '2026-11-30', recipeId: 'r10', kind: 'home' },
  };
}

test('pickCandidates：アレルゲン・苦手な食材・直近3日の料理・下書きを除く', async () => {
  const engine = new MenuEngine({ id: HID }, [adult, child], DATE, { db: fakeDb(baseData()) });
  const ids = (await engine.pickCandidates()).map((r) => r.id);
  assert.ok(!ids.includes('r11'), '卵を含む親子丼は除く');
  assert.ok(!ids.includes('r14'), 'ピーマンを含む肉詰めは除く');
  assert.ok(!ids.includes('r13'), '2日前に作った生姜焼きは除く');
  assert.ok(!ids.includes('r99'), '下書きは除く');
  assert.ok(ids.includes('r10'), '10日前の鮭は残す');
  assert.ok(ids.includes('h01'), '世帯内のレシピも候補に入る');
});

test('pickCandidates：材料が読めないレシピは、苦手な食材のある家族がいるときは除く', async () => {
  const data = baseData();
  delete data['recipes/r12'];
  const engine = new MenuEngine({ id: HID }, [adult, child], DATE, { db: fakeDb(data) });
  const ids = (await engine.pickCandidates()).map((r) => r.id);
  assert.ok(!ids.includes('r12'));
  // 苦手な食材もその他のアレルギーもない家族だけなら、recipes は読まない
  const engine2 = new MenuEngine({ id: HID }, [adult], DATE, { db: fakeDb(data) });
  assert.ok((await engine2.pickCandidates()).map((r) => r.id).includes('r12'));
});

test('pickCandidates：直近7日の scores で鉄が足りないと、鉄の多い料理の補完度が高い', async () => {
  const data = baseData();
  for (let d = 3; d <= 9; d++) {
    data[`households/${HID}/scores/2026-12-0${d}_m1`] = { ratios: { energy: 95, protein: 100, fat: 100, carbs: 100, fiber: 90, calcium: 90, iron: 40, salt: 100 } };
  }
  const engine = new MenuEngine({ id: HID }, [adult], DATE, { db: fakeDb(data) });
  const list = await engine.pickCandidates();
  const cov = Object.fromEntries(list.map((r) => [r.id, r.coverage]));
  assert.ok(cov.r12 > cov.r10, `レバニラ(${cov.r12}) > 鮭(${cov.r10})`);
  assert.match(engine.buildPrompt(list, 'dinner'), /鉄（目標より約60%少ない）/);
});

test('buildPrompt：個人の情報（名前・アレルギー）を入れない', async () => {
  const named = { ...adult, name: '松井花子', displayName: 'はなこ', allergens: ['そば'] };
  const engine = new MenuEngine({ id: HID, name: '松井家' }, [named], DATE, { db: fakeDb(baseData()) });
  const p = engine.buildPrompt(await engine.pickCandidates(), 'dinner');
  for (const w of ['松井', 'はなこ', 'そば', '1990']) assert.ok(!p.includes(w), `「${w}」を送らない`);
  assert.match(p, /食べる人数：1人/);
  assert.match(p, /"id":"r01"/);
});

test('validate：正しい答えは true、候補にない・区分が足りない・重複は false', async () => {
  const engine = new MenuEngine({ id: HID }, [adult], DATE, { db: fakeDb(baseData()) });
  const c = await engine.pickCandidates();
  const plan = (...ids) => ({ dishes: ids.map((recipeId) => ({ recipeId, category: 'main' })) }); // 区分は候補の方を見る
  const good = { plans: [plan('r01', 'r10', 'r20'), plan('r02', 'r12', 'r22', 'r30'), plan('r01', 'r12', 'r21')], comment: 'ok' };
  assert.equal(engine.validate(good, c), true);
  assert.equal(engine.validate({ ...good, plans: good.plans.slice(0, 2) }, c), false, '2案しかない');
  assert.equal(engine.validate({ ...good, plans: [plan('r01', 'r11', 'r20'), good.plans[1], good.plans[2]] }, [...c].filter((r) => r.id !== 'r11')), false, '候補にない料理');
  assert.equal(engine.validate({ ...good, plans: [plan('r01', 'r10'), good.plans[1], good.plans[2]] }, c), false, '副菜がない');
  assert.equal(engine.validate({ ...good, plans: [plan('r01', 'r10', 'r20', 'r20'), good.plans[1], good.plans[2]] }, c), false, '同じ料理が2回');
  assert.equal(engine.validate({ ...good, plans: [plan('r01', 'r10', 'r12', 'r20'), good.plans[1], good.plans[2]] }, c), false, '主菜が2品');
  assert.equal(engine.validate(null, c), false);
  assert.equal(engine.validate({ plans: [plan('r01', 'r30')] }, c, 'breakfast'), true, '朝食は1案');
});

test('toMenu：P07 が読む形になる（時間・材料費は合計、補完度・補える栄養素）', async () => {
  const engine = new MenuEngine({ id: HID }, [adult, child], DATE, { db: fakeDb(baseData()) });
  const c = await engine.pickCandidates();
  const d = (...ids) => ({ dishes: ids.map((recipeId) => ({ recipeId, category: 'x' })) });
  const menu = engine.toMenu({ plans: [d('r20', 'r10', 'r01'), d('r02', 'r12', 'r22'), d('r01', 'r12', 'r21', 'r30')], comment: 'こんばんは', nextBreakfast: d('r01', 'r30') }, c);
  assert.deepEqual(menu.plans.map((p) => p.type), ['quick', 'save', 'nutrition']);
  assert.deepEqual(menu.plans[0].dishes.map((x) => x.category), ['staple', 'main', 'side'], '区分の順に並べ直す');
  assert.equal(menu.plans[0].cookTime, 5 + 15 + 5);
  assert.equal(menu.plans[0].cost, 40 + 180 + 60);
  assert.ok(menu.plans[2].coverage > 0 && menu.plans[2].coverage <= 100);
  assert.ok(Array.isArray(menu.plans[2].fills));
  assert.equal(menu.simple, false);
  assert.equal(menu.nextBreakfast.dishes.length, 2);
  assert.equal(menu.portions.members.length, 2);
});

test('simpleMenu：時短は早い順・節約は安い順・栄養しっかりは補完度の順で、区分ごとに1品', async () => {
  const engine = new MenuEngine({ id: HID }, [adult], DATE, { db: fakeDb(baseData()) });
  const c = await engine.pickCandidates();
  const menu = engine.simpleMenu(c);
  assert.equal(menu.simple, true);
  assert.equal(menu.plans.length, 3);
  for (const p of menu.plans) {
    const cats = p.dishes.map((x) => x.category);
    assert.deepEqual(cats.filter((x) => x !== 'soup'), ['staple', 'main', 'side']);
    assert.equal(new Set(cats).size, cats.length);
  }
  assert.ok(menu.plans[0].cookTime <= menu.plans[2].cookTime, '時短の案が一番早い');
  assert.ok(engine.validate({ plans: menu.plans }, c), '簡易献立も validate を通る');
  assert.ok(menu.nextBreakfast);
  const lunch = engine.simpleMenu(c, 'lunch');
  assert.equal(lunch.plans.length, 1);
  assert.equal(engine.simpleMenu([], 'dinner').plans.length, 0, '候補がなければ案なし');
});

test('portions：目標エネルギーの比で 0.5〜1.3 倍', () => {
  const baby = { id: 'm3', birthDate: '2025-06-01', sex: 'female' };
  const big = { id: 'm4', targets: { energy: 3200 } };
  const engine = new MenuEngine({ id: HID }, [adult, child, baby, big], DATE, { db: fakeDb({}) });
  const { members, total } = engine.portions(null);
  const r = Object.fromEntries(members.map((m) => [m.memberId, m.ratio]));
  assert.ok(r.m1 >= 0.8 && r.m1 <= 1.1, `大人 ${r.m1}`);
  assert.ok(r.m2 >= 0.5 && r.m2 < r.m1, `子ども ${r.m2}`);
  assert.equal(r.m3, 0.5, '3歳未満は最小');
  assert.equal(r.m4, 1.3, '上限は 1.3');
  assert.equal(total, Math.round((r.m1 + r.m2 + r.m3 + r.m4) * 10) / 10);
});

test('schema：夕食だけ nextBreakfast がある', () => {
  assert.ok(MenuEngine.schema('dinner').properties.nextBreakfast);
  assert.equal(MenuEngine.schema('lunch').properties.nextBreakfast, undefined);
});
