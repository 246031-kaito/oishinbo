<!--
  P07 HomeView.vue — ホーム（今日の献立）
  外部設計書 Ver.1.1「04_ホーム画面設計書」（画面ID：HOME）・URL：#/home
  内部設計書 Ver.1.12「P07」

  処理概要：今日の夕食の3つの案（時短・節約・栄養しっかり）と、選んだ案の「今夜はこの献立はいかがですか？」を表示し、料理の入れ替え・作り直し・決定を行う。献立の状態（未作成・作成中・ほかの端末で作成中・簡易献立・上限）ごとに表示を変える。（外部設計書：04 ホーム画面・01b ホーム（状態ごとの表示））
  呼ぶ API：F04 createMenu.js、F05 menuAction.js

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import * as dateJst from '@shared/dateJst.js';              // 計算（画面とサーバーで同じもの）
// Firestore を直接読むときは、次の2行の // を外して、使う関数を { } に書く（ガイドの「Firestore を読む」）
// import { db } from '@/services/firebaseClient.js';
// import { doc, collection, query, where, orderBy, getDoc, getDocs } from 'firebase/firestore';

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, busy, submit, go } = usePage();

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** households/{id}/menus/{今日} @type {Object | null} */
const menu = ref(null);

/** おすすめに出している案 @type {number} */
const planIndex = ref(0);

/** 未入力の家族と食事 @type {Array<string>} */
const missing = ref([]);

/** 1日の作り直しの上限 @type {number} */
const REGEN_LIMIT = 3;

/** 自分が送った献立作成の受付番号（状態2と3の区別） @type {string | null} */
const requestId = ref(null);

/** 時短・節約・栄養しっかり に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：menu.plans[] */
const planCardList = ref(['時短・節約・栄養しっかり（見本）']);

/** おすすめ  今夜はこの献立はいかがですか？ に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：menu.plans[] */
const recommendedPanelList = ref(['おすすめ  今夜はこの献立はいかがですか？（見本）']);

/** 主食・主菜・副菜（写真・料理名） に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：menu.plans[].dishes */
const dishRowList = ref(['主食・主菜・副菜（写真・料理名）（見本）']);

// ---- 画面を開いたときの処理
onMounted(async () => {
  // 1. watchFirestore(menus/{dateJst.todayKey()}) で menu を最新にし、変わったら再表示する（ほかの端末で作った献立も自動で出る）。
  // 2. 今日の meals を読み、朝食・昼食が未入力の家族を missing にする。
  // TODO ここで画面に出すデータを読む（読んだら ref の .value に入れると、表示が変わる）
});

// ---- ボタンを押したときの動き（関数）
/**
 * 献立の状態を判定する（01b）
 * @returns {number}
 */
function state() {
  // 1. menu がない → 1（未作成）。
  // 2. generating があり、expiresAt が今より後なら、generating.requestId が requestId と同じ 
  //    → 2（この端末で作成中）、違う → 3。端末の時計のずれを考え、expiresAt を過ぎても30秒は作成中として扱い、それより後の印は無視する（処理が途中で止まった場合も、
  //    90秒＋30秒たてばもう一度作れる。早く押して 409 なら状態を読み直す）。
  // 3. simple が true → 4（簡易）。
  // 4. selectedPlan がない → 案を選ぶ前、ある → 献立が決まった。
  // 5. regenerateCount ≥ 3 → 作り直しの上限（6）。
  // TODO ここに書く
  return null; // TODO 正しい値を返す
}

/**
 * 献立を作る
 * @param {"dinner" | "lunch" | "breakfast"} type
 */
async function onCreate(type) {
  // 1. 作成中の表示（04b 状態2）にする。
  // 2. submit("createMenu", { date, mealType: "dinner", mode: "create" }, { 
  //    onRequestId: (id) => requestId = id })。結果は watch で届く（時間切れでも、サーバーが書き終われば 
  //    watch で表示される）。generating が消えても plans がなければ 04.E01。

  // ▼ サーバーの API「createMenu」を呼ぶ（送る項目は内部設計書「API入出力項目」の createMenu）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('createMenu', {
    // date: ,  ← 送る値を入れる
    mealType: 'dinner',
    mode: 'create',
  }, { onRequestId: (id) => { requestId.value = id; } });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/**
 * 案のカードを押す
 * @param {number} index
 */
