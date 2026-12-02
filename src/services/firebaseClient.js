/**
 * C03 firebaseClient.js — Firebase の準備（内部設計書 Ver.1.12「C03」）
 *
 * 処理概要：.env（公開のときは GitHub の Variables）の VITE_FIREBASE_* で Firebase を初期化し、
 * Auth・Firestore・Storage を他のファイルに渡す。開発中（npm run dev）はエミュレーターにつなぐ。
 *
 * 使い方（画面から Firestore を読むとき）：
 *   import { db } from '@/services/firebaseClient.js';
 *   import { doc, getDoc } from 'firebase/firestore';
 *
 * ★ リーダーが作った共通部品。メンバーは中身を変えない（変えたいときはリーダーに相談）
 */
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';

const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

/** ログイン */
export const auth = getAuth(app);
/** データベース */
export const db = getFirestore(app);
/** 写真 */
export const storage = getStorage(app);

// 開発中（npm run dev）だけ、パソコンの中のエミュレーターにつなぐ。公開した画面（npm run build）は本番につなぐ
if (import.meta.env.DEV) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
  connectStorageEmulator(storage, '127.0.0.1', 9199);
}
