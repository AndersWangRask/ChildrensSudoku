// App Store screenshots for Lull in the Pond, at the sizes Apple asks for.
//
//   node scripts/capture-lull-screenshots.mjs
//
// It draws the exact page the app ships (game.generated.js) in WebKit, the engine
// the app uses, at the size and pixel density of the device. Run `npm run sync:lull` first.
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { webkit } from '@playwright/test'

const mobile = path.join(path.dirname(fileURLToPath(import.meta.url)), '../apps/lullinthepond-mobile')
const source = await readFile(path.join(mobile, 'game.generated.js'), 'utf8')
const html = JSON.parse(source.slice(source.indexOf('export default ') + 15).trim().replace(/;$/, ''))
// Room for the Dynamic Island and the home indicator, as on the device.
const DEVICES = [
  { name: 'iphone-6.9', width: 440, height: 956, scale: 3, top: 62, bottom: 34 }, // 1320 x 2868
  { name: 'iphone-6.5', width: 428, height: 926, scale: 3, top: 47, bottom: 34 }, // 1284 x 2778
  { name: 'iphone-6.3', width: 402, height: 874, scale: 3, top: 62, bottom: 34 }, // 1206 x 2622
  { name: 'ipad-13', width: 1032, height: 1376, scale: 2, top: 24, bottom: 20 } // 2064 x 2752
]
const SCENES = ['goal', 'play', 'night', 'frogs', 'giants', 'menu']

// Only some of them: node scripts/capture-lull-screenshots.mjs iphone-6.5
const only = process.argv.slice(2)
const browser = await webkit.launch()
for (const d of DEVICES.filter(d => !only.length || only.includes(d.name))) {
  const dir = path.join(mobile, 'store/screenshots', d.name)
  await mkdir(dir, { recursive: true })
  await Promise.all(SCENES.map(async (scene, i) => {
    const page = await browser.newPage({ viewport: { width: d.width, height: d.height }, deviceScaleFactor: d.scale, isMobile: true, hasTouch: true })
    await page.addInitScript(`window.ReactNativeWebView={postMessage(){}};window.__LULL_SCENE__=${JSON.stringify(scene)}`)
    const body = html.replaceAll('env(safe-area-inset-top,0px)', `${d.top}px`).replaceAll('env(safe-area-inset-bottom,0px)', `${d.bottom}px`)
    await page.route('http://app.test/', r => r.fulfill({ contentType: 'text/html', body }))
    await page.goto('http://app.test/')
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(1500)
    await page.screenshot({ path: path.join(dir, `${i + 1}-${scene}.jpg`), type: 'jpeg', quality: 95 }) // Apple rejects an alpha channel, which PNG would have
    await page.close()
  }))
}
await browser.close()
