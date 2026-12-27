import { test, expect } from '@playwright/test'
import { calmPond, finger, inside, puffs, state, watchErrors } from './helpers.js'

let errors, press
test.beforeEach(async ({ page, hasTouch }) => {
  errors = watchErrors(page)
  press = sel => hasTouch ? page.locator(sel).tap() : page.locator(sel).click()
  await page.goto('./')
  await expect(page.locator('#menu')).toBeVisible()
})
test.afterEach(() => expect(errors).toEqual([]))

test('start screen: Play in view, nothing cut off, right wording', async ({ page, hasTouch }) => {
  for (const s of ['#menu', '#play', '#drift', '#st1']) await inside(page, s)
  await expect(page.locator('#menu .keys.by-touch')).toBeVisible({ visible: !!hasTouch })
  await expect(page.locator('#menu .keys.by-mouse')).toBeVisible({ visible: !hasTouch })
  const overflow = await page.locator('button:visible').evaluateAll(b => b.filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent))
  expect(overflow, 'button text that does not fit').toEqual([])
})

test('the Famerlo footer is always there, static, and never over the pond', async ({ page }) => {
  const check = async () => {
    await expect(page.locator('#famerlo')).toContainText('Famerlo - Family life, organized!')
    const [f, c, v] = [await page.locator('#famerlo').boundingBox(), await page.locator('#c').boundingBox(), page.viewportSize()]
    expect(f.y).toBeGreaterThanOrEqual(c.y + c.height - 1)
    expect(f.y + f.height).toBeLessThanOrEqual(v.height + 1)
    expect(await page.locator('#famerlo').evaluate(e => e.getAnimations({ subtree: true }).length)).toBe(0)
  }
  await check(); await press('#play'); await check()
  await expect(page.locator('#famerlo a')).toHaveAttribute('href', 'https://famerlo.com')
  await expect(page.locator('#famerlo a')).toHaveAttribute('rel', /noopener/)
})

test('controls fit, do not overlap, and are large enough for a finger', async ({ page }) => {
  await press('#play')
  for (const s of ['#goal', '#tr', '#bl', '#say']) await inside(page, s)
  const boxes = await page.evaluate(() => ['goal', 'tr', 'bl'].map(i => document.getElementById(i).getBoundingClientRect().toJSON()))
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
    const [a, b] = [boxes[i], boxes[j]]
    expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, `${i} and ${j} overlap`).toBe(true)
  }
  for (const b of await page.locator('#hud button:visible').all()) {
    const r = await b.boundingBox()
    expect(r.width).toBeGreaterThanOrEqual(43.5); expect(r.height).toBeGreaterThanOrEqual(43.5)
  }
})

test('the pond is really drawn, and still is after turning the device', async ({ page }) => {
  await press('#play')
  const colours = () => page.evaluate(() => {
    const c = document.getElementById('c'), g = c.getContext('2d'), s = new Set()
    for (let i = 1; i < 20; i++) for (let j = 1; j < 20; j++) { const d = g.getImageData(c.width * i / 20 | 0, c.height * j / 20 | 0, 1, 1).data; if (d[3] !== 255) return 0; s.add(d.join()) }
    return s.size
  })
  expect(await colours()).toBeGreaterThan(20)
  const { width, height } = page.viewportSize()
  await page.setViewportSize({ width: height, height: width })
  await expect.poll(async () => (await state(page)).W).toBe(height)
  expect(await colours()).toBeGreaterThan(20)
  await inside(page, '#bl'); await inside(page, '#tr')
})

test('a tap or click puffs once, towards it', async ({ page, hasTouch }) => {
  await calmPond(page)
  const { W, H } = await state(page)
  if (hasTouch) await page.touchscreen.tap(W * .8, H / 2); else await page.mouse.click(W * .8, H / 2)
  await expect.poll(() => puffs(page)).toBe(1)
  await page.waitForTimeout(250)
  expect(await puffs(page)).toBe(1)
  expect(await page.evaluate(() => lull.w.p.vx)).toBeGreaterThan(3)
})

