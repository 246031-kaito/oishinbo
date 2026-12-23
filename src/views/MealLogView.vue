<!--
  P12 MealLogView.vue — 食事記録
  外部設計書 Ver.1.1「09_食事記録画面設計書」（画面ID：MEAL_LOG）・URL：#/meal-log
  内部設計書 Ver.1.12「P12」

  処理概要：家族の記録を表で確認し、修正・削除する。かんたん記録では、品名の入力、だれの・どの食事、外食、いつものメニューを選ぶだけで記録できる。日付の横の📅でカレンダーを開き、別の日にすぐ移動できる。（外部設計書：09 食事記録画面）
  呼ぶ API：F06 recordMeal.js

  書き方F：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, reactive, onMounted, computed } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
import { store } from '@/services/appStore.js';            // ログイン中の人・世帯・家族（store.isHost など）
import PublicData from '@/services/publicData.js';          // 公開データ（食品など）
import CalendarPopup from '@/components/CalendarPopup.vue'; // カレンダー
import * as dateJst from '@shared/dateJst.js';              // 計算（画面とサーバーで同じもの）
import FormField from '@/components/FormField.vue';         // 入力欄の枠（見出し・エラー）
// Firestore を直接読むときは、次の2行の // を外して、使う関数を { } に書く（ガイドの「Firestore を読む」）
import { db } from '@/services/firebaseClient.js';
import { doc, collection, query, where, orderBy, getDoc, getDocs, disableNetwork } from 'firebase/firestore';

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, errors, submit, watchFirestore, showInfo } = usePage();

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** 入力欄の値。テンプレートの v-model で入力欄とつながる */
const form = reactive({
  itemNameField: '', // 品名で入力（AIが栄養を推定）  例：鮭おにぎりと豚汁
  whoSelect: '', // だれの（ママ）
  mealSelect: '', // どの食事（朝食）
  eatOutSelect: '', // 外食・コンビニ（選ぶだけ）：定食
  favoriteSelect: '', // いつものメニュー：朝の和食セット
});

/** 今日の日付（日本時間 yyyy-MM-dd） @type {string} */
const today = dateJst.todayKey();

/** 表示中の日付（初期値：今日） */
const date = ref(today);

/** その日の記録 @type {Array<Object>} */
const meals = ref([]);

/** カレンダーを開いているか @type {CalendarPopup} */
const showCalendar = ref(false);

/** カレンダーで選べるいちばん古い日（世帯を使い始めた日）*/
const minDate = computed(() =>{
  //世帯が作られた日を取り出す
  const created = store.household?.createdAt;
  //createdが空ならtodayを返す
  if(!created) return today;
  const d = typeof created.toDate === 'function' ? created.toDate() : new Date(created);
  //yyyy-mm-ddの形で返す
  return dateJst.todayKey(d);
});

/** 「だれの」に出す家族（ホストは家族全員、ほかの人は自分だけ） @type {Array<Object>} */
const memberOptions = ref([]);

/** いつものメニュー（households/{id}/myMenus） @type {Array<Object>} */
const myMenus = ref([]);

/** 固定リスト */
const TABLE_MEAL_TYPE = [
  {value:'breakfast', label:'朝食'},
  {value:'lunch', label:'昼食'},
  {value:'dinner', label:'夕食'},
];

/** 家族の今日の記録 に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：meals[] */
//computedで自動で表データを作成
const familyLogTableList = computed(() =>{
  //storeから家族一覧を取り出す
  const members = store.members ?? [];
  //家族1人につき表を1行追加する
  return members.map((member) => ({
    member, //誰の行か
    cells: TABLE_MEAL_TYPE.map((mt) => ({ //その行に朝昼夕食の3マスの配列を作る
      //どの食事か入れる
      mealType: mt.value,
      label: mt.label,
      //meals.valueからmemberIdとmealTypeが一致するデータを探す
      meal: meals.value.find(
        (m) => m.memberId === member.id && m.mealType === mt.value
      ) ?? null,
    })),
  }));
});

