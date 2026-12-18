/**
 * C11 useAddToMenu.js — 「今日の献立に追加」（F05 menuAction の addToMenu）
 * 内部設計書 Ver.1.12「F05 menuAction.js」の addToMenu・外部設計書 Ver.1.1「06_レシピ一覧」No.12・「07_レシピ詳細」No.13
 *
 * 処理概要：レシピ一覧（P09）とレシピ詳細（P10）の「献立に追加」で使う。今日の夕食の献立で、同じ区分の料理を入れ替える
 * （その区分の料理がなければ足す）。入れ替えるときは確認（07.W02）を出し、追加できたら 06.I03 を出してホームへ移る。
 *
 * 画面（.vue）での使い方：
 *   import { useAddToMenu } from '@/composables/useAddToMenu.js';
 *   const { busy, submit, confirm, toast, go } = usePage();
 *   const { addToMenu } = useAddToMenu({ submit, confirm, toast, go });
 *   // <button v-if="store.isHost" :disabled="busy" @click="addToMenu(recipe)">献立に追加</button>
 *   // recipe は { id, category, title }（searchIndex の1件、または recipes/{id} に id を足したもの）
 *
 * 使うもの：C08 usePage.js（submit・confirm・toast・go）、appStore（store.household・store.isHost）、K01 dateJst.js
 * ★ リーダーが作った共通部品。メンバーは中身を変えない
 *
 * ★ 設計書に書いていなかったので決めたこと
 *   ・どの案に入れるかは F05 と同じ（選んだ案。まだ選んでいなければ1つ目の案）。確認の「料理名」もその案から取る。
 *   ・その区分の料理がない・同じレシピがもう入っているときは、確認を出さずに送る（サーバーが足す・そのまま返す）。
 *   ・今日の献立がまだないときも送る。サーバーが 06.E02 を返し、submit がメッセージを出す。
 */
import { db } from '@/services/firebaseClient.js';
import { doc, getDoc } from 'firebase/firestore';
import { store } from '@/services/appStore.js';
import { todayKey } from '@shared/dateJst.js';

/** 区分の日本語（07.W02 の {区分}） */
const CATEGORY_LABEL = { staple: '主食', main: '主菜', side: '副菜', soup: '汁物' };

/**
 * @param {{ submit: Function, confirm: Function, toast: Function, go: Function }} page usePage() の戻り値から渡す
 * @returns {{ addToMenu: (recipe: { id: string, category: string, title?: string }) => Promise<boolean> }}
 */
export function useAddToMenu({ submit, confirm, toast, go }) {
  /**
   * 今日の夕食の献立に追加する
   * @param {{ id: string, category: string, title?: string }} recipe
   * @returns {Promise<boolean>} 追加できたら true（やめた・失敗したら false）
   */
  async function addToMenu(recipe) {
    // 0. ホストだけ（ボタンも v-if="store.isHost" で隠す）。レシピがまだ読めていなければ何もしない
    if (!store.isHost || !recipe?.id || !recipe?.category) return false;
    const today = todayKey();

    // 1. 今日の献立を読み、同じ区分のほかの料理と入れ替えるときは確認（07.W02）を出す
    const current = await dishToReplace(today, recipe);
    if (current) {
      const ok = await confirm('07.W02', {
        区分: CATEGORY_LABEL[recipe.category] ?? '料理',
        料理名: current.name ?? '',
      });
      if (!ok) return false;
    }

    // 2. submit("menuAction", { action: "addToMenu", date: 今日, mealType: "dinner", category, newRecipeId })
    const result = await submit('menuAction', {
      action: 'addToMenu',
      date: today,
      mealType: 'dinner',
      category: recipe.category,
      newRecipeId: recipe.id,
    });
    if (!result) return false; // 失敗したとき（メッセージは submit が出している）

    // 3. 06.I03 を出して #/home へ
    toast('06.I03');
    go('/home');
    return true;
  }

  return { addToMenu };
}

/**
 * 入れ替えられる料理（今日の夕食の、選んだ案の同じ区分の料理）。ない・同じレシピのときは null
 * @param {string} date
 * @param {{ id: string, category: string }} recipe
 * @returns {Promise<Object|null>} { recipeId, category, name }
 */
async function dishToReplace(date, recipe) {
  const hid = store.household?.id;
  if (!hid) return null;
  try {
    const snap = await getDoc(doc(db, 'households', hid, 'menus', date));
    const menu = snap.exists() ? snap.data() : null;
    const plans = Array.isArray(menu?.plans) ? menu.plans : [];
    const plan = plans[Number.isInteger(menu?.selectedPlan) ? menu.selectedPlan : 0];
    const dish = (plan?.dishes ?? []).find((d) => d.category === recipe.category) ?? null;
    return dish && dish.recipeId !== recipe.id ? dish : null;
  } catch {
    // 読めなくても、確認なしで送る（サーバーが確かめる）
    return null;
  }
}