test('push away steers the other way', async ({ page, hasTouch }) => {
  await press('#st1'); await calmPond(page)
  const { W, H } = await state(page)
  if (hasTouch) await page.touchscreen.tap(W * .8, H / 2); else await page.mouse.click(W * .8, H / 2)
  await expect.poll(() => page.evaluate(() => lull.w.p.vx)).toBeLessThan(-3)
})

test('two fingers: slow time and zoom, and cost nothing', async ({ page, hasTouch }) => {
  test.skip(!hasTouch)
  await calmPond(page)
  await finger(page, 'pointerdown', 1, 100, 200); await finger(page, 'pointerdown', 2, 200, 200)
  expect(await state(page)).toMatchObject({ slow: true, down: false })
  await finger(page, 'pointermove', 2, 300, 200)
  expect((await state(page)).userZoom).toBeCloseTo(2, 1)
  await finger(page, 'pointerup', 2, 300, 200)
  await finger(page, 'pointermove', 1, 120, 260); await page.waitForTimeout(200)
  await finger(page, 'pointerup', 1, 120, 260)
  expect(await state(page)).toMatchObject({ slow: false, down: false })
  expect(await puffs(page)).toBe(0)
  await finger(page, 'pointerdown', 1, 100, 200); await finger(page, 'pointerup', 1, 100, 200)
  expect(await puffs(page), 'one finger works again').toBe(1)
})

test('holding keeps puffing, and a cancelled touch stops it', async ({ page, hasTouch }) => {
  await calmPond(page)
  if (hasTouch) await finger(page, 'pointerdown', 1, 150, 150); else { await page.mouse.move(150, 150); await page.mouse.down() }
  await expect.poll(() => puffs(page)).toBeGreaterThan(2)
  if (hasTouch) await finger(page, 'pointercancel', 1, 150, 150); else await page.mouse.up()
  const n = await puffs(page); await page.waitForTimeout(400)
  expect(await puffs(page)).toBe(n)
})

test('mouse and keyboard still work as before', async ({ page, hasTouch }) => {
  test.skip(!!hasTouch)
  await calmPond(page)
  await page.mouse.move(600, 300); await page.mouse.down({ button: 'right' })
  expect((await state(page)).slow).toBe(true)
  await page.mouse.up({ button: 'right' }); expect((await state(page)).slow).toBe(false)
  await page.keyboard.down(' '); expect((await state(page)).slow).toBe(true)
  await page.keyboard.up(' '); expect((await state(page)).slow).toBe(false)
  await page.mouse.wheel(0, -500); await expect.poll(async () => (await state(page)).userZoom).toBeGreaterThan(1.3)
  await page.keyboard.press('3'); expect((await state(page)).speed).toBe(2)
  await page.keyboard.press('m'); await expect(page.locator('#sndt')).toHaveText('Sound off')
  await page.keyboard.press('Escape'); await expect(page.locator('#card')).toContainText('Paused')
  await page.keyboard.press('Escape'); expect((await state(page)).mode).toBe('play')
})

test('pause, How to play with About Famerlo, and back', async ({ page }) => {
  await press('#play'); await press('#pause')
  await expect(page.locator('#card')).toContainText('Paused'); await inside(page, '#card')
  await press('#cb >> text=How to play')
  await inside(page, '#about'); await inside(page, '#aboutx')
  await expect(page.locator('#about')).toContainText('AI-powered family assistant that helps busy parents')
  await page.locator('#about a[href="https://famerlo.com"]').scrollIntoViewIfNeeded()
  await inside(page, '#about a[href="https://famerlo.com"]', '#about .prose')
  await press('#aboutx'); await expect(page.locator('#about')).toBeHidden()
  await press('#cb >> text=Carry on'); expect((await state(page)).mode).toBe('play')
  await press('#pause'); await press('#cb >> text=Start screen'); await expect(page.locator('#menu')).toBeVisible()
})

