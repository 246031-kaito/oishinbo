# 画面の書き方（HTML は書けるけれど、JS に慣れていない人へ）

おいしん坊の画面は、**担当の JS ファイル（`src/js/pages/〇〇Page.js`）の中に HTML を書く**形です。
HTML ファイルは `index.html` の1つだけで、ふだんは触りません。

担当の JS ファイルには、もう次のものが入っています。

- `render()`：外部設計書 Ver.1.1 の項目を並べた **HTML の見本**
- `bind()`：ボタンと、押したときに動くメソッドの **つなぎ**
- 各メソッド：内部設計書の **処理の順番（// 1. // 2.）** と、**API の呼び出し**

みなさんがするのは、主に次の3つです。

1. `render()` の HTML を、外部設計書の画面の画像に合わせて整える
2. `// TODO` の所に、処理の順番どおりに JS を書く
3. 動かして確かめる

---

## 1. 画面が出るまでの流れ

URL が変わると、Router（`router.js`）が画面のクラスを作り、次の順に呼びます。どの画面でも同じです。

```
load()   … 画面に出すデータを読む（API・Firestore）
  ↓
render() … HTML を返す → index.html の <div id="app"> に入る
  ↓
bind()   … ボタンなどに「押したら動く」をつける
```

ボタンを押すと、`bind()` でつないだメソッド（例：`#onSubmit`）が動きます。

---

## 2. HTML を書く場所

`render()` の `` ` `` と `` ` `` の間です。中には**ふつうの HTML をそのまま書けます**。

```js
render() {
  return `
    <div class="page">
      <h1 class="page-title">今日の献立</h1>
      <section class="card">
        <p>ここに HTML を書く</p>
        <button type="button" class="btn btn-primary">献立を作る</button>
      </section>
    </div>
  `;
}
```