//familyLogTabListが更新されると「あと〇つ」を自動で更新
const missingCount = computed(() => {
  //表の行を数えて数を足していく
  return familyLogTableList.value.reduce(
    //mealが未入力のものの個数をsumに足す
    (sum, row) => sum + row.cells.filter((cell) => !cell.meal).length,
    0
  );
});

//記録の種類の印（推定値・ざっくり・自動・後で計算）
function getRecordTag(meal){
  if(!meal) return ''; //記録がない場合空文字
  if(meal.pennding) return '後で計算'; //AI推定に失敗した場合
  if(meal.kind === 'lunchAuto') return '自動'; //給食の場合
  if(meal.kind === 'eatOut' || meal.kind === 'quick') return 'ざっくり'; //外食・コンビニの場合
  if(meal.kind === 'name' || meal.estimated) return '推定値'; //品名からAIが推定した場合
  return ''; //上記のどれでもない場合
}

// ---- 画面を開いたときの処理
onMounted(async () => {
  // 1. watchFirestore(meals where date == date) で meals を最新にする。
  //storeからmembersを取り出して保存
  const members = store.members ?? [];
  //誰のプルダウンか
  memberOptions.value = store.isHost
    ?members
    :members.filter((m) => m.id === store.me?.id);

  //誰の、どの食事の初期値
  form.whoSelect = store.me?.id ?? '';
  form.mealSelect = dateJst.mealTypeByTime(new Date());

  //ログイン中のアカウントの世帯IDを取り出す
  const householdId = store.user?.householdId;
  if(householdId){
    //Firestoreからいつものメニューを取得
    const snap = await getDocs(collection(db, 'households', householdId, 'myMenus'));
    //取得した情報を配列に変換してmyMenusに格納
    myMenus.value = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  }

  // TODO ここで画面に出すデータを読む（読んだら ref の .value に入れると、表示が変わる）
  await load();
});

//その日の食事を監視する関数
async function load() {
  if(stopWatchMeals){ //アクティブな監視があるか確認
    stopWatchMeals();//監視を止めるための関数呼び出し
    stopWatchMeals = null;//変数をnullにして未監視状態にする
  }

  const householdId = store.user?.householdId;
  if(!householdId) return;//世帯IDを取り出し、空なら終了

  //Firestuoreへのクエリを作成
  const q = query(
    collection(db, 'households', householdId, 'meals'),
    where('deta', '==', date.value)
  );

  //qのデータを監視させる
  stopWatchMeals = watchFirestore(q, (snap) =>{
    meals.value = snap.docs.map((d) => ({id: d.id, ...d.data() }));
  });
}

// ---- ボタンを押したときの動き（関数）
/**
 * 日付を変える
 * @param {number | HTMLElement} diff
 */
function onDateNav(diff) {
  // ‹ › は1日ずつ動かす（未来には行けない）。
  // <を押すとdiffを-1、>を押すと+1が入って呼ばれる
  async function onDateNav(diff){
    //今の日付にdiff日を足す
    const next = dateJst.addDays(date.value, diff);
    //未来に行かないためのストッパー
    if(next > today) return;
    date.value = next;
    await load();
  }
  // カレンダーの開閉
  function onCalendar(){
    showCalendar.value = !showCalendar.value;
  }
  //カレンダーを日付で選んだとき
  async function onSelectDate(pickedDate) {
    showCalendar.value = false;
    //もし値が空か未来だったら終わる
    if(!pickedDate || pickedDate > today) return;
    //選んだ日をdate.valueに入れてload()で記録を読み直す
    date.value = pickedDate;
    await load();
  }
}

/**
 * 日付を変える
 * @param {number | HTMLElement} diff
 */
