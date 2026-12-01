/**
 * C09 validator.js — 入力チェックの共通処理
 * 内部設計書 Ver.1.9「C09 validator.js」のひな形。中身はシートの「処理内容詳細」を見て書く。
 *
 * 処理概要：外部設計書の「データバリデーション」の表を、画面ごとのルール（schema）として書けるようにする共通の入力チェック。エラーは項目の下に赤い文字で出す。
 *
 * 使うシート：C10 messages.js
 * 使われているシート：P01 loginPage.js、P03 signUpPage.js、P04 memberEditPage.js、P06 joinFamilyPage.js、P18 recipePostPage.js
 * 利用するモジュール（実装するときに import する）：messages.js
 * 実行環境：ブラウザ（ES Modules・Vite でビルド）
 */

export default class Validator {
  /**
   * @type {RegExp}
   * 初期値：/^[^\s@]+@[^\s@]+\.[^\s@]+$/
   * readonly（書きかえない）
   */
  static #EMAIL;

  /**
   * 英字と数字を含む8〜64文字
   * @type {RegExp}
   * 初期値：/^(?=.*[A-Za-z])(?=.*\d).{8,64}$/
   * readonly（書きかえない）
   */
  static #PASSWORD;

  /**
   * 値をチェックして、エラーの一覧を返す
   * @param {Object} values
   * @param {Object} schema
   * @returns {Object}
   * 処理内容詳細：内部設計書 Ver.1.9「C09 validator.js」
   */
  static validate(values, schema) {
    throw new Error('未実装：Validator.validate');
  }

  /**
   * エラーを項目の下に出す
   * @param {HTMLElement} form
   * @param {Object} errors
   * 処理内容詳細：内部設計書 Ver.1.9「C09 validator.js」
   */
  static showErrors(form, errors) {
    throw new Error('未実装：Validator.showErrors');
  }

  /**
   * フォームの値を取り出す
   * @param {HTMLFormElement} form
   * @returns {Object}
   * 処理内容詳細：内部設計書 Ver.1.9「C09 validator.js」
   */
  static formValues(form) {
    throw new Error('未実装：Validator.formValues');
  }
}
