import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Build stamp so the running build is identifiable in-app (helps confirm a
  // deploy actually reached the browser vs. a stale service-worker cache).
  define: {
    __BUILD_ID__: JSON.stringify(
      new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC",
    ),
  },
  plugins: [
    react(),
    VitePWA({
      // 'prompt' (not 'autoUpdate'): a new build INSTALLS in the background but
      // does NOT reload the page on its own. main.jsx decides when to apply it
      // (only after the app has been backgrounded a while) so a quick app-switch
      // never reloads mid-use. autoUpdate was reloading on every tab refocus,
      // which lost the user's place every time they came back to the app.
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'Stryde',
        short_name: 'Stryde',
        description: 'Household finance tracker',
        theme_color: '#13111F',
        background_color: '#13111F',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: 'pwa-64x64.png',
            sizes: '64x64',
            type: 'image/png',
          },
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'maskable-icon-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api/],
        cleanupOutdatedCaches: true,
        // skipWaiting false: the new worker WAITS until main.jsx explicitly
        // applies it (updateServiceWorker(true)). With skipWaiting:true it would
        // activate + claim immediately, defeating the deferred-reload control.
        skipWaiting: false,
        clientsClaim: true,
      },
    }),
  ],
})
