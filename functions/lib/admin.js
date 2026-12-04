/**
 * L01 admin.js — Firebase Admin の準備（内部設計書 Ver.1.12「L01」）
 *
 * 処理概要：Firebase Admin SDK を1回だけ初期化し、Firestore・Auth・Storage を渡す。
 * Cloud Functions はプロジェクトの中で動くので、鍵（サービスアカウントの JSON）はいらない（initializeApp() だけでよい）。
 * エミュレーター（firebase emulators:start）では、自動で練習用の Firestore・Auth につながる。
 * Admin SDK はセキュリティルールを通らないので、権限の確認は L02 auth.js で必ず行う。
 *
 * 実行環境：Cloud Functions for Firebase（2nd gen・Node.js 22・asia-northeast1）
 * ★ リーダーが作った共通部品
 */
import { initializeApp, getApps } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { getStorage } from 'firebase-admin/storage';

if (!getApps().length) initializeApp();

/** Firestore */
const db = getFirestore();
/** Authentication */
const auth = getAuth();

/** Storage のバケット（Storage を作るまでは使わない。使うときに呼ぶ） */
function bucket() {
  return getStorage().bucket();
}

export { db, auth, bucket, FieldValue };
