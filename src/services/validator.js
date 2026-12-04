/**
 * C09 validator.js — 入力チェックの共通処理（内部設計書 Ver.1.12「C09」）
 *
 * 処理概要：外部設計書の「データバリデーション」の表を、画面ごとのルール（schema）として書けるようにする。
 *
 * 使い方：
 *   const schema = {
 *     emailField: { required: '01.E01', email: '01.E02' },
 *     nameField: { required: { id: '02.E01', vars: { 項目名: '名前' } }, maxLen: { n: 20, id: '02.E05' } },
 *   };
 *   const errors = Validator.validate(form, schema);   // { emailField: '01.E02' } の形。なければ {}
 *   if (setErrors(errors)) return;                     // usePage の setErrors で項目の下に出す
 *
 * ルール（上から順に調べ、最初にひっかかったものだけ返す）：
 *   required：空でない ／ email：メールの形 ／ password：英字と数字を含む8〜64文字
 *   minLen・maxLen：{ n: 文字数, id } ／ min・max：{ n: 数, id } ／ pattern：{ re: /正規表現/, id }
 *   custom：(value, values) => メッセージID か null（例：家族で同じ名前がないか）
 *
 * ★ リーダーが作った共通部品。メンバーは中身を変えない
 */
export default class Validator {
  static #EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  static #PASSWORD = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

  /**
   * 値をチェックして、エラーの一覧を返す
   * @param {Object} values 入力の値（form）
   * @param {Object} schema ルール
   * @returns {Object} { 項目名: メッセージID（または { id, vars }） }
   */
  static validate(values, schema) {
    const errors = {};
    for (const [name, rules] of Object.entries(schema)) {
      const raw = values[name];
      const value = typeof raw === 'string' ? raw.trim() : raw;
      const empty = value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
      const error = Validator.#check(value, empty, rules, values);
      if (error) errors[name] = error;
    }
    return errors;
  }

  static #check(value, empty, rules, values) {
    if (rules.required && empty) return rules.required;
    if (empty) return null; // 空で必須でなければ、ほかのルールは調べない
    if (rules.email && !Validator.#EMAIL.test(value)) return rules.email;
    if (rules.password && !Validator.#PASSWORD.test(value)) return rules.password;
    const len = String(value).length;
    if (rules.minLen && len < rules.minLen.n) return rules.minLen;
    if (rules.maxLen && len > rules.maxLen.n) return rules.maxLen;
    if (rules.min && Number(value) < rules.min.n) return rules.min;
    if (rules.max && Number(value) > rules.max.n) return rules.max;
    if (rules.pattern && !rules.pattern.re.test(String(value))) return rules.pattern;
    if (rules.custom) return rules.custom(value, values) ?? null;
    return null;
  }
}
