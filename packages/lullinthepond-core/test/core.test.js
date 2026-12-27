import { test } from 'node:test'
import assert from 'node:assert/strict'
import { R0, LEVELS, KINDS, makePond, makeDrift, step, puff, eats, canWin, progress } from '../src/index.js'
import { DT, play, sane, seeds } from './helpers.js'

LEVELS.forEach((L, d) => {
  test(`${L.n}: every generated pond can be won, and starts fair`, () => {
    for (const s of seeds(200)) {
      const w = makePond(d, s), id = `level ${d} seed ${s} (${w.kind}/${w.goal})`
      assert.ok(canWin(w), `${id}: not winnable`)
      assert.ok(!progress(w).done, `${id}: already won`)
      assert.ok(w.m.some(q => q.k !== 'frog' && eats(w, q)), `${id}: nothing to eat`)
      assert.ok(!w.m.some(q => !eats(w, q) && Math.hypot(q.x - w.p.x, q.y - w.p.y) < q.r + w.p.r), `${id}: starts touching danger`)
      if (w.goal === 'lanterns') assert.equal(w.m.filter(q => q.lan).length, w.lan, id)
      assert.ok(sane(w), id)
    }
  })
})

test('every kind of pond can be made on every level', () => {
  for (const k of Object.keys(KINDS)) for (let d = 0; d < 5; d++) assert.equal(makePond(d, 11, k).kind, k)
})

test('rewinds are unlimited on every level', () => {
  LEVELS.forEach((L, d) => { assert.equal(L.rew, -1, L.n); assert.equal(makePond(d, 3).rew, -1, L.n) })
})

test('the same seed gives the same pond, and the same play', () => {
  const run = () => JSON.stringify(play(makePond(2, 4242), 5))
  assert.equal(run(), run())
})

test('nothing can swallow you on Drowsy, or in Endless drift', () => {
  for (const w of [makePond(0, 5), makeDrift(5)]) {
    const big = { ...w.m[0], x: w.p.x, y: w.p.y + 5, r: 120, k: 'm', vx: 0, vy: 0, ux: 0, uy: 0 }
    w.m.push(big)
    for (let i = 0; i < 60 * 30; i++) step(w, DT)
    assert.notEqual(w.state, 'dead')
    assert.ok(w.p.r > 4)
  }
})

test('a larger one swallows you on Gentle, but slowly enough to react', () => {
  const w = makePond(1, 5)
  w.m = [{ ...w.m[0], x: w.p.x + 40, y: w.p.y, r: 60, k: 'm', vx: 0, vy: 0, ux: 0, uy: 0 }]
  let t = 0
  while (w.state === 'play' && t < 60) { w.m[0].x = w.p.x + 40; w.m[0].y = w.p.y; step(w, DT); t += DT }
  assert.equal(w.state, 'dead')
  assert.ok(t > 1, `dead after ${t.toFixed(2)} s`)
})

test('a puff costs some of you, pushes you, and leaves a droplet behind', () => {
  const w = makePond(1, 9), n = w.m.length, r = w.p.r
  assert.ok(puff(w, 1, 0))
  assert.ok(w.p.r < r && w.p.vx > 0 && w.m.length === n + 1)
  assert.ok(Math.abs(w.p.r ** 2 + w.m[n].r ** 2 - r ** 2) < 1e-9, 'mass is conserved')
  assert.equal(puff(w, 0, 0), false, 'no direction, no puff')
})

test('absorbing makes you grow', () => {
  const w = makePond(0, 9)
  w.m = [{ ...w.m[0], x: w.p.x + 20, y: w.p.y, r: 8, k: 'm', age: 2 }, { ...w.m[0], x: w.p.x, y: w.p.y + 300, r: 60, k: 'm' }]
  for (let i = 0; i < 60; i++) step(w, DT)
  assert.equal(w.eaten, 1)
  assert.ok(w.p.r > R0)
})

test('a frog takes one bite and dives', () => {
  const w = makePond(2, 9), q = { ...w.m[0], x: w.p.x, y: w.p.y, r: 8, k: 'frog', age: 2, pad: 0, hop: 9, aim: 0, calm: 0, air: 0, face: 0, to: 0, next: -1, vx: 0, vy: 0, ux: 0, uy: 0 }
  w.pads = [{ x: q.x, y: q.y, r: 30 }]; w.m = [q, { ...q, k: 'm', x: w.p.x + 300, r: 60, ph: 0 }]
  step(w, DT)
  assert.ok(Math.abs(w.p.r - Math.sqrt(R0 ** 2 - 64)) < .01)
  assert.ok(q.dive > 0)
  for (let i = 0; i < 60; i++) step(w, DT)
  assert.equal(w.m.filter(m => m.k === 'frog').length, 0)
})
