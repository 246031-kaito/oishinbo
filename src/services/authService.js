/**
 * C05 authService.js — ログイン・会員の処理（内部設計書 Ver.1.12「C05」）
 *
 * 処理概要：Firebase Authentication を使ったログイン・ログアウト・アカウント作成・確認メール・
 * パスワード再設定と、Google アカウントのログイン（ポップアップ）をまとめる。
 * 画面からは Firebase を直接さわらず、このクラスを使う。
 *
 * ★ リーダーが作った共通部品。メンバーは中身を変えない
 */
import {
  setPersistence, browserLocalPersistence, browserSessionPersistence,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification,
  sendPasswordResetEmail, signOut, onAuthStateChanged,
  GoogleAuthProvider, signInWithPopup, getAdditionalUserInfo,
} from 'firebase/auth';
import { auth } from './firebaseClient.js';
import { ApiError } from './apiClient.js';

export default class AuthService {
  /** 確認メールを続けて送らないための時刻（60秒あける） */
  static #lastVerifySent = 0;

  /**
   * ログインする
   * @param {string} email
   * @param {string} password
   * @param {boolean} keep ログイン状態を保持するか
   * @returns {Promise<import('firebase/auth').User>}
   * @throws {ApiError} 01.E03（違う）・01.E04（失敗が続いた）・E99
   */
  static async login(email, password, keep) {
    // 1. keep なら閉じても残す、そうでなければタブを閉じたら消す
    await setPersistence(auth, keep ? browserLocalPersistence : browserSessionPersistence);
    try {
      // 2. ログインする
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      return user;
    } catch (e) {
      // 3. エラーコードをメッセージIDに直す
      if (e.code === 'auth/too-many-requests') throw new ApiError('01.E04');
      if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email'].includes(e.code)) {
        throw new ApiError('01.E03');
      }
      throw new ApiError('E99');
    }
  }

  /**
   * アカウントを作り、確認メールを送る
   * @throws {ApiError} 02.E03（登録済み）・02.E04（パスワードが弱い）・E99
   */
  static async signUp(email, password) {
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email, password);
      await sendEmailVerification(user);
      AuthService.#lastVerifySent = Date.now();
      return user;
    } catch (e) {
      if (e.code === 'auth/email-already-in-use') throw new ApiError('02.E03');
      if (e.code === 'auth/weak-password') throw new ApiError('02.E04');
      throw new ApiError('E99');
    }
  }

  /** ログアウトする（main.js がログイン画面に移す） */
  static async logout() {
    await signOut(auth);
  }

  /**
   * パスワード再設定メールを送る。登録がないメールアドレスでもエラーにしない（登録の有無を外に知らせないため）
   */
  static async resetPassword(email) {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (e) {
      if (e.code === 'auth/user-not-found') return;
      if (e.code === 'auth/invalid-email') throw new ApiError('01b.E01');
      throw new ApiError('E99');
    }
  }

  /**
   * 確認メールを再送する
   * @throws {ApiError} 01b.E02（60秒たっていない）
   */
  static async resendVerify() {
    if (Date.now() - AuthService.#lastVerifySent < 60000) throw new ApiError('01b.E02');
    if (!auth.currentUser) throw new ApiError('E99');
    try {
      await sendEmailVerification(auth.currentUser);
      AuthService.#lastVerifySent = Date.now();
    } catch (e) {
      // ページを読み直すと時刻は0に戻るので、Firebase の回数制限も 01b.E02 にする
      if (e.code === 'auth/too-many-requests') throw new ApiError('01b.E02');
      throw new ApiError('E99');
    }
  }

  /** Functions に送る ID トークンを取る（ログインしていなければ null） */
  static async getIdToken() {
    return auth.currentUser ? auth.currentUser.getIdToken() : null;
  }

  /** ログイン中の Firebase のユーザー（いなければ null） */
  static currentUser() {
    return auth.currentUser;
  }

  /**
   * ログイン状態の変化を監視する
   * @param {(user: import('firebase/auth').User | null) => void} callback
   * @returns {Function} 解除する関数
   */
  static onChange(callback) {
    return onAuthStateChanged(auth, callback);
  }

  /**
   * Google アカウントでログインする（ポップアップ）
   * ★ ボタンを押した処理の中で、ほかの await より先に呼ぶ（間に await があるとブラウザがポップアップを止める）
   * @returns {Promise<{ user, isNewUser: boolean } | null>} ポップアップを閉じたときは null
   * @throws {ApiError} E96
   */
  static async loginWithGoogle() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' }); // 家族で同じパソコンを使うので、毎回アカウントを選ばせる
    try {
      const result = await signInWithPopup(auth, provider);
      return { user: result.user, isNewUser: getAdditionalUserInfo(result)?.isNewUser ?? false };
    } catch (e) {
      if (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request') return null;
      throw new ApiError('E96');
    }
  }
}
