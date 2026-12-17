/**
 * L05 menuEngine.js — 献立の候補選び・チェック・簡易献立
 * 内部設計書 Ver.1.12「L05 menuEngine.js」
 *
 * 処理概要：献立作成（createMenu）で使う部品。AIに渡す候補のレシピを約40件にしぼり、AIの答えが条件を守っているか確かめ、AIが使えないときの簡易献立（3案）を作る。
 *
 * 使うシート：L01 admin.js、K02 nutrition.js、K01 dateJst.js（ほかに K03 goals.js・L03 http.js の log）
 * 使われているシート：F04 createMenu.js、F05 menuAction.js（loadRecipes・allergenOf・replan）
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）
 *
 * F04 createMenu.js での使い方（例）：
 *   const engine = new MenuEngine({ id: householdId, ...household }, eaters, date);   // eaters：今日家で食べる家族（members の { id, ...data }）
 *   const candidates = await engine.pickCandidates();
 *   let menu;
 *   try {
 *     const output = await gemini.generateJson(engine.buildPrompt(candidates, 'dinner'), MenuEngine.schema('dinner'), { deadline });
 *     menu = engine.validate(output, candidates, 'dinner') ? engine.toMenu(output, candidates, 'dinner') : null;
 *   } catch (e) { if (!(e instanceof UnavailableError)) throw e; }
 *   menu ??= engine.simpleMenu(candidates, 'dinner');   // AI が使えない・答えがおかしい → 簡易献立
 *   // dinner：menu = { plans[3], comment, simple, portions, nextBreakfast }
 *   // lunch・breakfast：menu = { plans[1], comment, simple, portions } → menus/{date}.lunch などに plans[0] を書く
 *
 * menus/{date} に書く案の形（P07 HomeView.vue が読む形）：
 *   plans[] { type（quick 時短・save 節約・nutrition 栄養しっかり）, dishes[{ recipeId, category, name, photoUrl }],
 *             cookTime（分・料理の時間の合計）, cost（1人前の材料費の合計・円）, coverage（補完度 %）, fills[]（補える栄養素の名前） }
 *
 * ★ 設計書に書いていなかったので決めたこと（チームで違う形にするなら直す）
 *   ・不足量（#lacking）：直近7日の scores の割合から、目標に足りない量（1人1日あたり）を家族の平均で出す。
 *     記録がないときは、夕食1食の目安（目標 × 0.4）を「足りない量」にする（たんぱく質・食物繊維・カルシウム・鉄）。
 *   ・苦手な食材：members.dislikes の食品名（foods.json の名前）を foodId にして、レシピの材料（ingredients[].foodId）と比べる。
 *     検索用データには材料がないので、苦手な食材がある家族がいるときだけ recipes/{id} を読む。
 *     アレルギーの「その他」（8品目以外）も、同じ方法で材料と比べる。
 *   ・validate・simpleMenu には type（dinner・lunch・breakfast）を3つ目の引数で渡せる（省略すると dinner）。
 *     dinner は3案（主食・主菜・副菜。汁物は任意）、lunch・breakfast は1案（主食と、主菜・副菜・汁物のどれか1品以上）。
 *   ・toMenu（AIの答えを menus に書く形にする）と schema（AI に渡す答えの形）を足した。
 *   ・F05（1品の入れ替え・追加）のために、loadRecipes（レシピを候補の形で読む）・allergenOf（食べる家族のアレルゲンを含むか）・
 *     replan（入れ替えたあとの案の調理時間・材料費・補完度を出し直す）を足した。
 */
import { db as adminDb } from './admin.js';
import { log } from './http.js';
import * as nutrition from '../shared/nutrition.js';
import { addDays } from '../shared/dateJst.js';
import { calcTargets } from '../shared/goals.js';
import foods from '../shared/data/foods.json' with { type: 'json' };

/** 料理の区分と並び順 */
const CATEGORIES = ['staple', 'main', 'side', 'soup'];

/** 区分の日本語（AIに送る文で使う） */
const CATEGORY_LABEL = { staple: '主食', main: '主菜', side: '副菜', soup: '汁物' };

/** 候補40件の区分ごとの目安（足りない区分の分は、ほかの区分で埋める） */
const QUOTA = { staple: 8, main: 14, side: 12, soup: 6 };

