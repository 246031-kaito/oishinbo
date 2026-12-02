// 書き方のまちがいを見つける設定（npm run lint）
import js from '@eslint/js';
import globals from 'globals';
import pluginVue from 'eslint-plugin-vue';

export default [
  { ignores: ['dist/', 'functions/node_modules/', 'seed/'] },
  js.configs.recommended,
  ...pluginVue.configs['flat/essential'],
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    // ひな形の間は、まだ使っていない引数・変数を warn（黄色）にする。
    // 実装がひととおり終わったら 'error' に戻す
    rules: {
      'no-unused-vars': 'warn',
      'no-unused-private-class-members': 'warn',
      'vue/multi-word-component-names': 'off',
    },
  },
];