function onPlanCard(index) {
  // 1. planIndex を変えて、おすすめの表示だけを描き直す（通信しない）。
  // TODO ここに書く
}

/**
 * この献立にする
 */
async function onSelectPlan() {
  // 1. submit("menuAction", { action: "select", date, mealType: "dinner", planIndex 
  //    })。

  // ▼ サーバーの API「menuAction」を呼ぶ（送る項目は内部設計書「API入出力項目」の menuAction）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('menuAction', {
    action: 'select',
    // date: ,  ← 送る値を入れる
    mealType: 'dinner',
    // planIndex: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/**
 * 別の献立にする
 */
async function onRegenerate() {
  // 1. regenerateCount ≥ 3 なら 04.W02 を出して終わる。
  // 2. confirm(04.W01, { 回数 })。
  // 3. submit("createMenu", { date, mealType: "dinner", mode: "regenerate" }, 
  //    { onRequestId })。requestId と結果の受け取りは onCreate と同じ。

  // ▼ サーバーの API「createMenu」を呼ぶ（送る項目は内部設計書「API入出力項目」の createMenu）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('createMenu', {
    // date: ,  ← 送る値を入れる
    mealType: 'dinner',
    mode: 'regenerate',
  }, { onRequestId: (id) => { requestId.value = id; } });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/**
 * 画面の移動
 * @param {Object} dish
 */
function onSwap(dish) {
  // 1. 入れ替え → #/swap?date&plan&cat、自分で選ぶ → #/recipes、料理名 → #/recipe?id。
  // TODO ここに書く。画面を移るときは go('/swap'); のように書く
}

/**
 * 画面の移動
 * @param {Object} dish
 */
function onChooseSelf(dish) {
  // 1. 入れ替え → #/swap?date&plan&cat、自分で選ぶ → #/recipes、料理名 → #/recipe?id。
  // TODO ここに書く。画面を移るときは go('/swap'); のように書く
}

/**
 * 画面の移動
 * @param {Object} dish
 */
function onDish(dish) {
  // 1. 入れ替え → #/swap?date&plan&cat、自分で選ぶ → #/recipes、料理名 → #/recipe?id。
  // TODO ここに書く。画面を移るときは go('/swap'); のように書く
}
</script>

