/**
 * C11 publicData.js — 公開データ（JSON）の読み込み（内部設計書 Ver.1.12「C11」）
 *
 * 処理概要：functions/shared/data/ に置く公開データ（食品成分表・g換算表・アレルゲン・単価・食事摂取基準・
 * 給食と外食の平均・祝日）を、使うときに読み込み、メモリに保存して使い回す。材料名の候補の検索もここで行う。
 * サーバー（Cloud Functions）も同じファイルを読むので、functions フォルダの中に置く（データ構成 2.3）。
 *
 * 使い方：
 *   const foods = await PublicData.get('foods');            // functions/shared/data/foods.json
 *   const hits = await PublicData.searchFoods('にんじ');   // [{ id, name, kana, … }]
 *
 * ★ リーダーが作った共通部品。メンバーは中身を変えない
 */
import { ApiError } from './apiClient.js';

/**
 * functions/shared/data/ の JSON を読み込む関数の一覧（Vite がビルドのときに作る）。
 * ファイルを足すと自動で増え、使うときだけ読み込まれる（ビルドすると別のファイルになり、ブラウザがキャッシュする）
 */
const LOADERS = import.meta.glob('@shared/data/*.json', { import: 'default' });

export default class PublicData {
  static #cache = new Map();

  /**
   * JSON を読む
   * @param {string} name ファイルの名前（.json を除く。例：'foods'）
   * @returns {Promise<any>}
   * @throws {ApiError} E99（ファイルがない・読めなかった）
   */
  static async get(name) {
    // 1. #cache にあれば返す（読み込み中なら、終わるのを待つ）
    if (!PublicData.#cache.has(name)) {
      // 2. なければ LOADERS から「/名前.json」で終わるものを探して読み込み、#cache に入れる
      const load = Object.entries(LOADERS).find(([path]) => path.endsWith(`/${name}.json`))?.[1];
      // 3. ファイルがない（名前のまちがい・まだ作っていない）ときは E99
      if (!load) throw new ApiError('E99');
      const loading = load().catch(() => {
        PublicData.#cache.delete(name); // 読めなかったときは、次にもう一度読めるように消す
        throw new ApiError('E99');
      });
      PublicData.#cache.set(name, loading);
    }
    return PublicData.#cache.get(name);
  }

  /**
   * 材料名の候補を探す（レシピ投稿・苦手な食材）
   * @param {string} keyword
   * @param {number} [limit] 何件まで
   * @returns {Promise<Array<Object>>}
   */
  static async searchFoods(keyword, limit = 10) {
    // 1. 2文字未満なら空を返す
    const word = PublicData.#kana(String(keyword ?? '').trim());
    if (word.length < 2) return [];
    // 2. ひらがな・カタカナをそろえて、名前とよみ（kana）の部分一致で探す
    const foods = await PublicData.get('foods');
    const list = Array.isArray(foods) ? foods : Object.values(foods);
    const hits = list.filter((f) => PublicData.#kana(f.name).includes(word) || PublicData.#kana(f.kana ?? '').includes(word));
    // 3. 先頭一致を上にして limit 件返す
    const starts = (f) => (PublicData.#kana(f.name).startsWith(word) || PublicData.#kana(f.kana ?? '').startsWith(word) ? 0 : 1);
    return hits.sort((a, b) => starts(a) - starts(b)).slice(0, limit);
  }

  /** カタカナをひらがなにそろえる */
  static #kana(s) {
    return String(s ?? '').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  }
}
