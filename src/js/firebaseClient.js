/**
 * C03 firebaseClient.js — Firebaseの準備
 * 内部設計書 Ver.1.9「C03 firebaseClient.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：Firebase の設定値（.env の VITE_FIREBASE_*）で Firebase を初期化し、Auth・Firestore・Storage のインスタンスを他のファイルに渡す。開発中は Firebase Emulator につなぐ。
 *
 * 使われているシート：C01 main.js、C05 authService.js、C06 appStore.js、C07 layout.js、P07 homePage.js、P08 swapPage.js、P09 recipesPage.js、P10 recipeDetailPage.js、P12 mealLogPage.js、P13 nutritionPage.js、P14 healthPage.js、P15 settingsPage.js、P16 adminMenuPage.js、P18 recipePostPage.js、P19 noticesPopup.js
 * 利用するモジュール（実装するときに import する）：firebase/app, firebase/auth, firebase/firestore, firebase/storage（Firebase JS SDK v10）
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

/**
 * Firebase Authentication
 * @type {Auth}
 */
let auth = null;

/**
 * Cloud Firestore
 * @type {Firestore}
 */
let db = null;

/**
 * 料理の写真
 * @type {FirebaseStorage}
 */
let storage = null;

/**
 * APIキーなど。GitHub には .env を上げない
 * @type {Object}
 * 初期値：import.meta.env.VITE_FIREBASE_*（実装するときに入れる）
 */
let CONFIG = {};

/**
 * Firebase を初期化する
 * 処理内容詳細：内部設計書 Ver.1.9「C03 firebaseClient.js」
 */
function init() {
  throw new Error('未実装：init');
}

export { init, auth, db, storage };
