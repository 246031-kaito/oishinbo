<!--
  P10 RecipeDetailView.vue — レシピ詳細
  外部設計書 Ver.1.1「07_レシピ詳細画面設計書」（画面ID：RECIPE_DETAIL）・URL：#/recipe?id=
  内部設計書 Ver.1.12「P10」

  処理概要：レシピの写真・説明・材料・作り方・栄養素を表示する。人数の換算、調理モード、今日の献立への追加、「この料理を作った」、コメント・通報、作った人の編集・削除を行う。（外部設計書：07 レシピ詳細画面）
  呼ぶ API：F05 menuAction.js（共通部品 useAddToMenu）、F07 saveRecipe.js、F08 community.js

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, reactive, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import FormField from '@/components/FormField.vue';         // 入力欄の枠（見出し・エラー）
import CookedSheet from '@/views/CookedSheet.vue';          // CookedSheet
import { useAddToMenu } from '@/composables/useAddToMenu.js'; // 「今日の献立に追加」（F05 menuAction の addToMenu）
// Firestore を直接読むときは、次の2行の // を外して、使う関数を { } に書く（ガイドの「Firestore を読む」）
// import { db } from '@/services/firebaseClient.js';
// import { doc, collection, query, where, orderBy, getDoc, getDocs } from 'firebase/firestore';

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, errors, busy, submit, confirm, toast, go, params } = usePage();
const { addToMenu } = useAddToMenu({ submit, confirm, toast, go });

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 入力欄の値。テンプレートの v-model で入力欄とつながる */
const form = reactive({
  servingsSelect: '', // 人数（◯人分）
  commentField: '', // コメント
});

/** recipes/{id} @type {Object} */
const recipe = ref(null);

/** 人数の換算（初期値：家で食べる人数） @type {number} */
const servings = ref(null);

/** 調理モード中に画面を消さない @type {WakeLockSentinel | null} */
const wakeLock = ref(null);

/** 調理時間・1人分のカロリー に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：recipe */
const statCardsList = ref(['調理時間・1人分のカロリー（見本）']);

/** みんなの投稿 に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：posts[] */
const postList = ref(['みんなの投稿（見本）']);

/** CookedSheet を開いているか（true にすると開く） */
const showCookedSheet = ref(false);

// ---- 画面を開いたときの処理
onMounted(async () => {
  // 1. recipes/{id} を読む。世帯内のみのレシピを別の世帯が開いたら 07.E01。
  // 2. 家族のアレルゲンを含めば注意（07.W01）を出す。
  // 3. recipes/{id}/comments を hidden == false・新しい順に20件読む（インデックス一覧 IX07）。
  // TODO ここで画面に出すデータを読む（読んだら ref の .value に入れると、表示が変わる）
});

// ---- ボタンを押したときの動き（関数）
/**
 * 人数を変える
 * @param {number} n
 */
function onServings(n) {
  // 1. 材料の分量 × n ÷ recipe.servings を計算し、端数は「少々」などの単位に合わせて丸める。
  // TODO ここに書く
}

/**
 * 調理モード
 */
async function cookingMode() {
  // 1. 手順を1つずつ大きく表示する。
  // 2. navigator.wakeLock.request("screen")（使えないブラウザは何もしない）。
  // 3. 手順の「◯分」を押すとタイマーを動かす。
  // TODO ここに書く
}

/**
 * 今日の献立に追加（ホスト）
 */
async function onAddToMenu() {
  // 1. 今日の夕食の同じ区分の料理と入れ替える（あれば 07.W02「今日の夕食の{区分}「{料理名}」と入れ替えますか？」で確認）。
  // 2. submit("menuAction", { action: "addToMenu", date: 今日, mealType: "dinner", category, newRecipeId })。06.I03 を出して #/home へ。
  // ▼ 中身は共通部品 useAddToMenu（レシピ一覧と同じ動き）。recipe がまだ読めていなければ何もしない
  if (!recipe.value) return;
  await addToMenu({ id: params.id, category: recipe.value.category, title: recipe.value.title });
}

/**
 * この料理を作った
 */
function onCooked() {
  // 1. CookedSheet.open(recipe)。
  // CookedSheet を開くときは showCookedSheet.value = true; と書く（渡す値は <template> の <CookedSheet> に書く）
  // TODO ここに書く
}

/**
 * 自分のレシピを編集・削除する（作成者だけ）
 */