- `` ` ``（バッククォート）は、日本語キーボードでは Shift ＋ @ で打ちます。
- いちばん外側は `<div class="page">` にします（ログイン・会員登録・世帯参加だけは `<div class="auth-layout">`）。
- 見た目は CSS のクラスでそろえます。`style="…"` はなるべく書きません（11. の表を使う）。
- 見本の HTML の `<!-- No.3 passwordField：… -->` は、外部設計書の項目の番号と決まりです。消さずに残しておくと、レビューのときに分かりやすくなります。
- 見本は項目を上から並べただけです。**外部設計書の画面の画像を見て、並べかえ・横並び（`row`・`grid-2`）を整えてください。** 画像の赤い枠線と〇数字は場所を示す印なので、作りません。

---

## 3. データを入れる・人が入力した文字を入れる

`${ }` の中に書いたものが、その場所に入ります。

```js
render() {
  const name = AppStore.me.name;           // 例：ママ
  return `
    <p>${name}さん、こんにちは</p>
    <p>残り${3 - this.#menu.regenerateCount}回</p>
  `;
}
```

**人が入力した文字**（名前・レシピ名・コメントなど）は、必ず `this.esc()` を通します。
通さないと、悪い文字（`<script>` など）が HTML として動いてしまいます（内部設計書 1.6）。

```js
`<p>${this.esc(recipe.title)}</p>`        // ○
`<p>${recipe.title}</p>`                  // × 人が入力した文字をそのまま入れている
```

---

## 4. ボタンを押したときに動かす

HTML の `onclick="…"` は**使いません**。代わりに、HTML に `data-action="名前"` を付け、`bind()` の中でつなぎます。

```html
<!-- render() の中 -->
<button type="button" class="btn btn-outline" data-action="regenerateButton">別の献立にする</button>
```

```js
bind() {
  this.on('[data-action="regenerateButton"]', 'click', (e, el) => this.#onRegenerate());
}
```

| 書くところ | 意味 |
| --- | --- |
| `'[data-action="regenerateButton"]'` | どの部品か（CSS のセレクタと同じ書き方） |
| `'click'` | いつ動かすか（押したとき）。入力欄が変わったときは `'change'`、1文字ずつは `'input'` |
| `(e, el) =>` | `e` はイベント、`el` は押された部品 |
| `this.#onRegenerate()` | 動かすメソッド |

**押した部品から値を受け取るとき**は、HTML に `data-〇〇` を付けて、`el.dataset.〇〇` で読みます。

```html
<!-- 3つの案のカード。何番目かを data-index に入れる -->
<div class="card card--clickable" data-action="planCard" data-index="2">栄養しっかり</div>
```

```js
this.on('[data-action="planCard"]', 'click', (e, el) => this.#onPlanCard(Number(el.dataset.index)));
//                                                     数にするときは Number( ) で包む ↑
```

`data-recipe-id` のようにハイフンの名前は、`el.dataset.recipeId` で読みます（ハイフンの次が大文字になる）。

**フォーム（入力して送る画面）**は、送信ボタンを `type="submit"` にし、フォーム全体の `submit` でつないであります。

```js
this.on('form[data-form]', 'submit', (e) => {
  e.preventDefault();   // これがないと、ページが読み直されてしまう
  this.#onSubmit(e);
});
```

**入力欄の値を読む**ときは、`id` で探して `.value` を読みます。

```js
const email = this.root.querySelector('#emailField').value;
const keep = this.root.querySelector('#keepLoginCheck').checked;           // チェックボックス
const activity = this.root.querySelector('[name="activitySeg"]:checked').value; // ラジオボタン
```

`this.root` は、この画面の HTML が入っている場所です。`document` ではなく `this.root` から探します。

---

## 5. くり返し・出し分け

**データの数だけ並べる**（`for` の代わりに `map` と `join('')` を使う）

```js
render() {
  return `
    <div class="list">
      ${this.#candidates.map((r) => `
        <div class="list-row">
          <img class="thumb" src="${r.imagePath}" alt="">
          <span>${this.esc(r.title)}</span>
          <button type="button" class="btn btn-outline btn-sm" data-action="chooseButton" data-recipe-id="${r.id}">これにする</button>
        </div>
      `).join('')}
    </div>
  `;
}
```

- `map((r) => \`…\`)`：1件ずつ HTML を作る（`r` に1件分のデータが入る）
- `.join('')`：作った HTML をつなげる（これを忘れると、間に「,」が出る）

**条件で出し分ける**（`if` の代わりに `? :` を使う）

```js
`${AppStore.isHost() ? '<button class="btn btn-primary" data-action="selectPlanButton">この献立にする</button>' : ''}`
//   ホストなら ↑ のボタンを出す                                                                         ホストでなければ何も出さない ↑
```

長くなるときは、`render()` の前で変数に入れておくと読みやすくなります。

```js
render() {
  const state = this.#state();   // 献立の状態（外部設計書 04b の 1〜6）
  let menuArea = '';
  if (state === 1) {
    menuArea = '<p class="empty-state">今日の夕食の献立はまだありません</p>';
  } else if (state === 2) {
    menuArea = '<p class="loading">献立を作成しています…</p>';
  }
  return `
    <div class="page">
      ${menuArea}
    </div>
  `;
}
```

---

## 6. メッセージを出す

画面に文字を直接書かず、**外部設計書のメッセージ ID** で出します。文は `src/js/messages.js` に全部入っています。

ID は「**画面番号.メッセージID**」です（例：`01.E03` は 01 ログイン画面の E03）。通信エラーの `E99` だけは全画面で共通です。

```js
this.showError('01.E03');                   // 画面の上に赤で出す（E のメッセージ）
this.toast('06.I03');                       // 画面の下に3秒出す（I のメッセージ）
const ok = await this.confirm('04.W01', { 回数: 2 });   // 確認する。OK なら true
if (!ok) return;                            // キャンセルなら、ここで終わる
```

`{回数}` のような所は、2つ目の `{ }` で差し込みます。

**入力欄の下のエラー**は、見本の `<p class="field-error" data-error-for="emailField"></p>` に文を入れます。

```js
import { text } from '../messages.js';
this.root.querySelector('[data-error-for="emailField"]').textContent = text('01.E02');
```

---

## 7. サーバーの API を呼ぶ

API を呼ぶメソッドには、もう呼び出しの形が入っています。`// ← 送る値を入れる` の所を埋めます。
送る項目と返ってくる項目は、内部設計書の「API入出力項目」を見ます。

```js
async #onSelectPlan() {
  try {
    const result = await ApiClient.call('menuAction', {
      action: 'select',
      date: dateJst.todayKey(),        // ← 送る値を入れる
      planIndex: this.#planIndex,      // ← 送る値を入れる
    });
    // 成功したとき（例。result に何が入っているかは「API入出力項目」を見る）
    this.#menu = result.menu;
    this.root.innerHTML = this.render();   // 画面を描き直す
  } catch (e) {
    // 失敗したとき（サーバーが返したメッセージ ID を出す）
    this.showError(e.messageId ?? 'E99');
  }
}
```

| 書き方 | 意味 |
| --- | --- |
| `async` | 「このメソッドの中で、待つことがある」という印。`await` を使うメソッドに付ける |
| `await` | サーバーの返事が来るまで待つ。付け忘れると、結果が来る前に次の行に進んでしまう |
| `try { } catch (e) { }` | `try` の中で失敗したら、`catch` の中に飛ぶ |

**画面を描き直すとき**は `this.root.innerHTML = this.render();` だけを書きます。
`bind()` はもう一度呼びません（ボタンのつなぎは、描き直しても残るしくみになっています）。

**ボタンを2回押されないように**、送る前に押せなくしておくと安全です。

```js
const button = this.root.querySelector('[data-action="selectPlanButton"]');
button.disabled = true;     // 押せなくする
// …API を呼ぶ…
button.disabled = false;    // 終わったら戻す（finally { } の中に書くと、失敗しても戻る）
```

---

## 8. 画面を移る

```js
location.hash = '#/home';                    // ホームへ
location.hash = `#/recipe?id=${recipeId}`;   // 値を付けて移る
history.back();                              // 1つ前の画面へ
```

| URL | 画面 |
| --- | --- |
| `#/login` | 01 ログイン |
| `#/signup` | 02 会員登録 |
| `#/signup/done` | 02b 会員登録の完了 |
| `#/join?c=コード` | 03 世帯参加 |
| `#/home` | 04 ホーム |
| `#/swap?date&plan&cat` | 05 料理の入れ替え |
| `#/recipes` | 06 レシピ一覧 |
| `#/recipe?id=` | 07 レシピ詳細 |
| `#/meal-log` | 09 食事記録 |
| `#/nutrition` | 10 栄養管理 |
| `#/recipe-post` | 11 レシピ投稿 |
| `#/health` | 12 健康の変化・バッジ |
| `#/settings` | 13 設定 |
| `#/admin` | 14 管理メニュー |
| `#/member?id=` | 15 家族メンバー編集 |

URL の `?id=` などの値は、`this.params.get('id')` で読めます。
01b・08・14b・16 は URL がなく、ほかの画面の中から開きます（9.）。

---

## 9. ダイアログ・シート（01b・08・14b・16）

パスワード再設定（01b）・「作った」の記録（08）・アカウント削除（14b）は、`static open()` の中に HTML の見本が入っています。
`Dialog.sheet(html)` で出し、出した部品に `addEventListener` でつなぎます。お知らせの一覧（16）は `toggle()` の中です。

```js
static open(recipe) {
  const html = `…見本の HTML…`;
  const box = Dialog.sheet(html);     // シートを出す（box がシートの中身。返す値は C15 dialog.js の担当と確かめる）
  box.querySelector('[data-action="saveButton"]').addEventListener('click', () => {
    // 押したときの動き
  });
}
```

---

## 10. Firestore を直接読む画面

読むだけの画面（ホーム・食事記録・栄養管理など）は、API ではなく Firestore を直接読みます（内部設計書 3.「守るルール」）。
ファイルの上にある次の行の `//` を、`npm install firebase` のあとで外します。

```js
// import { doc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
```

読み方は、Firebase の準備（C03）と、ログイン中の情報（C06 appStore.js）ができてから、担当の人と一緒に確かめてください。

---

## 11. 使える部品（CSS のクラス）

| 作りたいもの | クラス | 例 |
| --- | --- | --- |
| 白いカード | `card` | `<section class="card">` |
| 目立たせるカード | `card card--accent`・`card card--selected` | オレンジの枠・選んでいる案 |
| 縦に並べて間をあける | `stack`（小さめは `stack-sm`） | `<div class="stack">` |
| 横に並べる | `row`・`row-between`（左右の端に寄せる） | |
| 2列・3列 | `grid-2`・`grid-3`（スマホでは1列） | 3つの案のカード |
| メインのボタン | `btn btn-primary` | 1画面に1つ |
| 白地のボタン | `btn btn-outline` | 入れ替え |
| うすい緑のボタン | `btn btn-ghost` | 自分で選ぶ |
| 削除のボタン | `btn btn-danger` | |
| 文字だけのボタン | `btn btn-link` | パスワードを忘れた |
| 横いっぱい・小さめ | `btn-block`・`btn-sm` | |
| 入力欄のまとまり | `field` ＋ `field-label`・`input`・`field-hint`・`field-error` | 見本を参照 |
| 選択肢（少ない・ふつう・多い） | `segmented`（中はラジオボタン） | 見本を参照 |
| オン・オフ | `<input type="checkbox" class="toggle">` | |
| タブ | `tabs` ＋ `tab`（選んでいるものに `is-active`） | |
| 小さいラベル | `tag`・`tag--quick`（時短）・`tag--save`（節約）・`tag--health`（栄養しっかり）・`tag--accent` | |
| 押せる丸いボタン | `chip`（選んでいるものに `is-selected`） | 苦手な食材 |
| 棒グラフ | `progress` ＋ `progress__bar`（`style="width: 62%"`） | 栄養充足率 |
| メッセージの帯 | `message message--error`・`--warn`・`--info` | |
| 区切り線のある一覧 | `list` ＋ `list-row` | 料理の一覧 |
| 写真 | `thumb`（小さい四角）・`photo`（大きい） | |
| 表 | `table` | 食事記録 |
| 薄い文字・見出しの上の英字 | `muted`・`eyebrow` | |
| データがないとき | `empty-state` | |

色を変えたいときは、画面の JS ではなく `src/css/base.css` の `--color-〇〇` を変えます（全画面がそろって変わる）。

---

## 12. HTML と JS の対応表

| HTML でしていたこと | この作品での書き方 |
| --- | --- |
| `<button onclick="go()">` | `data-action="名前"` を付けて、`bind()` で `this.on(…)` |
| `<a href="home.html">` | `location.hash = '#/home';`（またはリンクに `href="#/home"`） |
| `<form action="…">` で送る | `submit` を `bind()` でつないで、`ApiClient.call(…)` |
| 同じ HTML を何回も書く | `${配列.map((x) => \`…\`).join('')}` |
| 見せる・隠す | `${条件 ? 'HTML' : ''}`、または `hidden` 属性 |
| 文字を変える | 値を変えて `this.root.innerHTML = this.render();` |
| `<script>` を HTML に書く | 書かない。JS はすべて、担当の JS ファイルの中 |

---

## 13. よくある間違い

| こうなった | 原因と直し方 |
| --- | --- |
| ボタンを押しても何も起きない | `data-action` の名前と、`bind()` の名前が違う。1文字ずつ見比べる |
| 結果が `undefined` や `[object Promise]` になる | `await` を付け忘れている。付けたらメソッドに `async` も付ける |
| 一覧の間に「,」が出る | `.map(…)` のあとの `.join('')` を忘れている |
| フォームを送るとページが真っ白・最初に戻る | `e.preventDefault();` を忘れている |
| `Uncaught SyntaxError` | `` ` `` の閉じ忘れ・`${ }` の `}` 忘れ。VS Code で色がおかしくなる所を見る |
| `this.#〇〇 is not a function` | メソッド名の打ち間違い。`#` の付け忘れ |
| 画面に `<b>` などがそのまま出る | `this.esc()` を通した文字に HTML を入れている。HTML の部分は esc の外に書く |
| 未実装：〇〇 のエラーが出る | まだだれも書いていない部品を呼んでいる。「担当とブランチ」の表で担当を確かめる |

---

## 14. 動かして確かめる

画面を表示するには、先に次の部品が main に入っている必要があります。

| 部品 | 担当（担当とブランチの表） |
| --- | --- |
| C08 basePage.js（mount・on・esc・showError など） | 松井 |
| C02 router.js・C01 main.js（URL で画面を出す） | 松井 |
| C10 messages.js（メッセージの文） | 入れてある（外部設計書 Ver.1.1 の全86件） |

これらが入るまでは、`render()` の HTML を確かめたいときは、HTML の部分だけを別の `.html` ファイルにコピーし、`src/css/` の3つを読み込んで開くと見た目を確かめられます（このファイルはコミットしない）。

作ったら `npm run lint` を実行し、error が 0 件か確かめてから Pull Request を出します（運用ルールの6節）。

---

## 15. 画面の番号の対応

内部設計書（P のシート）は前の外部設計書の番号で書いてあります。外部設計書 Ver.1.1 で番号が変わったので、対応は次のとおりです。
JS の中のメッセージ ID は、**新しい番号（Ver.1.1）**にしてあります。

| 内部設計書 | ファイル | 外部設計書 Ver.1.1 | 前の番号 |
| --- | --- | --- | --- |
| P01 | loginPage.js | 01 ログイン | 06 |
| P02 | passwordResetDialog.js | 01b パスワード再設定 | 06b |
| P03 | signUpPage.js | 02 会員登録 | 07 |
| P05 | signUpDonePage.js | 02b 会員登録の完了 | 07b |
| P06 | joinFamilyPage.js | 03 世帯参加 | 08 |
| P07 | homePage.js | 04・04b ホーム | 01・01b |
| P08 | swapPage.js | 05 料理の入れ替え | 02 |
| P09 | recipesPage.js | 06 レシピ一覧 | 03 |
| P10 | recipeDetailPage.js | 07 レシピ詳細 | 04 |
| P11 | cookedSheet.js | 08 「作った」の記録 | 05 |
| P12 | mealLogPage.js | 09 食事記録 | 09 |
| P13 | nutritionPage.js | 10 栄養管理 | 10 |
| P18 | recipePostPage.js | 11 レシピ投稿 | 13 |
| P14 | healthPage.js | 12 健康の変化・バッジ | 11 |
| P15 | settingsPage.js | 13 設定 | 12 |
| P16 | adminMenuPage.js | 14 管理メニュー | 12b |
| P17 | accountDeleteDialog.js | 14b アカウント削除 | 12c |
| P04 | memberEditPage.js | 15 家族メンバー編集 | 14 |
| P19 | noticesPopup.js | 16 お知らせの一覧 | 15 |