/** 3案の種類（並びは P07 が読む順：0 時短・1 節約・2 栄養しっかり） */
const PLAN_TYPES = ['quick', 'save', 'nutrition'];

/** 栄養素の日本語（fills と AI に送る文で使う） */
const NUTRIENT_LABEL = {
  energy: 'エネルギー', protein: 'たんぱく質', fat: '脂質', carbs: '炭水化物',
  fiber: '食物繊維', calcium: 'カルシウム', iron: '鉄', salt: '食塩',
};

/** 記録がないときに「足りない」とみなす栄養素と、その量（目標に対する割合＝夕食1食分） */
const DEFAULT_LACKING_KEYS = ['protein', 'fiber', 'calcium', 'iron'];
const DINNER_SHARE = 0.4;

/** 取り分けの基準にする大人1人の1日のエネルギー（kcal）と、倍率の範囲 */
const ADULT_ENERGY = 2000;
const PORTION_MIN = 0.5;
const PORTION_MAX = 1.3;

/** 簡易献立のコメント（定型文） */
const SIMPLE_COMMENT = '今日はかんたん提案です。手早く作れる・材料費をおさえる・栄養をしっかりとる、の3つの組み合わせを選びました。';

export default class MenuEngine {
  /**
   * @type {Object}
   */
  #household;

  /**
   * 今日家で食べる家族
   * @type {Array<Object>}
   */
  #eaters;

  /**
   * 直近7日の不足量（1人1日あたり。足りない栄養素だけ）
   * @type {Object}
   */
  #lacking = {};

  /**
   * 足りない割合（%。AIに送る文で使う）
   * @type {Object}
   */
  #lackingRatio = {};

  /**
   * 献立を作る日
   * @type {string}
   */
  #dateKey;

  /**
   * Firestore（テストのときだけ差し替える）
   * @type {Object}
   */
  #db;

  /**
   * @type {number}
   * readonly（書きかえない）
   */
  static #CANDIDATES = 40;

  /** nutrition.coverage がまだ未実装のときに1回だけ WARN を出すための印 */
  static #warnedCoverage = false;

  /**
   * @param {Object} household 世帯（id を入れて渡す：{ id: householdId, ...households/{hid} }）
   * @param {Array<Object>} eaters 今日家で食べる家族（members の { id, ...data }）
   * @param {string} dateKey 献立の日（yyyy-MM-dd）
   * @param {Object} [options] { db }（テストのときだけ。ふだんは省略する）
   */
  constructor(household, eaters, dateKey, options = {}) {
    this.#household = household ?? {};
    this.#eaters = (eaters ?? []).filter(Boolean);
    this.#dateKey = dateKey;
    this.#db = options.db ?? adminDb;
  }

