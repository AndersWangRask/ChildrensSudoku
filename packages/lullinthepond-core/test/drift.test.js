import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeDrift } from '../src/index.js'
import { play, sane } from './helpers.js'

test('ten minutes of Endless drift stay stable and bounded', () => {
  const w = makeDrift(3)
  play(w, 600)
  assert.equal(w.state, 'play')
  assert.ok(sane(w) && w.p.r <= 70 && w.m.length <= 280, `r ${w.p.r}, ${w.m.length} others`)
  assert.ok(w.opened > 0, 'the pond opened up')
})
