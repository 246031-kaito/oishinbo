<!--
  P18 RecipePostView.vue — レシピ投稿
  外部設計書 Ver.1.1「11_レシピ投稿画面設計書」（画面ID：RECIPE_POST）・URL：#/recipe-post
  内部設計書 Ver.1.12「P18」

  処理概要：わが家のレシピを登録する。材料名は成分表の候補から選ぶ。料理・材料・作り方の写真を縮小して送る。投稿するとサーバーで1人分の栄養素・アレルゲン・栄養タグを計算する（材料費は画面に出さず、献立の節約に使う）。下書きの続き・投稿済みレシピの編集（?id=）、下書き・レシピの削除もこの画面で行う。写真は一時フォルダに送り、保存に成功したときだけサーバーが正式な場所に移す。（外部設計書：11 レシピ投稿画面）
  呼ぶ API：F07 saveRecipe.js

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, reactive, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import Validator from '@/services/validator.js';            // 入力チェック
import PublicData from '@/services/publicData.js';          // 公開データ（食品など）
import { resizeImage, checkImage } from '@/services/imageResize.js';// 写真の縮小
import FormField from '@/components/FormField.vue';         // 入力欄の枠（見出し・エラー）
// Firestore を直接読むときは、次の2行の // を外して、使う関数を { } に書く（ガイドの「Firestore を読む」）
// import { db } from '@/services/firebaseClient.js';
// import { doc, collection, query, where, orderBy, getDoc, getDocs } from 'firebase/firestore';

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, errors, busy, clearMessage, setErrors, submit } = usePage();

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 入力欄の値。テンプレートの v-model で入力欄とつながる */
const form = reactive({
  titleField: '', // レシピ名
  timeSelect: '', // 調理時間
  servingsSelect: '', // 何人分
  descriptionField: '', // ひとこと紹介
  makeAheadCheck: false, // その他
  visibilitySeg: '全体に公開', // 公開範囲（全体に公開・世帯内のみ）
});

/** 入力中か（戻るときの確認） @type {boolean} */
const dirty = ref(false);

/** { foodId, name, amount, photo } @type {Array<Object>} */
const ingredients = ref([]);

/** { text, photo } @type {Array<Object>} */
const steps = ref([]);

/** 入力チェックのルール。外部設計書 13 のデータバリデーション
 *  ↓ 外部設計書のデータバリデーションから自動で作った下書き。外部設計書と見比べて直す（書き方は validator.js の先頭） */
const schema = {
  titleField: { required: { id: '11.E01', vars: { 項目名: 'レシピ名' } } },
  timeSelect: { required: { id: '11.E01', vars: { 項目名: '調理時間' } } },
  servingsSelect: { required: { id: '11.E01', vars: { 項目名: '何人分' } } },
  visibilitySeg: { required: { id: '11.E01', vars: { 項目名: '公開範囲' } } },
};

/** 編集するレシピ。新規は load で doc(collection(db, "recipes")).id を作って入れる（時間切れでも同じ ID で確かめられる） @type {string | null} */
const recipeId = ref(null);

/** 今回送った一時ファイル（失敗したら消す） @type {Array<string>} */
const tmpPaths = ref([]);

/** 材料 に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：recipe.ingredients[] */
const ingredientRowList = ref(['材料（見本）']);

/** 作り方 に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：recipe.steps[] */
const stepRowList = ref(['作り方（見本）']);

// ---- 画面を開いたときの処理
onMounted(async () => {
  // 1. params に id があれば recipes/{id} を読む。authorUid が自分でなければ #/recipes に戻す。
  // 2. 材料・作り方・写真（今のパス）をフォームに入れる。
  // 3. 画面の上に「下書き一覧」ボタンを出す。押すと recipes を authorUid == 自分 かつ draft == true、updatedAt 
  //    の新しい順で開く（インデックス一覧 IX05）。
  // 4. id がなければ（新規）、recipeId = doc(collection(db, "recipes")).id にする（まだ保存はしない）。
  // TODO ここで画面に出すデータを読む（読んだら ref の .value に入れると、表示が変わる）
});

// ---- ボタンを押したときの動き（関数）
/**
 * 写真を選ぶ
 * @param {File} file
 * @param {string} target
 */
async function onPhoto(file, target) {
  // 1. checkImage（11.E04）。
  // 2. resizeImage でプレビューを出す。送るのは投稿のとき。
  // TODO ここに書く
}

