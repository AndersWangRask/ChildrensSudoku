import { test } from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFile } from 'node:fs/promises'
import { allowedUrl, bootScript, mayLoad, parseMessage } from '../bridge.js'
import { makeGame, OUT } from '../scripts/sync-game.mjs'

const json = async f => JSON.parse(await readFile(new URL(f, import.meta.url), 'utf8'))

test('game.generated.js matches the web game (if not: npm run sync:lull)', async () => {
  assert.ok(await makeGame() === await readFile(OUT, 'utf8'), 'game.generated.js is out of date')
})

test('the bundled page is self-contained', async () => {
  const { default: html } = await import('../game.generated.js')
  assert.ok(!/<(script|link|img)[^>]+(src|href)=/i.test(html), 'loads something from outside')
  assert.ok(!/url\((?!["']?data:)/i.test(html), 'CSS loads something from outside')
  assert.match(html, /Content-Security-Policy[^>]+default-src 'none'/)
  assert.doesNotMatch(html, /serviceWorker|web-only/)
})

test('only known messages get through', () => {
  assert.deepEqual(parseMessage('{"type":"ready"}'), { type: 'ready' })
  assert.deepEqual(parseMessage('{"type":"haptic","kind":"light"}'), { type: 'haptic', kind: 'light' })
  assert.deepEqual(parseMessage('{"type":"save","state":{"d":2}}'), { type: 'save', state: { d: 2 } })
  for (const bad of ['', 'x', 'null', '1', '{}', '{"type":"haptic","kind":"constructor"}', '{"type":"save"}', '{"type":"open","url":"https://example.com"}'])
    assert.equal(parseMessage(bad), null, bad)
})

test('links may only lead to famerlo.com', () => {
  for (const ok of ['https://famerlo.com', 'https://famerlo.com/', 'https://famerlo.com/lull-in-the-pond/privacy.html']) assert.ok(allowedUrl(ok), ok)
  for (const no of ['http://famerlo.com', 'https://famerlo.com.evil.io', 'https://evil.io/famerlo.com', 'https://famerlo.com@evil.io', 'javascript:alert(1)', null]) assert.ok(!allowedUrl(no), String(no))
})

test('the page never navigates', () => {
  assert.ok(mayLoad('about:blank'))
  assert.ok(!mayLoad('https://famerlo.com'))
})

test('saved progress survives, and damage is harmless', () => {
  const boot = (t, scene) => { const c = { window: {} }; vm.runInNewContext(bootScript(t, scene), c); return JSON.parse(JSON.stringify(c.window)) }
  assert.deepEqual(boot('{"d":3,"wins":[1,2,3,4,5]}'), { __LULL_SAVED__: { d: 3, wins: [1, 2, 3, 4, 5] }, __LULL_SCENE__: null })
  for (const bad of ['', '{', 'null', undefined]) assert.deepEqual(boot(bad).__LULL_SAVED__, {})
  assert.equal(boot('{}', 'play').__LULL_SCENE__, 'play')
})

test('App Store basics in app.json, and an icon without alpha', async () => {
  const { expo } = await json('../app.json')
  assert.equal(expo.ios.bundleIdentifier, 'com.famerlo.lullinthepond')
  assert.equal(expo.ios.infoPlist.ITSAppUsesNonExemptEncryption, false)
  const png = await readFile(new URL('../assets/icon.png', import.meta.url))
  assert.equal(png.readUInt32BE(16), 1024); assert.equal(png.readUInt32BE(20), 1024)
  assert.equal(png[25], 2, 'colour type must be RGB, without alpha')
})
