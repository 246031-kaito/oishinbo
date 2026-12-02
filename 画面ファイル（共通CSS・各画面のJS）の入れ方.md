# 画面ファイル（共通CSS・各画面のJS）の入れ方

## 入っているもの

| ファイル | 中身 |
| --- | --- |
| `src/css/base.css`・`layout.css`・`components.css` | 共通の色・文字・部品（外部設計書 Ver.1.1 の画面の色） |
| `src/js/pages/*.js`（19画面） | 各画面の HTML の見本・ボタンのつなぎ・API の呼び出し・処理の順番 |
| `src/js/messages.js`（C10） | 外部設計書 Ver.1.1 のメッセージ全86件と `text()` |
| `src/js/basePage.js`（C08） | `on()` の説明だけ書き足したもの（中身はひな形のまま） |
| `docs/画面の書き方.md` | JS に慣れていない人向けの書き方の説明 |

GitHub で Pull Request を作り、マージします。

## マージしたあと（全員）

自分の作業ブランチで、main を取り込みます。

```bash
git fetch
git switch feature/自分のブランチ
git merge origin/main
```

そのあと `docs/画面の書き方.md` を読んでから、担当の画面のファイルを書き始めてください。
