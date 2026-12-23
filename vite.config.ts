import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

const BACKGROUND = '#101317'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // A new version waits until the app activates it; see `useAppUpdate`.
      registerType: 'prompt',
      manifest: {
        id: '/',
        name: 'Wortweg',
        short_name: 'Wortweg',
        description: 'Almanca kelimeleri aralıklı tekrarla öğren',
        lang: 'tr',
        display: 'standalone',
        background_color: BACKGROUND,
        theme_color: BACKGROUND,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Sign-in pages come from the network, not from the cached app.
        navigateFallbackDenylist: [/^\/__\//],
        // Turkish and German need only the Latin fonts.
        globPatterns: ['**/*.{html,js,css,svg}', '**/*-latin-{wght,ext-wght}-*.woff2'],
      },
    }),
  ],
  build: {
    // The vocabulary is part of the bundle, because the app needs all of it offline.
    chunkSizeWarningLimit: 1200,
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/setupTests.ts',
  },
})
