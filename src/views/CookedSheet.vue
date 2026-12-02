<!--
  P11 CookedSheet.vue — 「作った」の記録
  外部設計書 Ver.1.1「08_「作った」の記録画面設計書」（画面ID：COOKED）（URL なし：ほかの画面の中から開く）
  内部設計書 Ver.1.12「P11」

  処理概要：作った料理について、食事の区分と、食べた人と量を選んで記録する（スマホはシート）。ファミリーは自分の分だけ。（外部設計書：08 「作った」の記録画面）
  呼ぶ API：F06 recordMeal.js

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く

  開き方（親の画面で）：<CookedSheet v-if="showCookedSheet" :recipe="渡す値" @close="showCookedSheet = false" />
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, reactive, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import * as dateJst from '@shared/dateJst.js';              // 計算（画面とサーバーで同じもの）
import * as nutrition from '@shared/nutrition.js';          // 計算（画面とサーバーで同じもの）
import FormField from '@/components/FormField.vue';         // 入力欄の枠（見出し・エラー）

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, errors, go } = usePage();

// ---- 親の画面から受け取る値（props）と、閉じたことを親に知らせる（emit）
const props = defineProps({
  /** Object */
  recipe: { type: Object, default: null },
});
const emit = defineEmits(['close']);

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 入力欄の値。テンプレートの v-model で入力欄とつながる */
const form = reactive({
  mealTypeSeg: '', // 朝食・昼食・夕食・間食
  ateToggle: false, // 食べた
  portionSelect: '', // 子ども量・少なめ・普通・多め（プルダウン）
});

/** 子ども量・少なめ・普通・多め @type {Object} */
const RATIO = { child: 0.5, less: 0.7, normal: 1.0, more: 1.3 };

/** { memberId, ate, ratio } @type {Array<Object>} */
const rows = ref([]);

/** 食べた人 に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：meal.memberId */
const memberRowList = ref(['食べた人（見本）']);

/** <dialog> の要素（ref="dialogEl" でつながる） */
const dialogEl = ref(null);

// ---- 画面を開いたときの処理
onMounted(async () => {
  dialogEl.value.showModal(); // ダイアログを出す
  // 1. 食事の区分の初期値は dateJst.mealTypeByTime()（〜10時朝食・〜15時昼食・それ以降夕食）。
  // 2. 量の初期値は年齢（3〜5歳 子ども量、6〜11歳 少なめ、12歳以上 普通）。
  // 3. ファミリーは自分の行だけ出す。
  // TODO ここで画面に出すデータを読む（読んだら ref の .value に入れると、表示が変わる）
});

// ---- ボタンを押したときの動き（関数）
/**
 * 記録する
 */
async function onRecord() {
  // 1. 区分なし → 08.E01、食べた人0人 → 08.E02。
  // 2. 同じ人・同じ食事の記録があれば confirm(08.W01)。
  // 3. submit("recordMeal", { action: "cooked", recipeId, mealType, date, eaters: 
  //    [{ memberId, ratio }] })。
  // 4. 08.I01 を出して #/nutrition へ。
  // TODO ここに書く。画面を移るときは go('/nutrition'); のように書く
}

/** 閉じる（親の画面に知らせる） */
function close() {
  dialogEl.value.close();
  emit('close');
}
</script>

<template>
  <!-- @cancel.prevent：Esc キーで閉じたときも close() を通す -->
  <dialog ref="dialogEl" class="dialog sheet stack" @cancel.prevent="close">
    <!-- 上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <!-- No.1 backButton：‹（戻る）  レシピ詳細へ -->
    <button type="button" class="btn btn-outline" @click="go('/recipe')">‹（戻る）</button>

    <!-- No.3 hintBanner：年齢に合わせた量を入れています -->
    <p class="muted">年齢に合わせた量を入れています</p>

    <!-- No.4 mealTypeSeg：朝食・昼食・夕食・間食  必須  必須／初期値：時刻から判定（〜10時：朝食、〜15時：昼食、それ以降：夕食） -->
    <div class="field">
      <span class="field-label">朝食・昼食・夕食・間食</span>
      <div class="segmented">
        <label><input v-model="form.mealTypeSeg" type="radio" value="朝食"><span>朝食</span></label>
        <label><input v-model="form.mealTypeSeg" type="radio" value="昼食"><span>昼食</span></label>
        <label><input v-model="form.mealTypeSeg" type="radio" value="夕食"><span>夕食</span></label>
        <label><input v-model="form.mealTypeSeg" type="radio" value="間食"><span>間食</span></label>
      </div>
    </div>

    <!-- No.5 memberRow：食べた人  アイコン・名前（学年・年齢）  表示するデータ：meal.memberId -->
    <!-- ↓ くり返し：memberRowList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
    <div class="list">
      <div v-for="(row, index) in memberRowList" :key="index" class="list-row">{{ row }}</div>
    </div>

    <!-- No.6 ateToggle：食べた  オフの人は記録しない  必須／初期値：夕食を家で食べる人はオン／1人以上オン -->
    <label class="checkbox">
      <input id="ateToggle" v-model="form.ateToggle" type="checkbox" class="toggle">
      食べた
    </label>

    <!-- No.7 portionSelect：子ども量・少なめ・普通・多め（プルダウン）  0.5倍・0.7倍・1.0倍・1.3倍 -->
    <FormField label="子ども量・少なめ・普通・多め（プルダウン）" for-id="portionSelect" :error="errors.portionSelect">
      <select id="portionSelect" v-model="form.portionSelect" class="input">
        <option value="">選んでください</option>
        <option value="0.5倍">0.5倍</option>
        <option value="0.7倍">0.7倍</option>
        <option value="1.0倍">1.0倍</option>
        <option value="1.3倍">1.3倍</option>
      </select>
    </FormField>

    <!-- No.8 noteBanner：✦ 記録すると、みんなの栄養の目安を更新できます -->
    <p class="muted">✦ 記録すると、みんなの栄養の目安を更新できます</p>

    <!-- No.9 recordButton：記録する -->
    <button type="button" class="btn btn-primary" @click="onRecord">記録する</button>

    <button type="button" class="btn btn-outline" @click="close">閉じる</button>
  </dialog>
</template>