function onCalendar(diff) {
  // 1. ‹ › は1日ずつ動かす（未来には行けない）。
  // 2. 📅 は new CalendarPopup({ mode: "day", value: date, min: 使い始めた日, max: 今日, 
  //    onSelect, loadMarks }).open(ボタン)。
  // 3. loadMarks は、その月の meals を日ごとに数え、家族×3食がそろった日を done、足りない日を missing にする。記録がない月は 
  //    09.I02。
  // 4. 選んだ日を date にして load() し直す。
  // TODO ここに書く
}

/**
 * 表のセルを押す
 * @param {string} mealId
 */
function onCell(mealId) {
  // 1. ファミリーが他の家族の記録を押したら 09.E03。
  // 2. 修正する・削除する（confirm 09.W02）・給食の取り消しのメニューを出す。
  // TODO ここに書く
}

/**
 * かんたん記録
 * @param {"name" | "eatOut" | "favorite" | "same"} kind
 */
async function onQuick(kind) {
  // 1. だれの・どの食事の初期値は自分・時刻から判定。
  // 2. 品名のときは必須・50文字（09.E01）。
  // 3. submit("recordMeal", { action: "estimate" | "quick" | "favorite" | "same", 
  //    … })。
  // 4. AIで推定できなかったら 09.W01（後で計算）、成功は 09.I01。

  // ▼ サーバーの API「recordMeal」を呼ぶ（送る項目は内部設計書「API入出力項目」の recordMeal）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('recordMeal', {
    action: 'estimate',  // ほかに "quick" ・ "favorite" ・ "same"
    // …（ほかの項目）: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <div>
        <!-- No.1 pageTitle：食事記録  日付を下に表示  表示するデータ：date -->
        <h1 class="page-title">食事記録</h1>
        <!-- 題名の下の説明・日付をここに書く。例：<p class="page-lead">{{ today }}</p> -->
      </div>
    </header>
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.2 dateNav：‹ ›  前後の日 -->
      <button type="button" class="btn btn-outline" @click="onDateNav($event.currentTarget)">‹ ›</button>

      <!-- No.3 calendarButton：📅（カレンダー）  日付の横。押すとカレンダーを開く -->
      <button type="button" class="btn btn-outline" @click="onCalendar($event.currentTarget)">📅（カレンダー）</button>

      <!-- No.4 progressLabel：あと3つ  家族×3食のうち、まだ記録していない数  表示するデータ：meals -->
      <p class="muted">
        {{ missingCount > 0 ? `あと${missingCount}つ` : `3食とも記録済みです` }}
      </p>

      <!-- No.5 familyLogTable：家族の今日の記録  家族×朝食・昼食・夕食。未入力は赤  表示するデータ：meals[] -->
       <table class="famiky-log-table">
        <thead>
          <tr>
            <th>家族</th>
            <th v-for="mt in TABLE_MEAL_TYPE" :key="mt.value">{{ mt.label }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in familyLogTableList" :key="row.member.id">
            <th>{{ row.member,displayName || row.member.name }}</th>
            <td
              v-for="cell in row.cells"
              :key="cell.mealType"
              :class="{'is-missing': !cell.meal}"
            >
            <button
              v-if="cell.meal"
              type="button"
              class="btn btn-cell"
              @click="onCell(cell.meal.id)"
            >
              <span>{{ cell.meal.itemName || '記録済み' }}</span>
              <span v-if="getRecordTag(cell.meal)" class="tag">
                {{ getRecordTag(cell.meal) }}
              </span>
            </button>

            <button
              v-else
              type="button"
              class="btn btn-outline btn-missing"
              @click="onAddEmptyCell(row.member.id, cell.mealType)"
            >
              記録
            </button>
            </td>
          </tr>
        </tbody>
       </table>
      <!-- ↓ くり返し：familyLogTableList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div class="list">
        <div v-for="(row, index) in familyLogTableList" :key="index" class="list-row">{{ row }}</div>
      </div>

      <!-- No.6 recordTags：推定値・ざっくり・自動・後で計算  記録の種類の印。下に印の意味を表示  表示するデータ：meal.kind, meal.estimated -->
      <p class="muted">推定値・ざっくり・自動・後で計算</p>

      <!-- No.7 cellMenu：修正する・削除する  表のセルを押すと開く -->
      <!-- TODO mealId に渡す値を入れる -->
      <button type="button" class="btn btn-outline" @click="onCell(null)">修正する・削除する</button>

      <!-- No.8 addLogButton：記録  表の空いたマス。押すと、かんたん記録にその人と食事が入る -->
      <!-- TODO 「記録」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">記録</button>

      <!-- No.9 dinnerNote：✦ 夕食は、ホストがレシピの「作った！」を押すと、食べた家族全員の分がまとめて入ります -->
      <p class="muted">✦ 夕食は、ホストがレシピの「作った！」を押すと、食べた家族全員の分がまとめて入ります</p>

      <!-- No.10 itemNameField：品名で入力（AIが栄養を推定）  例：鮭おにぎりと豚汁  AIで推定  必須／1〜50文字／外食の種類・いつものメニュー・前回と同じのときは不要 -->
      <FormField label="品名で入力（AIが栄養を推定）  例：鮭おにぎりと豚汁" for-id="itemNameField" :error="errors.itemNameField">
        <input id="itemNameField" v-model="form.itemNameField" class="input" maxlength="50">
      </FormField>

      <!-- No.11 whoSelect：だれの（ママ）  プルダウン。ファミリーは自分のみ -->
      <FormField label="だれの（ママ）" for-id="whoSelect" :error="errors.whoSelect">
        <select id="whoSelect" v-model="form.whoSelect" class="input">
          <option value="">選んでください</option>
          <!-- 選択肢を書く：<option value="値">表示</option> -->
        </select>
      </FormField>

      <!-- No.12 mealSelect：どの食事（朝食）  プルダウン（朝食・昼食・夕食・間食） -->
      <FormField label="どの食事（朝食）" for-id="mealSelect" :error="errors.mealSelect">
        <select id="mealSelect" v-model="form.mealSelect" class="input">
          <option value="">選んでください</option>
          <option value="朝食">朝食</option>
          <option value="昼食">昼食</option>
          <option value="夕食">夕食</option>
          <option value="間食">間食</option>
        </select>
      </FormField>

      <!-- No.13 eatOutSelect：外食・コンビニ（選ぶだけ）：定食  プルダウン（定食・麺類・丼もの・パン・お弁当・その他）。平均値で記録 -->
      <FormField label="外食・コンビニ（選ぶだけ）：定食" for-id="eatOutSelect" :error="errors.eatOutSelect">
        <select id="eatOutSelect" v-model="form.eatOutSelect" class="input">
          <option value="">選んでください</option>
          <option value="定食">定食</option>
          <option value="麺類">麺類</option>
          <option value="丼もの">丼もの</option>
          <option value="パン">パン</option>
          <option value="お弁当">お弁当</option>
          <option value="その他">その他</option>
        </select>
      </FormField>

      <!-- No.14 favoriteSelect：いつものメニュー：朝の和食セット  プルダウン -->
      <FormField label="いつものメニュー：朝の和食セット" for-id="favoriteSelect" :error="errors.favoriteSelect">
        <select id="favoriteSelect" v-model="form.favoriteSelect" class="input">
          <option value="">選んでください</option>
          <!-- 選択肢を書く：<option value="値">表示</option> -->
        </select>
      </FormField>

      <!-- No.15 sameAsLastButton：↺ 前回と同じ（パスタ）  同じ人・同じ食事の前回の内容で記録する -->
      <!-- TODO 「↺ 前回と同じ（パスタ）」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-outline">↺ 前回と同じ（パスタ）</button>

      <!-- No.16 saveLogButton：記録する -->
      <!-- TODO 「記録する」を押したときの動き（@click）を書く -->
      <button type="button" class="btn btn-primary">記録する</button>
    </section>
  </div>
</template>
