// Vite の設定（内部設計書「システム構成」）
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  // GitHub Pages では https://246031-kaito.github.io/oishinbo/ に置くので、リポジトリ名を付ける
  base: '/oishinbo/',
  plugins: [vue()],
  // Firebase の部品が大きいので、500KB をこえた注意を出さないようにする（動きには関係ない）
  build: { chunkSizeWarningLimit: 1000 },
  resolve: {
    alias: {
      // import App from '@/App.vue' のように、src からの場所で書ける
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      // 画面とサーバーで同じ計算（K01〜K04）を使う。本体は functions/shared にある（サーバーに一緒に入れるため）
      '@shared': fileURLToPath(new URL('./functions/shared', import.meta.url)),
    },
  },
});