test('swallowed: the card ignores a stray tap, then Rewind brings you back', async ({ page }) => {
  await calmPond(page)
  await page.evaluate(() => { lull.w.p.r = 0; lull.w.state = 'dead' })
  await page.waitForFunction(() => lull.mode === 'end', null, { timeout: 20_000 })
  const mode = await page.evaluate(() => { document.querySelector('#cb button').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 })); return lull.mode })
  expect(mode, 'tap in the first moment').toBe('end')
  await expect(page.locator('#card')).toContainText('Swallowed'); await inside(page, '#card')
  await page.waitForTimeout(500); await press('#cb >> text=Rewind')
  expect(await page.evaluate(() => [lull.mode, lull.w.state, lull.w.p.r > 10])).toEqual(['play', 'play', true])
})

test('Fierce: Rewind stays available however often it is used', async ({ page }) => {
  await page.evaluate(() => lull.begin(lull.makePond(4, 5)))
  for (let i = 0; i < 5; i++) {
    await expect(page.locator('#rew')).toBeVisible(); await expect(page.locator('#rew')).toHaveText('Rewind')
    await press('#rew')
    await expect(page.locator('#say')).toContainText('Rewound a few seconds')
  }
})

test('winning counts, is remembered, and leads to the next pond', async ({ page }) => {
  await calmPond(page)
  await page.evaluate(() => { lull.w.m[0].r = 10 })
  // An iPad has 5.7 million pixels, and test browsers draw them without a GPU: allow time.
  await expect(page.locator('#cd')).toBeVisible({ timeout: 20_000 }); await inside(page, '#card')
  await expect(page.locator('#cdd')).toContainText('1 cleared so far')
  await page.reload(); await expect(page.locator('#dd')).toContainText('1 cleared so far')
})

test('a whole pond, played to the end through the real page', async ({ page }) => {
  await page.evaluate(() => lull.begin(lull.makePond(0, 2024)))
  const end = await page.evaluate(async () => {
    const bot = w => { let t = null, b = 0; for (const q of w.m) if (q.r < w.p.r) { const s = q.r * q.r / (Math.hypot(q.x - w.p.x, q.y - w.p.y) + 60); if (s > b) { b = s; t = q } } return t }
    const c = document.getElementById('c')
    // Aim at food through the real pointer events, and let the real loop code advance time faster.
    for (let i = 0; i < 15000 && lull.mode === 'play'; i++) {
      if (i % 5 === 0 && lull.w.state === 'play') {
        const t = bot(lull.w), p = lull.w.p, z = lull.cam.z
        if (t) {
          const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy), toward = (p.vx * dx + p.vy * dy) / d
          if (toward < 45) {
            const x = (p.x + dx / d * 40 - lull.cam.x) * z + lull.state.W / 2, y = (p.y + dy / d * 40 - lull.cam.y) * z + lull.state.H / 2
            for (const type of ['pointerdown', 'pointerup']) c.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, clientX: x, clientY: y, bubbles: true }))
          }
        }
      }
      lull.advance(1 / 30)
      if (i % 300 === 0) await new Promise(r => setTimeout(r))
    }
    return [lull.mode, lull.w.state]
  })
  expect(end).toEqual(['end', 'won'])
  await expect(page.locator('#cb')).toContainText('Next pond')
})

test('Endless drift starts and has no goal', async ({ page }) => {
  await press('#drift')
  await expect(page.locator('#gt')).toHaveText('Endless drift'); await expect(page.locator('#bar')).toBeHidden()
})

test('damaged saved data does not stop the game', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('lull', '{"d":99,"wins":"x","snd":null}'))
  await page.reload()
  await expect(page.locator('#d1')).toHaveAttribute('aria-pressed', 'true')
  await press('#play'); expect((await state(page)).mode).toBe('play')
})

test('nothing is requested from anyone else', async ({ page, baseURL }) => {
  const seen = []
  page.on('request', r => seen.push(r.url()))
  await page.reload(); await press('#play'); await page.waitForTimeout(300)
  expect(seen.filter(u => !u.startsWith(new URL(baseURL).origin) && !/^(data|blob):/.test(u))).toEqual([])
})
