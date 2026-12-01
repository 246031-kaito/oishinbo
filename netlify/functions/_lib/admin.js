/**
 * L01 admin.js — Firebase Admin の準備
 * 内部設計書 Ver.1.9「L01 admin.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：Netlify の環境変数（FIREBASE_SERVICE_ACCOUNT）から Firebase Admin SDK を1回だけ初期化し、Firestore・Auth・Storage を渡す。Admin SDK はセキュリティルールを通らないので、権限の確認は auth.js で必ず行う。
 *
 * 使われているシート：L02 auth.js、L04 gemini.js、L05 menuEngine.js、F01 createHousehold.js、F02 saveMember.js、F03 invite.js、F04 createMenu.js、F05 menuAction.js、F06 recordMeal.js、F07 saveRecipe.js、F08 community.js、F09 deleteAccount.js、F10 dailyBatch.js、F11 monthlyHealth.js、F12 adminTask.js
 * 利用するモジュール（実装するときに import する）：firebase-admin
 * 実行環境：Netlify Functions（Node.js 22・esbuild でまとめる）
 */

/**
 * @type {Firestore}
 * 初期値：getFirestore()（実装するときに入れる）
 */
let db = null;

/**
 * @type {Auth}
 * 初期値：getAuth()（実装するときに入れる）
 */
let auth = null;

/**
 * @type {Bucket}
 * 初期値：getStorage().bucket()（実装するときに入れる）
 */
let bucket = null;

// （読み込み時）：初期化（内部設計書 Ver.1.9「L01」）

export { db, auth, bucket };
// 設計書で export するもの（まだ書いていない）：FieldValue
