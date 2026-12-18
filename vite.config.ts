import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/wizard-timer/',
  plugins: [
    vue(),
    VitePWA({
      // 新しいバージョンをデプロイしたら、次回起動時に自動で差し替える
      registerType: 'autoUpdate',
      // main.ts で registerSW() を呼ぶので、自動挿入の registerSW.js は使わない
      injectRegister: false,
      includeAssets: ['favicon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'WIZARD TIMER',
        short_name: 'WIZARD TIMER',
        description: '周回タイム計測に特化したストップウォッチ／ラップ計測アプリ',
        lang: 'ja',
        theme_color: '#4338ca',
        background_color: '#4338ca',
        display: 'standalone',
        orientation: 'any',
        start_url: '/wizard-timer/',
        scope: '/wizard-timer/',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 新しいバージョンを取得したら待機させずにすぐ切り替える(main.ts の registerSW が切り替わりを検知して再読み込みする)。
        // injectRegister: false にしているとプラグインがこの2つを自動で付けないため、明示する。
        // 付けないと新しいバージョンは「待機中」のまま、アプリの画面をすべて閉じるまで切り替わらない
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        runtimeCaching: [
          // Google Fonts もキャッシュしてオフラインでも同じ見た目にする
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-stylesheets' },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
