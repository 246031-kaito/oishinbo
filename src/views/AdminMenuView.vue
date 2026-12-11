<!--
  P16 AdminMenuView.vue — 管理メニュー
  外部設計書 Ver.1.1「14_管理メニュー」（画面ID：ADMIN_MENU）・URL：#/admin
  内部設計書 Ver.1.12「P16」

  処理概要：通報されたレシピ・コメントを確認し、非表示にするか問題なしにする。管理者（カスタムクレーム admin）だけ。（外部設計書：14 管理メニュー）
  呼ぶ API：F08 community.js、F12 adminTask.js

  書き方：「Vue の画面の書き方」ガイド。見本は views/LoginView.vue（P01）
  ・<template> の HTML は外部設計書の項目を見本として並べてある。{{ }} でデータを出し、@click でボタンと関数をつなぐ
  ・関数の中の「// 1.」「// 2.」は内部設計書の処理の順番。メッセージ ID は外部設計書 Ver.1.1 の番号にしてある
  ・TODO のところを書く
-->
<script setup>
// ---- 使う部品を読み込む（import）
import { ref, onMounted } from 'vue';
import { usePage } from '@/composables/usePage.js';          // 画面の共通処理（メッセージ・エラー・API・画面の移動）
// Firestore を直接読むときは、次の2行の // を外して、使う関数を { } に書く（ガイドの「Firestore を読む」）
// import { db } from '@/services/firebaseClient.js';
// import { doc, collection, query, where, orderBy, getDoc, getDocs } from 'firebase/firestore';

// usePage() で使えるもの：message・messageType・errors・busy・showError・showInfo・clearMessage・setErrors・toast・confirm・submit・call・watchFirestore・go・params（使うものを { } に足す）
const { message, messageType, busy, submit, call, go } = usePage();

// ---- 画面のデータ（ここを変えると、画面の表示も自動で変わる）
/** tab @type {"open" | "hidden" | "ok"} */
const tab = ref("open");

/** 未対応・非表示にしたもの・問題なしにしたもの のうち、選んでいるタブの番号（0 から） */
const statusTabsIndex = ref(0);

/** 通報の一覧 に並べるデータ（今は見本が1つだけ入っている）。表示するデータ：reports[] */
const reportTableList = ref(['通報の一覧（見本）']);

// ---- 画面を開いたときの処理
onMounted(async () => {
  // 1. reports を status == tab で新しい順に読む（同じ対象への通報は件数にまとめる）。
  // TODO ここで画面に出すデータを読む（読んだら ref の .value に入れると、表示が変わる）
});

// ---- ボタンを押したときの動き（関数）
/**
 * 対応する
 * @param {string} targetPath
 * @param {"hide" | "ok"} decision
 */
async function onModerate(targetPath, decision) {
  // 1. 非表示にするときは confirm(14.W01)。
  // 2. submit("community", { action: "moderate", targetPath, decision })。
  // 3. 問題なしにすると、対象は表示に戻る（F08 が hidden を false にする）。

  // ▼ サーバーの API「community」を呼ぶ（送る項目は内部設計書「API入出力項目」の community）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result = await submit('community', {
    action: 'moderate',
    // targetPath: ,  ← 送る値を入れる
    // decision: ,  ← 送る値を入れる
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える
}

/**
 * 月の集計をやり直す（定期処理の失敗のとき）
 * @param {string} month
 */
async function onRerunMonthly(month) {
  // 1. 画面の下の「定期処理」欄に、submit("adminTask", { action: "status" }) で受け取った直近の状態（日次7日分・月次3か月分）
  //    を出す。done でないものは赤で出す。
  // 2. 月を選んで「集計をやり直す」→ confirm → submit("adminTask", { action: "rerunMonthly", 
  //    month })。
  // 3. remaining が0でなければ「続きを集計しています（残り◯世帯）」を出して、同じ月でもう一度呼ぶ（1回は20秒以内）。processed 
  //    が0のまま3回続いたら止めて、次の定期起動に任せる。

  // ▼ サーバーの API「adminTask」を呼ぶ（送る項目は内部設計書「API入出力項目」の adminTask）
  const result = await call('adminTask', {
    action: 'status',
  });
  if (!result) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result を使って画面のデータを変える

  // ▼ サーバーの API「adminTask」を呼ぶ（送る項目は内部設計書「API入出力項目」の adminTask）
  //   submit は受付番号を付けて送り、時間切れでも二重に処理されない。失敗したらメッセージを出して null を返す
  const result2 = await submit('adminTask', {
    action: 'rerunMonthly',
    // month: ,  ← 送る値を入れる
  });
  if (!result2) return; // 失敗したとき（メッセージはもう出ている）
  // TODO 成功したとき：result2 を使って画面のデータを変える
}
</script>

<template>
  <div class="page">
    <!-- 画面上部のメッセージ（message が空のときは出ない） -->
    <p v-if="message" :class="['message', `message--${messageType}`]">{{ message }}</p>
    <section class="card stack">
      <!-- No.1 backButton：‹（戻る）  設定へ -->
      <button type="button" class="btn btn-outline" @click="go('/settings')">‹（戻る）</button>

      <!-- No.2 statusTabs：未対応・非表示にしたもの・問題なしにしたもの  初期値：未対応 -->
      <div class="tabs" role="tablist">
        <button
          v-for="(tab, i) in ['未対応', '非表示にしたもの', '問題なしにしたもの']"
          :key="i"
          type="button"
          :class="['tab', { 'is-active': statusTabsIndex === i }]"
          @click="statusTabsIndex = i"
        >
          {{ tab }}
        </button>
      </div>

      <!-- No.3 reportTable：通報の一覧  種類・投稿した人・内容・通報の理由・通報数  表示するデータ：reports[] -->
      <!-- ↓ くり返し：reportTableList の数だけ並べる（v-for）。row が1件分、index が番号（0 から） -->
      <div class="list">
        <div v-for="(row, index) in reportTableList" :key="index" class="list-row" :class = "{ 'is-active' : selectedTargetPath === row.targetPath }" @click = "selectedTargetPath = row.targetPath">{{ row.kind ? '${row.kind} / ${row.author} / ${row.content} / ${row.reason} / ${row.count}件' : row }}</div>
      </div>

      <!-- No.4 hideButton：非表示にする -->
      <!-- TODO targetPath に渡す値を入れる -->
      <button type="button" class="btn btn-outline" :disabled="busy" @click="onModerate(selectedTargetPath, 'hide')">非表示にする</button>

      <!-- No.5 okLink：問題なし -->
      <!-- TODO targetPath に渡す値を入れる -->
      <button type="button" class="btn btn-link" :disabled="busy" @click="onModerate(selectedTargetPath, 'ok')">問題なし</button>

      <!-- 定期処理の状態・月の集計のやり直し -->
       <div class = "list">
        <div v-for = "(run, index) in batchRunList" :key = "index" class = "list-row" :style = "run.status !== 'done' ? 'color : red;' : ''">{{ run.id }} : {{ run.status }}</div>
        <select v-model = "rerunMonth" :disabled = "busy"><option v-for = "m in monthOptions" :key = "m" :value = "m">{{ m }}</option></select>
        <button type = "button" class = "btn btn-outline" :disabled = "busy" @click = "onRerunMonthly(rerunMonth)">集計をやり直す</button>
       </div>
    </section>
  </div>
</template>
