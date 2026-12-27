import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const BASE = '/lull-in-the-pond/'

// `vite build` makes the website. `--mode native` makes the page that the iOS
// app bundles: no service worker, and fonts inlined, so that
// apps/lullinthepond-mobile/scripts/sync-game.mjs can fold it into one file.
export default defineConfig(({ mode }) => {
  const native = mode === 'native'
  return {
    base: native ? './' : BASE,
    publicDir: native ? false : 'public',
    build: native
      ? { outDir: 'dist-native', assetsInlineLimit: 1e8, modulePreload: false }
      : { outDir: 'dist' },
    plugins: native ? [] : [
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: 'Lull in the Pond',
          short_name: 'Lull',
          description: 'A calm game of drifting and growing in a pond',
          theme_color: '#0a3440',
          background_color: '#0a3440',
          display: 'standalone',
          scope: BASE,
          start_url: BASE,
          icons: [
            { src: BASE + 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: BASE + 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            { src: BASE + 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
          ]
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          globIgnores: ['og-image.png'],
          // privacy.html and support.html are pages of their own
          navigateFallbackDenylist: [/\/(privacy|support)(\.html)?$/]
        }
      })
    ],
    server: { host: '0.0.0.0', port: 5193, strictPort: false, open: false }
  }
})
