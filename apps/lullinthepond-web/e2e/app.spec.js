// The page inside the iOS app: the very file the app ships, in Safari's engine,
// with a stand-in for React Native on the other end.
import { test, expect } from '@playwright/test'
import { bootScript, parseMessage } from '../../lullinthepond-mobile/bridge.js'
import { readFileSync } from 'node:fs'
import { calmPond, inside, state, watchErrors } from './helpers.js'

// Read as text: Playwright's own transpiling wraps the default export in an object.
const source = readFileSync(new URL('../../lullinthepond-mobile/game.generated.js', import.meta.url), 'utf8')
const html = JSON.parse(source.slice(source.indexOf('export default ') + 15).trim().replace(/;$/, ''))

async function open(page, saved = '', scene) {
  const errors = watchErrors(page), requests = []
  page.on('request', r => requests.push(r.url()))
  await page.route('http://localhost:4193/app', r => r.fulfill({ contentType: 'text/html', body: html }))
  await page.addInitScript('window.sent=[];window.ReactNativeWebView={postMessage:t=>sent.push(t)};' + bootScript(saved, scene))
  await page.goto('http://localhost:4193/app')
  await page.waitForFunction(() => window.sent.length)
  const sent = async type => (await page.evaluate(() => sent)).map(parseMessage).filter(m => m?.type === type)
  return { errors, requests, sent }
}

test('starts, says it is ready, and asks the network for nothing', async ({ page }) => {
  const app = await open(page)
  expect(await app.sent('ready')).toHaveLength(1)
  await expect(page.locator('#menu')).toBeVisible(); await inside(page, '#play')
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family).sort())).toEqual(['Fredoka', 'Nunito'])
  expect(app.requests.filter(u => !u.startsWith('data:'))).toEqual(['http://localhost:4193/app'])
  expect(app.errors).toEqual([])
})

test('progress comes from the app and goes back to it, not to localStorage', async ({ page }) => {
  const app = await open(page, '{"d":3,"wins":[0,0,0,7,0],"steer":1}')
  await expect(page.locator('#dd')).toContainText('7 cleared so far')
  await page.locator('#d0').tap()
  expect((await app.sent('save')).at(-1).state).toMatchObject({ d: 0, steer: 1, wins: [0, 0, 0, 7, 0] })
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

test('links go through the app (parental gate), and never navigate', async ({ page }) => {
  const app = await open(page)
  await page.locator('#famerlo a').tap()
  expect((await app.sent('open')).map(m => m.url)).toEqual(['https://famerlo.com/'])
  await page.locator('#play').tap(); await page.locator('#pause').tap(); await page.locator('#famerlo a').tap()
  expect((await state(page)).mode).toBe('pause')
  await page.locator('#home').tap(); await page.locator('#howto').tap()
  for (const l of await page.locator('#about a').all()) { await l.scrollIntoViewIfNeeded(); await l.tap() }
  expect(await app.sent('open')).toHaveLength(5)
  expect(page.url()).toBe('http://localhost:4193/app')
  expect(page.context().pages()).toHaveLength(1)
})

test('haptics on winning, and the app can pause the game', async ({ page }) => {
  const app = await open(page)
  await calmPond(page)
  await page.evaluate(() => lull.pause()); expect((await state(page)).mode).toBe('pause')
  await page.locator('#cb >> text=Carry on').tap()
  await page.evaluate(() => { lull.w.m[0].r = 10 })
  await expect(page.locator('#new')).toHaveText('Next pond')
  expect((await app.sent('haptic')).map(m => m.kind)).toContain('success')
  expect((await app.sent('save')).at(-1).state.wins).toEqual([0, 1, 0, 0, 0])
})

test('screenshot scenes', async ({ page }) => {
  for (const s of ['goal', 'play', 'night', 'frogs', 'giants', 'drift']) {
    await open(page, '', s)
    expect(await page.evaluate(() => [lull.mode, lull.w.state]), s).toEqual(['play', 'play'])
  }
})