/**
 * 材料名の候補
 */
async function onIngredientInput() {
  // 1. 2文字から PublicData.searchFoods で候補を出す。
  // 2. 選んだら foodId を入れる（選ばないまま投稿すると 11.E02）。
  // TODO ここに書く
}

/**
 * 写真を一時フォルダに送る
 * @returns {Promise<Array<string>>}
 */
async function upload() {
  // 1. 新しく選んだ写真だけを recipeImages/{uid}/tmp/{uuid}.jpg に uploadBytes し、パスを tmpPaths 
  //    に入れる（今の写真はそのまま使う）。
  // 2. パスの一覧を返す。
  // TODO ここに書く
}

/**
 * 下書き保存・投稿
 * @param {boolean} draft
 */
async function onSubmit(draft) {
  // 1. Validator.validate（11.E01・E03）。下書きのときはレシピ名だけ必須。
  // 2. await upload()。
  // 3. submit("saveRecipe", { action: "save", recipeId: recipeId, draft, recipe 
  //    })。
  // 4. 成功したら tmpPaths を空にする（正式な場所への移動はサーバーが行う）。下書きは 11.I02、投稿は 11.I01 を出して #/recipes?tab=all へ。
  // 5. 答えが決まった失敗（400・403 など）なら、今回送った tmpPaths を deleteObject で消してからエラーを出す。E97 
  //    のときは消さずに残す（使われなかったものは F10 が24時間後に消す）。

  clearMessage();
  if (setErrors(Validator.validate(form, schema))) return; // 入力チェック。エラーがあれば入力欄の下に出して終わる
  // ▼ サーバーの API「saveRecipe」を呼ぶ（送る項目は内部設計書「API入出力項目」の saveRecipe）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('saveRecipe', {
    action: 'save',
    // recipeId: #recipeId: ,  ← 送る値を入れる
    // draft: ,  ← 送る値を入れる
    // recipe: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/**
 * 下書き・レシピを削除する
 */
async function onDeleteDraft() {
  // 1. confirm → submit("saveRecipe", { action: "delete", recipeId: recipeId 
  //    })。
  // 2. #/recipes へ。

  // ▼ サーバーの API「saveRecipe」を呼ぶ（送る項目は内部設計書「API入出力項目」の saveRecipe）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('saveRecipe', {
    action: 'delete',
    // recipeId: #recipeId: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/**
 * 戻る
 */
async function onBack() {
  // 1. dirty なら confirm(11.W01)。
  // 2. 戻るときは tmpPaths を消す。
  // TODO ここに書く
}
</script>

<template>
  <div class="page">
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <!-- @submit.prevent：送るボタン・Enter で onSubmit を呼ぶ（.prevent で画面の読み直しを止める） -->
    <form class="card stack" novalidate @submit.prevent="onSubmit">
      <!-- No.1 backButton：‹（戻る） -->
      <button type="button" class="btn btn-outline" @click="onBack">‹（戻る）</button>

      <!-- No.2 photoUpload：料理の写真を追加（写真を選ぶ）  長辺1080px・約200KB以下に縮小  10文字まで／初期値：なし／JPEG・PNG・HEIC -->
      <label class="btn btn-outline">料理の写真を追加（写真を選ぶ）<input type="file" accept="image/*" hidden @change="onPhoto($event.target.files[0])"></label>

      <!-- No.3 titleField：レシピ名  必須／1〜40文字 -->
      <FormField label="レシピ名" for-id="titleField" :error="errors.titleField">
        <input id="titleField" v-model="form.titleField" class="input" maxlength="40">
      </FormField>

      <!-- No.4 timeSelect：調理時間  プルダウン  必須／初期値：30分／5〜240分 -->
      <FormField label="調理時間" for-id="timeSelect" :error="errors.timeSelect">
        <select id="timeSelect" v-model="form.timeSelect" class="input">
          <option value="">選んでください</option>
          <!-- 選択肢を書く：<option value="値">表示</option> -->
        </select>
      </FormField>

      <!-- No.5 servingsSelect：何人分  材料の分量の人数。保存時に1人前に換算  必須／初期値：4人分／1〜10人分 -->
      <FormField label="何人分" for-id="servingsSelect" :error="errors.servingsSelect">
        <select id="servingsSelect" v-model="form.servingsSelect" class="input">
          <option value="">選んでください</option>
          <!-- 選択肢を書く：<option value="値">表示</option> -->
        </select>
      </FormField>

      <!-- No.6 descriptionField：ひとこと紹介  0〜200文字 -->
      <FormField label="ひとこと紹介" for-id="descriptionField" :error="errors.descriptionField">
        <textarea id="descriptionField" v-model="form.descriptionField" class="input" maxlength="200" />
      </FormField>

      <!-- No.7 genreChips：ジャンル  和食・洋食・中華・その他  必須 -->
      <!-- TODO 「ジャンル」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">ジャンル</button>

      <!-- No.8 categoryChips：料理の区分  主食・主菜・副菜・汁物  必須 -->
      <!-- TODO 「料理の区分」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">料理の区分</button>

      <!-- No.9 makeAheadCheck：その他  初期値：オフ -->
      <label class="checkbox">
        <input id="makeAheadCheck" v-model="form.makeAheadCheck" type="checkbox">
        その他
      </label>

      <!-- No.10 ingredientRow：材料  材料名は成分表から選ぶ。×で削除  必須／成分表の食品から選ぶ。1〜30行。分量は0より大きい数値 -->
      <!-- ↓ くり返し：ingredientRowList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <!-- TODO 「材料」を押したときの動き（@click）を書く -->
      <div
        v-for="(row, index) in ingredientRowList"
        :key="index"
        class="card card--clickable"
      >
        {{ row }}
      </div>

      <!-- No.11 addIngredientButton：材料を追加 -->
      <!-- TODO 「材料を追加」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">材料を追加</button>

      <!-- No.12 ingredientPhoto：材料の写真（任意）  材料の右に1枚。長辺1080pxに縮小 -->
      <label class="btn btn-outline">材料の写真（任意）<input type="file" accept="image/*" hidden @change="onPhoto($event.target.files[0])"></label>

      <!-- No.13 ingredientAutocomplete：材料名の候補（例：とうふ → 絹ごし豆腐・焼き豆腐・油揚げ）  入力の途中で成分表の候補を表示 -->
      <!-- TODO 「材料名の候補（例：とうふ → 絹ごし豆腐」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">材料名の候補（例：とうふ → 絹ごし豆腐・焼き豆腐・油揚げ）</button>

      <!-- No.14 stepRow：作り方  番号つき  必須／1〜200文字／1手順200文字まで、20手順まで -->
      <!-- ↓ くり返し：stepRowList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <!-- TODO 「作り方」を押したときの動き（@click）を書く -->
      <div
        v-for="(row, index) in stepRowList"
        :key="index"
        class="card card--clickable"
      >
        {{ row }}
      </div>

      <!-- No.15 stepPhoto：作り方の写真（任意）  手順ごとに1枚。×で削除 -->
      <label class="btn btn-outline">作り方の写真（任意）<input type="file" accept="image/*" hidden @change="onPhoto($event.target.files[0])"></label>

      <!-- No.16 addStepButton：手順を追加 -->
      <!-- TODO 「手順を追加」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">手順を追加</button>

      <!-- No.17 visibilitySeg：公開範囲（全体に公開・世帯内のみ）  子どもの顔が写った写真の注意を表示  必須／初期値：全体に公開 -->
      <div class="field">
        <span class="field-label">公開範囲</span>
        <div class="segmented">
          <label><input v-model="form.visibilitySeg" type="radio" value="全体に公開"><span>全体に公開</span></label>
          <label><input v-model="form.visibilitySeg" type="radio" value="世帯内のみ"><span>世帯内のみ</span></label>
        </div>
      </div>

      <!-- No.18 calcResult：自動で計算されます（1人分）  エネルギー・たんぱく質・アレルゲン・栄養タグ。材料費は画面に出さず、献立の「節約」の案と絞り込みに使う  表示するデータ：recipe -->
      <p class="muted">自動で計算されます（1人分）</p>

      <!-- No.19 draftButton：下書き保存  画面の右上。本人だけが見られる -->
      <button type="button" class="btn btn-primary" :disabled="busy" @click="onSubmit(true)">下書き保存</button>

      <!-- No.20 postButton：レシピを投稿する  画面の右上 -->
      <button type="submit" class="btn btn-primary" :disabled="busy">レシピを投稿する</button>
    </form>
  </div>
</template>
