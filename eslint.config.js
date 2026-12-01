import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/', '.netlify/'] },
  js.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    // ひな形の間は、まだ使っていない引数・変数を warn（黄色）にする。
    // 実装がひととおり終わったら、2行とも 'error' に戻す
    rules: {
      'no-unused-vars': 'warn',
      'no-unused-private-class-members': 'warn',
    },
  },
];
