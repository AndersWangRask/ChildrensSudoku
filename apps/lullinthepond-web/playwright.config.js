import { defineConfig } from '@playwright/test'

// Runs against the built site (vite preview), so run through `npm run test:e2e`.
// WebKit is Safari's engine, and the one the iOS app uses.
const phone = (width, height, browserName = 'webkit') => ({ browserName, viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })
const web = /game\.spec\.js/

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : '50%',
  timeout: 30_000,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4193/lull-in-the-pond/', serviceWorkers: 'block' },
  webServer: { command: 'npx vite build && npx vite preview --port 4193 --strictPort', port: 4193, reuseExistingServer: false },
  projects: [
    { name: 'desktop-chrome', testMatch: [web, /offline\.spec\.js/], use: { browserName: 'chromium', viewport: { width: 1280, height: 800 } } },
    { name: 'desktop-safari', testMatch: web, use: { browserName: 'webkit', viewport: { width: 1280, height: 800 } } },
    { name: 'small-iphone', testMatch: web, use: phone(320, 568) },
    { name: 'iphone', testMatch: web, use: phone(402, 874) },
    { name: 'iphone-landscape', testMatch: web, use: phone(844, 390) },
    { name: 'ipad', testMatch: web, use: phone(1032, 1376) },
    { name: 'android', testMatch: web, use: phone(412, 915, 'chromium') },
    { name: 'ios-app-page', testMatch: /app\.spec\.js/, use: phone(402, 874) }
  ]
})
