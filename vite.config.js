import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  base: '/skull-king-scorer/',
  build: {
    // Lightning CSS's minifier reads its target from build.cssTarget (not
    // css.lightningcss.targets). Without this it assumes very modern
    // browsers and rewrites media queries into the range syntax
    // `(width<=768px)`, which pre-16.4 mobile Safari silently ignores.
    cssTarget: ['safari14', 'ios14'],
  },
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Skull King - Compteur de points',
        short_name: 'Skull King',
        description: 'Compteur de points pour le jeu de société Skull King',
        lang: 'fr',
        theme_color: '#09151e',
        background_color: '#01060c',
        display: 'standalone',
        start_url: '/skull-king-scorer/',
        scope: '/skull-king-scorer/',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
    }),
  ],
})