async function onEdit() {
  // 1. recipe.authorUid が自分のときだけ「編集する」「削除する」を出す。
  // 2. 編集 → #/recipe-post?id=レシピID（P18 で読み込んで直す）。
  // 3. 削除 → confirm（「このレシピを削除しますか？コメントも見られなくなります」）→ submit("saveRecipe", { action: 
  //    "delete", recipeId }) → #/recipes。

  // ▼ サーバーの API「saveRecipe」を呼ぶ（送る項目は内部設計書「API入出力項目」の saveRecipe）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('saveRecipe', {
    action: 'delete',
    // recipeId: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/**
 * 自分のレシピを編集・削除する（作成者だけ）
 */
async function onDelete() {
  // 1. recipe.authorUid が自分のときだけ「編集する」「削除する」を出す。
  // 2. 編集 → #/recipe-post?id=レシピID（P18 で読み込んで直す）。
  // 3. 削除 → confirm（「このレシピを削除しますか？コメントも見られなくなります」）→ submit("saveRecipe", { action: 
  //    "delete", recipeId }) → #/recipes。

  // ▼ サーバーの API「saveRecipe」を呼ぶ（送る項目は内部設計書「API入出力項目」の saveRecipe）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('saveRecipe', {
    action: 'delete',
    // recipeId: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/**
 * コメント・通報
 * @param {string} text
 */
async function onComment(text) {
  // 1. コメントは200文字まで（07.E02）。submit("community", { action: "comment", recipeId, 
  //    text }) ／ { action: "report", targetPath, reason }。
  // 2. 通報は confirm してから送る（07.I02）。同じ通報の2回目（alreadyReported）も 07.I02 を出す。

  // ▼ サーバーの API「community」を呼ぶ（送る項目は内部設計書「API入出力項目」の community）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('community', {
    action: 'comment',
    // recipeId: ,  ← 送る値を入れる
    // text: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/**
 * コメント・通報
 * @param {string} text
 */
async function onReport(text) {
  // 1. コメントは200文字まで（07.E02）。submit("community", { action: "comment", recipeId, 
  //    text }) ／ { action: "report", targetPath, reason }。
  // 2. 通報は confirm してから送る（07.I02）。同じ通報の2回目（alreadyReported）も 07.I02 を出す。

  // ▼ サーバーの API「community」を呼ぶ（送る項目は内部設計書「API入出力項目」の community）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('community', {
    action: 'comment',
    // recipeId: ,  ← 送る値を入れる
    // text: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}
</script>

<template>
  <div class="page">
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.1 backButton：‹（戻る）  開く前の画面へ -->
      <button type="button" class="btn btn-outline" @click="$router.back()">‹（戻る）</button>

      <!-- No.2 favoriteButton：お気に入り（ハート） -->
      <!-- TODO 「お気に入り（ハート）」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">お気に入り（ハート）</button>

      <!-- No.3 recipePhoto：料理の写真  表示するデータ：recipe.imageId -->
      <img class="photo" src="" alt="料理の写真">

      <!-- No.4 recipeTitle：鮭ときのこの包み蒸し  表示するデータ：recipe.title -->
      <h2 class="card__title">鮭ときのこの包み蒸し</h2>

      <!-- No.5 recipeDescription：ひとこと紹介  表示するデータ：recipe.description -->
      <p class="muted">ひとこと紹介</p>

      <!-- No.6 statCards：調理時間・1人分のカロリー  2つのカード  表示するデータ：recipe -->
      <!-- ↓ くり返し：statCardsList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div class="list">
        <div v-for="(row, index) in statCardsList" :key="index" class="list-row">{{ row }}</div>
      </div>

      <!-- No.7 allergyNote：田中家のアレルギー食材なし  含むときは注意の表示に変える  表示するデータ：recipe.allergens -->
      <p class="muted">田中家のアレルギー食材なし</p>

      <!-- No.8 cookingModeButton：調理モードで作る  手順を1つずつ大きく表示・タイマー・画面のスリープ防止 -->
      <button type="button" class="btn btn-outline" @click="cookingMode">調理モードで作る</button>

      <!-- No.9 servingsSelect：人数（◯人分）  材料を人数分に換算  必須／1〜2文字／初期値：家で食べる人数／1〜10人 -->
      <FormField label="人数（◯人分）" for-id="servingsSelect" :error="errors.servingsSelect">
        <select id="servingsSelect" v-model="form.servingsSelect" class="input" @change="onServings(Number($event.target.value))">
          <option value="">選んでください</option>
          <!-- 選択肢を書く：<option value="値">表示</option> -->
        </select>
      </FormField>

      <!-- No.10 ingredientList：材料  人数分に換算  表示するデータ：recipe.ingredients -->
      <p class="muted">材料</p>

      <!-- No.11 stepList：作り方  番号つき。時間のある手順にタイマー  表示するデータ：recipe.steps -->
      <p class="muted">作り方</p>

      <!-- No.12 nutrientTable：栄養素（1人分）  8項目。不足しやすいものは赤いバー  表示するデータ：recipe.nutrients -->
      <table class="table">
        <tr><th>栄養素（1人分）</th></tr>
      </table>

      <!-- No.13 addToMenuButton：今日の献立に追加  今日の夕食の同じ区分の料理と入れ替える（ホストのみ） -->
      <button v-if="store.isHost" type="button" class="btn btn-outline" :disabled="busy || !recipe" @click="onAddToMenu">今日の献立に追加</button>

      <!-- No.14 cookedButton：この料理を作った  「作った」の記録画面へ -->
      <button type="button" class="btn btn-outline" @click="onCooked">この料理を作った</button>

      <!-- No.15 postList：みんなの投稿  写真・名前・感想・コメント数  表示するデータ：posts[] -->
      <!-- ↓ くり返し：postList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div class="list">
        <div v-for="(row, index) in postList" :key="index" class="list-row">{{ row }}</div>
      </div>

      <!-- No.16 reportLink：通報  投稿・コメントごと -->
      <!-- TODO text に渡す値を入れる -->
      <button type="button" class="btn btn-link" :disabled="busy" @click="onReport(null)">通報</button>

      <!-- No.17 commentField：コメント  必須／1〜200文字 -->
      <FormField label="コメント" for-id="commentField" :error="errors.commentField">
        <textarea id="commentField" v-model="form.commentField" class="input" maxlength="200" />
      </FormField>

      <!-- No.18 commentButton：送信 -->
      <!-- TODO text に渡す値を入れる -->
      <button type="button" class="btn btn-outline" :disabled="busy" @click="onComment(null)">送信</button>
    </section>

    <!-- CookedSheet（showCookedSheet が true のときだけ出る）。recipe に渡す値を null のところに入れる -->
    <CookedSheet v-if="showCookedSheet" :recipe="null" @close="showCookedSheet = false" />
  </div>
</template>
