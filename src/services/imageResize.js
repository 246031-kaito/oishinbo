/**
 * C14 imageResize.js — 写真の縮小（内部設計書 Ver.1.12「C14」）
 *
 * 処理概要：レシピ投稿の料理・材料・作り方の写真を、送る前に長辺1080px・約200KB の JPEG に縮小する。
 *
 * 使い方：
 *   const error = checkImage(file);           // 対象外なら '11.E04'、よければ null
 *   if (error) { showError(error); return; }
 *   const blob = await resizeImage(file);      // 縮小した JPEG
 *
 * ★ リーダーが作った共通部品。メンバーは中身を変えない
 */
import { ApiError } from './apiClient.js';

/** 長辺のピクセル */
const MAX_LONG = 1080;
/** 選べる写真の大きさ（10MB） */
const MAX_BYTES = 10 * 1024 * 1024;
/** 選べる形式 */
const TYPES = ['image/jpeg', 'image/png', 'image/heic', 'image/heif'];
/** file.type が空のときに使う、拡張子と形式の対応 */
const TYPE_OF_EXT = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic', heif: 'image/heif' };
/** 目安の大きさ（200KB） */
const TARGET_BYTES = 200 * 1024;

/**
 * 写真を確かめる
 * @param {File} file
 * @returns {string|null} 対象外ならメッセージ ID（11.E04）
 */
function checkImage(file) {
  if (!file || file.size > MAX_BYTES) return '11.E04';
  // Windows などでは HEIC の file.type が空になるので、そのときは拡張子で見る
  const type = file.type || TYPE_OF_EXT[String(file.name ?? '').split('.').pop().toLowerCase()] || '';
  if (!TYPES.includes(type)) return '11.E04';
  return null;
}

/**
 * 写真を縮小する
 * @param {File} file
 * @returns {Promise<Blob>} JPEG
 * @throws {ApiError} 11.E04（読めない形式。HEIC を読めないブラウザがある）
 */
async function resizeImage(file) {
  // 1. 読み込む
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ApiError('11.E04');
  }
  // 2. 長辺が MAX_LONG になるように canvas に描く（小さい写真は大きくしない）
  const scale = Math.min(1, MAX_LONG / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  // 3. JPEG にする。200KB を超えたら品質を 0.1 ずつ下げる（最低 0.5）
  let quality = 0.8;
  let blob = await toBlob(canvas, quality);
  while (blob.size > TARGET_BYTES && quality > 0.5) {
    quality = Math.round((quality - 0.1) * 10) / 10;
    blob = await toBlob(canvas, quality);
  }
  return blob;
}

/**
 * canvas を JPEG にする（作れなかったときは 11.E04。メモリが足りないときなどに null が返る）
 * @param {HTMLCanvasElement} canvas
 * @param {number} quality
 * @returns {Promise<Blob>}
 */
function toBlob(canvas, quality) {
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new ApiError('11.E04'))), 'image/jpeg', quality));
}

export { resizeImage, checkImage };
