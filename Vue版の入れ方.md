# Vue 版のひな形の入れ方（リーダーが1回だけ）

この ZIP は、おいしん坊を **Vue 3 ＋ GitHub Pages ＋ Cloud Functions** の形にするためのファイルです。内部設計書 Ver.1.12 に合わせてあります。
リーダー（松井）が1回だけ入れて PR を出し、マージされたら、ほかの人は main を取り込みます。

## 何が変わるか

| 前（Ver.1.11 まで） | これから（Ver.1.12） |
| --- | --- |
| 画面は `src/js/pages/〇〇Page.js`（クラスで HTML を文字で作る） | 画面は `src/views/〇〇View.vue`（Vue の画面。HTML をそのまま書く） |
| `basePage.js` の `this.on()` でボタンをつなぐ | テンプレートに `@click="関数"` と書くだけ |
| 画面の描き直しを自分で書く | データを変えると自動で描き直される |
| API は Netlify Functions（`netlify/functions/`） | API は Cloud Functions（`functions/api/`・`functions/jobs/`） |
| 公開は Netlify | 公開は GitHub Pages（main に入ると自動） |
| 共通の計算は `src/shared/` | `functions/shared/`（画面からは `@shared/〇〇.js` で読む） |
| 公開データ（JSON）は `public/data/` | `functions/shared/data/`（サーバーも同じファイルを読むため。Cloud Functions に入るのは functions フォルダの中だけ） |

## 入っているもの

| 場所 | 中身 | 書く人 |
| --- | --- | --- |
| `src/main.js`・`src/router.js`・`src/App.vue` | 起動・画面の切り替え・いちばん外の画面（C01・C02） | リーダー（できている） |
| `src/services/` | Firebase・API・ログイン・ログイン中の情報・入力チェック・メッセージ・確認ダイアログ・公開データ・写真の縮小（C03〜C06・C09〜C11・C14・C15） | リーダー（できている） |
| `src/composables/usePage.js` | 画面の共通処理（C08。前の basePage.js の代わり） | リーダー（できている） |
| `src/components/` | 画面の枠・ダイアログ・入力欄の枠・グラフ・カレンダー（C07・C12・C13・C15・C16） | リーダー（できている） |
| `src/views/LoginView.vue`・`PasswordResetDialog.vue` | **見本の画面**（P01・P02。動く） | リーダー（できている） |
| `src/views/そのほかの .vue`（17個） | 各画面の下書き。HTML の見本・ボタンのつなぎ・API の呼び出し・処理の順番が入っている | 担当のメンバー（TODO を書く） |
| `functions/index.js`・`functions/lib/admin.js・auth.js・http.js` | API の入口・ログインの確認・受付番号（L01〜L03） | リーダー（できている） |
| `functions/api/`・`functions/jobs/`・`functions/lib/gemini.js・menuEngine.js` | API と定期処理の下書き（F01〜F12・L04・L05） | 担当のメンバー |
| `functions/shared/` | 画面とサーバーで同じ計算（K01〜K04） | 担当のメンバー |
| `functions/shared/data/`・`functions/data/` | 公開データの JSON（食品成分表など）・公開しない NG ワード（データ構成 2.3）。今は空 | 担当のメンバー |
| `.github/workflows/deploy-pages.yml` | GitHub Pages に公開する自動の作業 | （変えない） |
| `vite.config.js`・`eslint.config.js`・`firebase.json`・`package.json`・`.env.example`・`.gitignore` | 設定 | （変えない） |
| `functions/.env` | サーバーの秘密でない設定（Gemini のモデル名・1日の上限・サイトの URL）。**コミットする**。API キーはここに書かない | （モデル名だけ、使えなくなったら直す） |
| `scripts/setAdmin.mjs` | 管理者を決めるスクリプト（Firebase の手順書 9.） | リーダー |

`firestore.rules`・`firestore.indexes.json`・`storage.rules` は入れていません（C03 の担当が書いたものを消さないため）。

## 書き方のガイド

画面の書き方は「おいしん坊 Vue の画面の書き方」にまとめてあります。
https://claude.ai/artifact/8xtXoYjiTKoMrCyzmn5KFo

このリンクは、リーダーが共有の設定をしてからメンバーに送ります（共有するまではリーダーしか開けません）。
API キーやパスワードは、ガイドにもチャットにも書かないでください。

## 入れ方（リーダー・PowerShell）

```powershell
cd C:\Users\自分の番号\oishinbo
git switch main
git pull
git switch -c feature/vue-migration

# 前の形のファイルを消す（--ignore-unmatch：ないファイルがあっても止まらない）
git rm -r --ignore-unmatch src/js netlify netlify.toml src/shared docs/画面の書き方.md

# ZIP の中身を上書きで入れる
Expand-Archive -Path "$HOME\Downloads\oishinbo_vue.zip" -DestinationPath . -Force

# 前に public/data/ に公開データの JSON を置いていたときだけ：functions/shared/data/ に移す
if (Test-Path public\data\*.json) { Move-Item public\data\*.json functions\shared\data\ }

# 部品を入れ直す（画面とサーバーの両方）
npm install
npm --prefix functions install

npm run lint     # error が 0 件なら OK（warning（黄色）は出てよい）
npm run build    # built と出れば OK

git status       # functions/.env が入っていて、.env（画面の設定）と鍵のファイルが入っていないことを確かめる
git add .
git commit -m "feat: Vue 3・GitHub Pages・Cloud Functions の形にする（内部設計書 Ver.1.12）"
git push -u origin feature/vue-migration
```

GitHub で Pull Request を出し、1人以上の Approve をもらってマージします（運用ルールの6節）。
マージしたあと、この `Vue版の入れ方.md` は消してかまいません。

## マージしたあと（全員）

```bash
git fetch
git switch feature/自分のブランチ
git merge origin/main
npm install
npm --prefix functions install
```

前の形で書きかけていた `src/js/pages/〇〇Page.js` の中身は、`src/views/〇〇View.vue` に移します（書き方はガイド「Vue の画面の書き方」）。
そのあと Firebase の手順書の 8.（エミュレーター）で動かして確かめます。

```bash
firebase emulators:start   # 1つ目のターミナル（練習用の Firebase と API）
npm run dev                # 2つ目のターミナル → http://localhost:5173/oishinbo/
```

## 確認したこと

- `npm run build` が通る（画面19個・共通部品）
- `npm run lint` の error が 0 件（warning は、まだ書いていない TODO の分）
- 全部の画面をブラウザで開いて、表示が崩れず、Vue のエラーが出ないこと
- `functions/index.js` を読み込んで、API 10個と定期処理2個ができること
- 公開データの JSON を `functions/shared/data/` に置くと、画面（`PublicData.get('foods')`）とサーバー（`import foods from '../shared/data/foods.json' with { type: 'json' }`）の両方から読めること（見本のデータで確かめて、消してある）
- エミュレーターを動かしての、ログインから API までの通し確認はまだ（このパソコンでは Firestore のエミュレーターをダウンロードできなかったため）。マージしたら、手順書の 8. で確かめてください
