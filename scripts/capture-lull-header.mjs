// App Store "Header" picture for Lull in the Pond: 3840 x 1646, PNG without transparency.
//
//   node scripts/capture-lull-header.mjs [--guide]     --guide outlines Apple's safe area
//   Then remove the alpha channel, which Apple refuses: see APP_STORE_METADATA.md
//
// Hand-placed ponds, drawn by the game itself (game.generated.js). What matters must be
// inside the safe area, 1646 x 661 in the middle: the rest is cropped on some devices.
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { webkit } from '@playwright/test'

const mobile = path.join(path.dirname(fileURLToPath(import.meta.url)), '../apps/lullinthepond-mobile')
const source = await readFile(path.join(mobile, 'game.generated.js'), 'utf8')
const html = JSON.parse(source.slice(source.indexOf('export default ') + 15).trim().replace(/;$/, ''))
const guide = process.argv.includes('--guide')

// Positions in points from the middle of the picture, which is 1920 x 823. Safe: x -411..411, y -165..165.
const small = [[-430, -330, 20], [-640, 60, 26], [-480, 250, 17], [-250, -290, 22], [150, -300, 16], [430, 285, 24], [610, 200, 18], [860, -60, 27], [-735, 170, 22], [-740, -80, 15], [80, 270, 20], [560, -30, 15]]
const frog = (x, y, face) => ({ k: 'frog', x, y, r: 21, face })
const pad = (x, y, r, ph, fl = -1) => ({ x, y, r, ph, fl })
const VERSIONS = {
  // The goal of the game in one look: small you, large crowned one
  'a-crown': { pal: 0, you: [-235, 40, 74], big: [225, 28, 124], goal: 'grow', reds: [[-600, -240, 102], [800, 330, 118], [610, -330, 60]], small: [...small, [-60, 105, 22], [-95, -70, 15], [-395, -80, 24]],
    pads: [pad(-600, 300, 74, 2.4, 1), pad(-470, 370, 50, .6), pad(770, -250, 66, 3.4)], frogs: [frog(-598, 298, -.6), frog(768, -250, 2.6)] },
  // With the name
  'b-title': { pal: 0, you: [-300, 62, 62], big: [285, 78, 82], goal: 'grow', title: true, reds: [[-610, -240, 80], [800, 300, 80], [620, -330, 66]], small: [...small, [-120, 92, 20], [-20, 60, 14], [70, 105, 24]],
    pads: [pad(-620, 290, 74, 2.4, 1), pad(-490, 365, 50, .6), pad(800, -200, 66, 3.4)], frogs: [frog(-618, 288, -.6), frog(798, -200, 2.6)] },
  // Evening: the old sleeper, and a star to catch
  'c-sleeper': { pal: 2, you: [-265, 45, 72], big: [215, 34, 120], goal: 'elder', reds: [[-600, -240, 98], [830, 310, 115]], small: [...small, [-70, 110, 22]], stars: [[-60, -88, 34]],
    pads: [pad(-610, 290, 74, 2.4, 1), pad(660, -270, 70, 3.4, 2)], frogs: [frog(-608, 288, -.6)] }
}

const out = path.join(mobile, 'store/header')
await mkdir(out, { recursive: true })
const browser = await webkit.launch()
for (const [name, v] of Object.entries(VERSIONS)) {
  const page = await browser.newPage({ viewport: { width: 1920, height: 823 }, deviceScaleFactor: 2 })
  await page.addInitScript(`window.ReactNativeWebView={postMessage(){}};
    window.requestAnimationFrame=()=>0; // nothing moves by itself
    let n=7;Math.random=()=>(n=n*16807%2147483647)/2147483647 // the same bank every time`)
  await page.route('http://app.test/', r => r.fulfill({ contentType: 'text/html', body: html }))
  await page.goto('http://app.test/')
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(({ v, guide }) => {
    for (let i = 0; i < 24; i++) lull.advance(.05) // eyes open, and a z in the air
    const w = lull.makePond(1, 5, 'still')
    const mote = ([x, y, r], more) => ({ x, y, r, k: 'm', ux: 0, uy: 0, vx: 0, vy: 0, ph: (x * 7 + y) % 6, age: 9, e: 1, ...more })
    lull.begin(w)
    // The pond's edge shows in the upper left corner only
    const R = 1330, cx = 480, cy = 250
    Object.assign(w, { R, pal: v.pal, goal: v.goal, night: false, stones: [], vort: [], shoals: [], t: 1, state: 'play' })
    Object.assign(w.p, { x: v.you[0] - cx, y: v.you[1] - cy, r: v.you[2], vx: 14, vy: -2 })
    const put = q => ({ ...q, x: q.x - cx, y: q.y - cy })
    w.m = [mote(v.big, v.goal === 'elder' ? { elder: 1 } : {}), ...v.reds.map(q => mote(q)), ...v.small.map(q => mote(q)), ...(v.stars || []).map(q => mote(q, { lan: 1 })),
      ...v.frogs.map(f => ({ ...mote([f.x, f.y, f.r]), ...f }))].map(put)
    w.pads = v.pads.map(put)
    document.head.insertAdjacentHTML('beforeend', '<style>#hud,#menu,#card,#about,#famerlo{display:none!important}</style>')
    if (v.title) document.body.insertAdjacentHTML('beforeend', '<div style="position:absolute;left:0;right:0;top:calc(50% - 168px);text-align:center;font:600 104px/1 Fredoka;color:#f3fbf6;text-shadow:0 3px 22px #0a3440b0,0 2px 4px #0a344080">Lull in the Pond</div>')
    if (guide) document.body.insertAdjacentHTML('beforeend', '<div style="position:absolute;left:548.5px;top:246.5px;width:823px;height:330.5px;outline:3px dashed #fff"></div>')
    Object.assign(lull.cam, { x: -cx, y: -cy, z: 1 })
    lull.draw(0)
  }, { v, guide })
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(out, name + (guide ? '-guide' : '') + '.png') })
  await page.close()
}
await browser.close()