<template>
  <!--
    表示の決まり（内部設計書の render の処理内容）：
      1. 未入力の注意（04.I01）、3つの案のカード（栄養充足率のバー）、おすすめの料理（写真・入れ替え）を作る。
      2. ホスト以外には操作のボタンを出さない。
    「再表示する」は書かなくてよい（データを変えると、自動で表示が変わる）
  -->
  <div class="page">
    <header class="page-header">
      <div>
        <!-- No.1 pageTitle：今日の献立  日付と「夕食は家で◯人」を下に表示  表示するデータ：today, dayPlans -->
        <h1 class="page-title">今日の献立</h1>
        <p class = "page-lead"> {{  dateJst.todayKey() }}</p>
        <!-- 題名の下の説明・日付をここに書く。例：<p class="page-lead">{{ today }}</p> -->
      </div>
    </header>
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.2 createLunchButton：昼食の献立を作る ›  ホストのみ。休日など家で昼食を食べる日に使う -->
      <button type="button" class="btn btn-outline" :disabled="busy" @click="onCreate('lunch')">昼食の献立を作る ›</button>

      <!-- No.3 missingMealWarning：⚠ けんたの昼食がまだ入力されていません  入力する ›  未入力の家族がいるときだけ赤で表示。押すと食事記録画面へ  表示するデータ：meals -->
      <!--<p class="message message--warn">⚠ けんたの昼食がまだ入力されていません  入力する ›</p>-->
      <p v-if = "missing.length" class = "message message--warncard--clickable" role = "button" @click = "go('/meal-log')">⚠{{ missing.join('、') }}がまだ入力されていません  入力する ›</p>

      <!-- No.4 planCard：時短・節約・栄養しっかり  調理時間・人数・主菜・主食と汁物・栄養充足率のバーと％。押すと下の「おすすめ」に表示 -->
      <!-- ↓ くり返し：planCardList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div
        v-for="(row, index) in planCardList"
        :key="index"
        class="card card--clickable"
        @click="onPlanCard(index)"
      >
        {{ row }}
      </div>

      <!-- No.5 recommendedPanel：おすすめ  今夜はこの献立はいかがですか？  選んでいる案の補える栄養素（例：家族に足りない「鉄」と「たんぱく質」を補えます）  表示するデータ：menu.plans[] -->
      <!-- ↓ くり返し：recommendedPanelList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div class="list">
        <div v-for="(row, index) in recommendedPanelList" :key="index" class="list-row">{{ row }}</div>
      </div>

      <!-- No.6 dishRow：主食・主菜・副菜（写真・料理名）  押すとレシピ詳細画面へ -->
      <!-- ↓ くり返し：dishRowList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div
        v-for="(row, index) in dishRowList"
        :key="index"
        class="card card--clickable"
        @click="onDish(row)"
      >
        {{ row }}
      </div>

      <!-- No.7 swapButton：⇄ 入れ替え  料理ごとに表示（ホストのみ） -->
      <!-- TODO dish に渡す値を入れる -->
      <button type="button" class="btn btn-outline" @click="onSwap(null)">⇄ 入れ替え</button>

      <!-- No.8 regenerateButton：別の献立にする（残り◯回）  3つの案をまとめて作り直す。1日3回まで  初期値：残り3回／世帯全体で1日3回まで。0回になったら押せない -->
      <button type="button" class="btn btn-outline" :disabled="busy" @click="onRegenerate">別の献立にする（残り◯回）</button>

      <!-- No.9 chooseSelfButton：自分で選ぶ  レシピ一覧へ -->
      <!-- TODO dish に渡す値を入れる -->
      <button type="button" class="btn btn-outline" @click="onChooseSelf(null)">自分で選ぶ</button>

      <!-- No.10 selectPlanButton：この献立にする  ホストのみ。選んだ案は家族のホームにも表示 -->
      <button type="button" class="btn btn-primary" :disabled="busy" @click="onSelectPlan">この献立にする</button>

      <!-- ↓ 献立の状態ごとの表示（外部設計書 04b）：state() の番号で出し分ける（v-if="state() === 2" など） -->
      <section class="card stack">
        <!-- No.2 emptyState：今日の夕食の献立はまだありません  状態1：献立がまだないとき  表示するデータ：menus -->
        <p class="muted">今日の夕食の献立はまだありません</p>
        <!-- No.3 missingLunch：未入力：けんた（昼食）  状態1：ボタンの横に昼食が未入力の家族を表示  表示するデータ：meals -->
        <p class="muted">未入力：けんた（昼食）</p>
        <!-- No.4 createDinnerButton：夕食の献立を作る  状態1：ホストのみ。夕食の3案と明日の朝食をまとめて作る -->
        <button type="button" class="btn btn-primary" :disabled="busy" @click="onCreate('dinner')">夕食の献立を作る</button>
        <!-- No.5 generatingIndicator：献立を作成しています…  状態2：20秒ほどかかる  表示するデータ：menu.generating -->
        <p class="muted">献立を作成しています…</p>
        <!-- No.6 otherDeviceNote：ほかの端末で献立を作成中です  状態3：作成が終わると同じ献立を自動で表示  表示するデータ：menu.generating -->
        <p class="muted">ほかの端末で献立を作成中です</p>
        <!-- No.7 simpleNote：現在は簡易提案を表示しています  状態4：AIが使えないとき。10分後に開いたときAIでの作成を1回試す  表示するデータ：menu.method -->
        <p class="muted">現在は簡易提案を表示しています</p>
        <!-- No.8 createBreakfastButton：朝食の献立を作る  状態5：前日に夕食の献立を作らなかったとき -->
        <button type="button" class="btn btn-outline" :disabled="busy" @click="onCreate('breakfast')">朝食の献立を作る</button>
        <!-- No.9 limitNote：今日の作り直しは3回までです  状態6：作り直しのボタンを押せなくする  表示するデータ：menu.regenerateCount -->
        <p class="muted">今日の作り直しは3回までです</p>
      </section>
    </section>
  </div>
</template>
