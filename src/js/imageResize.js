/**
 * C14 imageResize.js — 写真の縮小
 * 内部設計書 Ver.1.9「C14 imageResize.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：レシピ投稿（13）の料理・材料・作り方の写真を、送る前に長辺1080px・約200KB の JPEG に縮小する。通信量と Storage の容量を減らすため。
 *
 * 使われているシート：P18 recipePostPage.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

/**
 * 長辺のピクセル
 * @type {number}
 */
const MAX_LONG = 1080;

/**
 * 選べる元の大きさ
 * @type {number}
 */
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * @type {Array<string>}
 * 初期値：["image/jpeg","image/png","image/heic"]（実装するときに入れる）
 */
let TYPES = [];

/**
 * 形式と大きさを確認する
 * @param {File} file
 * @returns {string | null}
 * 処理内容詳細：内部設計書 Ver.1.9「C14 imageResize.js」
 */
function checkImage(file) {
  throw new Error('未実装：checkImage');
}

/**
 * 縮小する
 * @param {File} file
 * @returns {Promise<Blob>}
 * try - catch：DOMException → ApiError("13.E04")
 * 処理内容詳細：内部設計書 Ver.1.9「C14 imageResize.js」
 */
async function resizeImage(file) {
  throw new Error('未実装：resizeImage');
}

export { resizeImage, checkImage };