  /** 世帯 ID */
  get #hid() {
    return this.#household.id ?? this.#household.householdId;
  }

  // ===================================================================
  // (1) 候補を選ぶ
  // ===================================================================

  /**
   * 候補を選ぶ
   * @returns {Promise<Array<Object>>} 候補 [{ id, title, category, genre, time, cost, tags, allergens, nutrients, imagePath, photoUrl, coverage }]
   * 処理内容詳細：内部設計書 Ver.1.12「L05 menuEngine.js」
   */
  async pickCandidates() {
    // 1. 検索用データ（全体＋世帯内）を読む。不足量（#lacking）と、直近3日に作った料理も一緒に読む
    const [publicSnap, houseSnap, cooked] = await Promise.all([
      this.#db.collection('searchIndex').get(),
      this.#hid ? this.#db.collection(`households/${this.#hid}/searchIndex`).get() : Promise.resolve({ docs: [] }),
      this.#recentlyCooked(),
      this.#loadLacking(),
    ]);
    const byId = new Map();
    for (const d of [...publicSnap.docs, ...houseSnap.docs]) {
      const r = MenuEngine.#normalize(d.id, d.data());
      if (r) byId.set(r.id, r);
    }

    // 2. 食べる家族のアレルゲン・苦手な食材を含むレシピを除く。直近3日に作った料理も除く
    const { allergens, foodIds } = this.#avoid();
    let list = [...byId.values()].filter((r) =>
      !cooked.has(r.id) && !r.allergens.some((a) => allergens.has(a)));
    if (foodIds.size) {
      const ingredients = await this.#ingredientsOf(list.map((r) => r.id));
      // 材料が読めなかったレシピは、確かめられないので除く（アレルゲンを含むかもしれないため）
      list = list.filter((r) => {
        const ids = ingredients.get(r.id);
        return ids && !ids.some((id) => foodIds.has(id));
      });
    }

    // 3. #lacking に対する coverage で並べ、主食・主菜・副菜・汁物が偏らないよう区分ごとに上位を取って約40件にする
    for (const r of list) r.coverage = this.#coverage(r.nutrients);
    return MenuEngine.#pickByQuota(list, MenuEngine.#CANDIDATES);
  }

  /**
   * 検索用データ1件を、候補の形にそろえる（使えないものは null）
   * @param {string} id
   * @param {Object} data
   * @returns {Object|null}
   */
  static #normalize(id, data) {
    if (!data || data.draft || data.hidden || data.deleted) return null;
    if (!CATEGORIES.includes(data.category) || !data.nutrients) return null;
    return {
      id,
      title: String(data.title ?? ''),
      category: data.category,
      genre: data.genre ?? null,
      time: Number(data.time) || 0,
      cost: Number(data.cost) || 0,
      tags: Array.isArray(data.tags) ? data.tags : [],
      allergens: Array.isArray(data.allergens) ? data.allergens : [],
      nutrients: data.nutrients,
      imagePath: data.imagePath ?? null,
      photoUrl: data.photoUrl ?? data.imageUrl ?? null,
      coverage: 0,
    };
  }

  /**
   * 直近3日（今日を含む）に家で作った料理の recipeId
   * @returns {Promise<Set<string>>}
   */
  async #recentlyCooked() {
    const ids = new Set();
    if (!this.#hid) return ids;
    const snap = await this.#db.collection(`households/${this.#hid}/meals`)
      .where('date', '>=', addDays(this.#dateKey, -3))
      .where('date', '<=', this.#dateKey)
      .get();
    for (const d of snap.docs) {
      const recipeId = d.data()?.recipeId;
      if (recipeId) ids.add(recipeId);
    }
    return ids;
  }

  /**
   * 食べる家族の避けるもの（アレルゲン8品目の名前・苦手な食材とその他のアレルギーの foodId）
   * @returns {{ allergens: Set<string>, foodIds: Set<string> }}
   */
  #avoid() {
    const allergens = new Set();
    const words = new Set();
    for (const m of this.#eaters) {
      for (const a of m.allergens ?? []) {
        allergens.add(a);
        words.add(a); // 8品目以外（その他）は材料の名前で比べる。8品目でも材料の名前で二重に確かめる
      }
      for (const d of m.dislikes ?? []) words.add(d);
    }
    const foodIds = new Set();
    for (const w of words) for (const id of MenuEngine.#foodIdsByName(w)) foodIds.add(id);
    // アレルゲン8品目だけで、名前に当たる食品がないもの（「乳」など）は searchIndex の allergens で除けているので、foodIds がなくてよい
    return { allergens, foodIds };
  }

  /**
   * 食品名から foods.json の id を探す（「ピーマン 果実 生」→ ピーマンの付く食品すべて）
   * @param {string} name
   * @returns {Array<string>}
   */
  static #foodIdsByName(name) {
    const word = String(name ?? '').trim().split(/\s+/)[0];
    if (word.length < 2) return [];
    return foods.filter((f) => f.name === name || f.name.split(/\s+/)[0] === word || f.name.startsWith(word)).map((f) => f.id);
  }

  /**
   * レシピの材料の foodId（recipes/{id} を読む）
   * @param {Array<string>} recipeIds
   * @returns {Promise<Map<string, Array<string>>>}
   */
  async #ingredientsOf(recipeIds) {
    const result = new Map();
    for (let i = 0; i < recipeIds.length; i += 100) {
      const refs = recipeIds.slice(i, i + 100).map((id) => this.#db.doc(`recipes/${id}`));
      if (!refs.length) continue;
      const snaps = await this.#db.getAll(...refs);
      for (const s of snaps) {
        if (!s.exists) continue;
        const list = s.data()?.ingredients;
        if (Array.isArray(list)) result.set(s.id, list.map((x) => x?.foodId).filter(Boolean));
      }
    }
    return result;
  }

  /**
   * 不足量を求めて #lacking に入れる（直近7日の scores から。記録がなければ夕食1食分の目安）
   * @returns {Promise<void>}
   */
  async #loadLacking() {
    const people = this.#eaters
      .map((m) => ({ id: m.id ?? m.memberId, target: this.#targetOf(m) }))
      .filter((p) => p.id && p.target);
    if (!people.length) return;

    // scores/{date}_{memberId} を7日分まとめて読む
    const days = Array.from({ length: 7 }, (_, i) => addDays(this.#dateKey, -(i + 1)));
    const refs = this.#hid
      ? people.flatMap((p) => days.map((d) => this.#db.doc(`households/${this.#hid}/scores/${d}_${p.id}`)))
      : [];
    const snaps = refs.length ? await this.#db.getAll(...refs) : [];
    const ratiosOf = new Map(people.map((p) => [p.id, []]));
    snaps.forEach((s, i) => {
      if (s.exists && s.data()?.ratios) ratiosOf.get(people[Math.floor(i / days.length)].id).push(s.data().ratios);
    });

    const lacking = {};
    const ratio = {};
    const hasRecord = [...ratiosOf.values()].some((list) => list.length);
    for (const key of nutrition.NUTRIENTS) {
      if (key === 'salt') continue; // 食塩は上限だけ見る（足りないことはない）
      let amount = 0;
      let short = 0;
      for (const p of people) {
        const target = Number(p.target[key]) || 0;
        if (!target) continue;
        if (hasRecord) {
          const values = ratiosOf.get(p.id).map((r) => r[key]).filter((v) => typeof v === 'number');
          if (!values.length) continue;
          const avg = values.reduce((a, b) => a + b, 0) / values.length;
          if (avg >= 80) continue; // 80% 以上はちょうどよい（K02 judge の low だけを不足とする）
          amount += target * (100 - avg) / 100;
          short += 100 - avg;
        } else if (DEFAULT_LACKING_KEYS.includes(key)) {
          amount += target * DINNER_SHARE;
          short += DINNER_SHARE * 100;
        }
      }
      if (amount > 0) {
        lacking[key] = Math.round((amount / people.length) * 10) / 10;
        ratio[key] = Math.round(short / people.length);
      }
    }
    this.#lacking = lacking;
    this.#lackingRatio = ratio;
  }

  /**
   * 家族の1日の目標（members に targets があればそれ、なければ K03 calcTargets）
   * @param {Object} member
   * @returns {Object|null}
   */
  #targetOf(member) {
    if (member.targets) return member.targets;
    try {
      return calcTargets(member, this.#dateKey);
    } catch {
      return null;
    }
  }

  /**
   * 補完度（%）。K02 nutrition.coverage を使う。まだ未実装のときだけ、同じ考え方の仮の計算を使う
   * @param {Object} per1
   * @returns {number}
   */
  #coverage(per1) {
    if (!Object.keys(this.#lacking).length || !per1) return 0;
    try {
      return Math.round(Number(nutrition.coverage(per1, this.#lacking)) || 0);
    } catch (e) {
      if (!String(e?.message).startsWith('未実装')) throw e;
      if (!MenuEngine.#warnedCoverage) {
        MenuEngine.#warnedCoverage = true;
        log('WARN', { fn: 'MenuEngine', msg: 'nutrition.coverage が未実装のため、仮の計算を使う' });
      }
      return MenuEngine.#coverageFallback(per1, this.#lacking);
    }
  }

  /**
   * 仮の補完度（K02 coverage ができたら使われなくなる）：不足している項目ごとに min(1, per1 ÷ 不足量) を出し、その平均を % にする
   * @param {Object} per1
   * @param {Object} lacking
   * @returns {number}
   */
  static #coverageFallback(per1, lacking) {
    const keys = Object.keys(lacking).filter((k) => lacking[k] > 0);
    if (!keys.length) return 0;
    const sum = keys.reduce((a, k) => a + Math.min(1, (Number(per1[k]) || 0) / lacking[k]), 0);
    return Math.round((sum / keys.length) * 100);
  }

  /**
   * 区分ごとの目安の数だけ取って、合わせて limit 件にする
   * 各区分の6割は補完度の高い順、残りは「早く作れる順」「材料費の安い順」で足す（時短・節約の案も作れるように）
   * @param {Array<Object>} list
   * @param {number} limit
   * @returns {Array<Object>}
   */
  static #pickByQuota(list, limit) {
    const byCoverage = (a, b) => b.coverage - a.coverage || a.time - b.time || a.cost - b.cost;
    const groups = Object.fromEntries(CATEGORIES.map((c) => [c, list.filter((r) => r.category === c).sort(byCoverage)]));
    const picked = new Set();
    const take = (r) => { if (r && !picked.has(r)) picked.add(r); };

    for (const c of CATEGORIES) {
      const quota = QUOTA[c];
      const g = groups[c];
      g.slice(0, Math.ceil(quota * 0.6)).forEach(take);
      const byTime = [...g].sort((a, b) => a.time - b.time || b.coverage - a.coverage);
      const byCost = [...g].sort((a, b) => a.cost - b.cost || b.coverage - a.coverage);
      for (let i = 0; i < g.length && [...picked].filter((r) => r.category === c).length < quota; i++) {
        take(byTime[i]);
        if ([...picked].filter((r) => r.category === c).length < quota) take(byCost[i]);
      }
    }
    // 足りない区分があったときは、残りを補完度の高い順で埋める
    for (const r of [...list].sort(byCoverage)) {
      if (picked.size >= limit) break;
      take(r);
    }
    return [...picked].slice(0, limit).sort((a, b) =>
      CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || byCoverage(a, b));
  }

  // ===================================================================
  // (2) AIに送る文を作る
  // ===================================================================

  /**
   * AIに送る文を作る（名前・アレルギー・体重などの個人の情報は送らない）
   * @param {Array<Object>} candidates
   * @param {"dinner" | "lunch" | "breakfast"} type
   * @returns {string}
   * 処理内容詳細：内部設計書 Ver.1.12「L05 menuEngine.js」
   */
  buildPrompt(candidates, type) {
    // 1. 家族の人数・不足している栄養素・候補（ID・料理名・区分・時間・材料費・補完度）を入れる
    const lacking = Object.entries(this.#lackingRatio)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${NUTRIENT_LABEL[k]}（目標より約${v}%少ない）`);
    const rows = candidates.map((r) => JSON.stringify({
      id: r.id, name: r.title, category: CATEGORY_LABEL[r.category], time: r.time, cost: r.cost, coverage: r.coverage,
    }));
    const meal = { dinner: '夕食', lunch: '昼食', breakfast: '朝食' }[type] ?? '夕食';

    // 2. 「時短・節約・栄養しっかりの3案。各案は主食・主菜・副菜（汁物は任意）。候補のIDだけを使う」と指示する
    const task = type === 'dinner'
      ? [
        '今日の夕食の献立を3案作ってください。',
        '・plans の1つ目は「時短」（調理時間 time の合計が短い）、2つ目は「節約」（1人前の材料費 cost の合計が安い）、3つ目は「栄養しっかり」（補完度 coverage が高い料理で不足を補う）。',
        '・各案は 主食1品・主菜1品・副菜1品。汁物は任意で0〜1品。同じ案の中で同じ料理を2回使わない。',
        '・nextBreakfast に、翌日の朝食（主食1品と、副菜か汁物を1品）を入れる。',
        '・comment に、献立のひとこと（60文字以内・家族の名前は書かない）を入れる。',
      ]
      : [
        `今日の${meal}の献立を1案作ってください。`,
        '・plans は1案だけ。主食1品と、主菜・副菜・汁物から1〜2品（同じ区分は1品まで）。手早く作れる料理を優先する。',
        '・comment に、ひとこと（60文字以内・家族の名前は書かない）を入れる。',
      ];
    return [
      'あなたは家庭料理の献立を考える管理栄養士です。',
      ...task,
      '・料理は、下の「候補」の id だけを使う（候補にない料理は出さない）。recipeId に候補の id、category に staple（主食）・main（主菜）・side（副菜）・soup（汁物）のどれかを入れる。',
      '・答えは指定された JSON の形だけで返す。',
      '',
      `食べる人数：${this.#eaters.length}人`,
      `この1週間で不足している栄養素：${lacking.length ? lacking.join('、') : '特になし（バランスよく）'}`,
      '',
      '候補（time：調理時間（分）、cost：1人前の材料費（円）、coverage：不足を補う度合い（%））：',
      ...rows,
    ].join('\n');
  }

  /**
   * AI に渡す答えの形（Gemini の responseSchema）
   * @param {"dinner" | "lunch" | "breakfast"} [type]
   * @returns {Object}
   */
  static schema(type = 'dinner') {
    const dishes = {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          recipeId: { type: 'STRING' },
          category: { type: 'STRING', enum: CATEGORIES },
        },
        required: ['recipeId', 'category'],
      },
    };
    const properties = {
      plans: {
        type: 'ARRAY',
        items: { type: 'OBJECT', properties: { dishes }, required: ['dishes'] },
      },
      comment: { type: 'STRING' },
    };
    const required = ['plans', 'comment'];
    if (type === 'dinner') {
      properties.nextBreakfast = { type: 'OBJECT', properties: { dishes }, required: ['dishes'] };
    }
    return { type: 'OBJECT', properties, required };
  }

  // ===================================================================
  // (3) AIの答えを確かめる
  // ===================================================================

  /**
   * AIの答えを確かめる
   * @param {Object} output
   * @param {Array<Object>} candidates
   * @param {"dinner" | "lunch" | "breakfast"} [type] 省略すると dinner
   * @returns {boolean}
   * 処理内容詳細：内部設計書 Ver.1.12「L05 menuEngine.js」
   */
  validate(output, candidates, type = 'dinner') {
    const plans = output?.plans;
    const count = type === 'dinner' ? 3 : 1;
    // 1. 3案（昼食・朝食は1案）あるか
    if (!Array.isArray(plans) || plans.length !== count) return false;
    const map = new Map((candidates ?? []).map((r) => [r.id, r]));
    return plans.every((plan) => MenuEngine.#validDishes(plan?.dishes, map, type));
  }

  /**
   * 1案の料理が条件を守っているか
   * @param {Array<Object>} dishes
   * @param {Map<string, Object>} map 候補
   * @param {string} type
   * @returns {boolean}
   */
  static #validDishes(dishes, map, type) {
    if (!Array.isArray(dishes) || !dishes.length) return false;
    const seen = new Set();
    const cats = new Set();
    for (const d of dishes) {
      // 2. すべてのIDが候補の中にあるか（候補にない料理＝アレルゲンを含むかもしれない料理を出さない）
      const r = map.get(d?.recipeId);
      if (!r) return false;
      // 3. 同じ案の中で同じ料理がないか（区分も1品ずつ。入れ替えは区分で行うため）
      if (seen.has(r.id) || cats.has(r.category)) return false;
      seen.add(r.id);
      cats.add(r.category); // 区分は AI の答えではなく、候補（検索用データ）のほうを使う
    }
    // 1. 各案に主食・主菜・副菜があるか（昼食・朝食は主食と、ほかに1品以上）
    if (type === 'dinner') return ['staple', 'main', 'side'].every((c) => cats.has(c));
    return cats.has('staple') && cats.size >= 2;
  }

  /**
   * AIの答え（validate を通ったもの）を、menus/{date} に書く形にする
   * @param {Object} output
   * @param {Array<Object>} candidates
   * @param {"dinner" | "lunch" | "breakfast"} [type]
   * @returns {Object} { plans, comment, simple: false, portions, nextBreakfast? }
   */
  toMenu(output, candidates, type = 'dinner') {
    const map = new Map(candidates.map((r) => [r.id, r]));
    const toRecipes = (dishes) => dishes.map((d) => map.get(d.recipeId));
    const plans = output.plans.map((p, i) => this.#plan(toRecipes(p.dishes), type === 'dinner' ? PLAN_TYPES[i] : null));
    const menu = {
      plans,
      comment: String(output.comment ?? '').slice(0, 100),
      simple: false,
      portions: this.portions(plans[0]),
    };
    if (type === 'dinner') {
      // 翌日の朝食は、おかしければ入れない（夕食の3案は使える）
      const nb = output.nextBreakfast?.dishes;
      if (MenuEngine.#validDishes(nb, map, 'breakfast')) menu.nextBreakfast = this.#plan(toRecipes(nb), null);
    }
    return menu;
  }

  // ===================================================================
  // (4) 簡易献立（AIを使わない）
  // ===================================================================

  /**
   * 簡易献立（AIを使わない）
   * @param {Array<Object>} candidates
   * @param {"dinner" | "lunch" | "breakfast"} [type] 省略すると dinner
   * @returns {Object} { plans, comment, simple: true, portions, nextBreakfast? }（候補に主食も主菜もなければ plans は空）
   * 処理内容詳細：内部設計書 Ver.1.12「L05 menuEngine.js」
   */
  simpleMenu(candidates, type = 'dinner') {
    const list = candidates ?? [];
    // 1. 時短は調理時間、節約は材料費、栄養しっかりは補完度で並べ、区分ごとに1品ずつ選んで3案にする
    const orders = {
      quick: (a, b) => a.time - b.time || b.coverage - a.coverage,
      save: (a, b) => a.cost - b.cost || b.coverage - a.coverage,
      nutrition: (a, b) => b.coverage - a.coverage || a.time - b.time,
    };
    const used = new Map(CATEGORIES.map((c) => [c, new Set()]));
    const build = (order, cats) => {
      const recipes = [];
      for (const c of cats) {
        const g = list.filter((r) => r.category === c).sort(order);
        if (!g.length) continue;
        // ほかの案と同じ料理にならないよう、まだ使っていないものを先に選ぶ
        const r = g.find((x) => !used.get(c).has(x.id)) ?? g[0];
        used.get(c).add(r.id);
        recipes.push(r);
      }
      return recipes;
    };

    let plans;
    if (type === 'dinner') {
      // 汁物は任意なので、栄養しっかりの案だけに付ける（時短・節約は時間と材料費が増えるため付けない）
      plans = PLAN_TYPES.map((t) => this.#plan(build(orders[t], t === 'nutrition' ? CATEGORIES : ['staple', 'main', 'side']), t));
    } else {
      plans = [this.#plan(build(orders.quick, ['staple', 'main', 'soup']), null)];
    }
    // 主食も主菜もない案しか作れないときは、案を出さない（F04 がエラーにする）
    if (plans.some((p) => !p.dishes.some((d) => d.category === 'staple' || d.category === 'main'))) plans = [];

    // 2. コメントは定型文。simple: true を付ける
    const menu = { plans, comment: SIMPLE_COMMENT, simple: true, portions: this.portions(plans[0] ?? null) };
    if (type === 'dinner' && plans.length) {
      const nb = build(orders.quick, ['staple', 'soup']);
      if (nb.length >= 2) menu.nextBreakfast = this.#plan(nb, null);
    }
    return menu;
  }

  // ===================================================================
  // (6) 1品の入れ替え・追加（F05 menuAction で使う）
  // ===================================================================

  /**
   * レシピを候補の形で読む（世帯内の検索用データ → 全体の検索用データの順）
   * 下書き・非表示・削除済み・区分や栄養素がないものは入れない
   * @param {Array<string>} recipeIds
   * @returns {Promise<Map<string, Object>>} recipeId → 候補の形
   */
  async loadRecipes(recipeIds) {
    const ids = [...new Set((recipeIds ?? []).filter((id) => typeof id === 'string' && id))];
    const result = new Map();
    if (!ids.length) return result;
    const refs = ids.map((id) => this.#db.doc(`searchIndex/${id}`));
    if (this.#hid) refs.push(...ids.map((id) => this.#db.doc(`households/${this.#hid}/searchIndex/${id}`)));
    const snaps = await this.#db.getAll(...refs);
    // 全体 → 世帯内の順に入れる（同じ ID があれば世帯内のほうを使う。pickCandidates と同じ）
    for (const s of snaps) {
      if (!s.exists) continue;
      const r = MenuEngine.#normalize(s.id, s.data());
      if (r) result.set(r.id, r);
    }
    return result;
  }

  /**
   * 食べる家族のアレルゲンを含むか（8品目は検索用データの allergens、その他は材料の名前で確かめる）
   * 苦手な食材は、入れ替え・追加では止めない（家族が自分で選んだ料理のため）
   * @param {Object} recipe 候補の形（loadRecipes の結果）
   * @returns {Promise<{ memberId: string, name: string, allergen: string } | null>} 含むときは最初の1件
   */
  async allergenOf(recipe) {
    if (!recipe) return null;
    const words = new Map(); // 食品名 → 家族
    for (const m of this.#eaters) {
      for (const a of m.allergens ?? []) {
        if ((recipe.allergens ?? []).includes(a)) {
          return { memberId: m.id ?? null, name: m.displayName ?? m.name ?? '', allergen: a };
        }
        if (!words.has(a)) words.set(a, m);
      }
    }
    // 名前に当たる食品がないもの（8品目の「乳」など）は、上の allergens で確かめ済み
    const checks = [...words].map(([word, m]) => ({ word, m, ids: new Set(MenuEngine.#foodIdsByName(word)) }))
      .filter((c) => c.ids.size);
    if (!checks.length) return null;
    const ingredients = (await this.#ingredientsOf([recipe.id])).get(recipe.id);
    for (const { word, m, ids } of checks) {
      // 材料が読めないときは確かめられないので、含むものとして扱う（pickCandidates と同じ考え方）
      if (!ingredients || ingredients.some((id) => ids.has(id))) {
        return { memberId: m.id ?? null, name: m.displayName ?? m.name ?? '', allergen: word };
      }
    }
    return null;
  }

  /**
   * 料理を入れ替えたあとの案を作り直す（調理時間・材料費・補完度・補える栄養素）
   * @param {Array<Object>} recipes 候補の形（loadRecipes の結果）
   * @param {string|null} type quick・save・nutrition（昼食・朝食は null）
   * @returns {Promise<Object>} #plan と同じ形
   */
  async replan(recipes, type) {
    await this.#loadLacking();
    return this.#plan(recipes, type ?? null);
  }

  /**
   * 1案を P07 が読む形にする
   * @param {Array<Object>} recipes 候補（区分の順に並べ直す）
   * @param {string|null} type quick・save・nutrition（昼食・朝食は null）
   * @returns {Object}
   */
  #plan(recipes, type) {
    const list = [...recipes].sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category));
    const sum = {};
    for (const key of nutrition.NUTRIENTS) {
      sum[key] = Math.round(list.reduce((a, r) => a + (Number(r.nutrients?.[key]) || 0), 0) * 10) / 10;
    }
    // 補える栄養素：不足量の半分以上を補える項目（足りない割合の大きい順に3つまで）
    const fills = Object.keys(this.#lacking)
      .filter((k) => sum[k] / this.#lacking[k] >= 0.5)
      .sort((a, b) => (this.#lackingRatio[b] ?? 0) - (this.#lackingRatio[a] ?? 0))
      .slice(0, 3)
      .map((k) => NUTRIENT_LABEL[k]);
    const plan = {
      dishes: list.map((r) => ({ recipeId: r.id, category: r.category, name: r.title, photoUrl: r.photoUrl ?? null })),
      cookTime: list.reduce((a, r) => a + r.time, 0),
      cost: Math.round(list.reduce((a, r) => a + r.cost, 0)),
      coverage: this.#coverage(sum),
      fills,
    };
    if (type) plan.type = type;
    return plan;
  }

  // ===================================================================
  // (5) 取り分けの目安
  // ===================================================================

  /**
   * 取り分けの目安
   * @param {Object} plan （どの案でも倍率は同じ。案がないときは null でよい）
   * @returns {Object} { members: [{ memberId, ratio }], total }（ratio：大人1人前に対する倍率。total：合わせて何人前か）
   * 処理内容詳細：内部設計書 Ver.1.12「L05 menuEngine.js」
   */
  // eslint-disable-next-line no-unused-vars
  portions(plan) {
    // 1. 食べる家族の目標エネルギーの比で、大人1人前に対する倍率（0.5〜1.3）を出す
    const members = this.#eaters.map((m) => {
      const energy = Number(this.#targetOf(m)?.energy) || 0;
      const raw = energy ? energy / ADULT_ENERGY : PORTION_MIN; // 3歳未満など目標がない人は最小
      const ratio = Math.round(Math.min(PORTION_MAX, Math.max(PORTION_MIN, raw)) * 10) / 10;
      return { memberId: m.id ?? m.memberId, ratio };
    });
    const total = Math.round(members.reduce((a, m) => a + m.ratio, 0) * 10) / 10;
    return { members, total };
  }
}
