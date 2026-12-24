import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      // Registered manually in main.ts so the native (Capacitor) build can skip it.
      injectRegister: null,
      includeAssets: ['favicon.svg', 'favicon-64.png', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'Piano Memory Match',
        short_name: 'Piano Match',
        description: 'A music memory game — match pairs of notes by sight or by ear, across ten instruments.',
        lang: 'en',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'any',
        background_color: '#1f140a',
        theme_color: '#2a1a0f',
        categories: ['games', 'music', 'education'],
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        // App shell, fonts and piano samples are precached so the game opens offline.
        // The other instruments' samples (~10 MB) are cached the first time each is played.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}', 'sounds/**/*.mp3'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/assets/') && url.pathname.endsWith('.mp3'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'instrument-samples',
              expiration: { maxEntries: 400 }
            }
          }
        ]
      }
    })
  ],
  test: {
    environment: 'jsdom',
    globals: false,
    include: ['tests/**/*.test.ts']
  }
});
