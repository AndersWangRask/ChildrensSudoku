import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makePond } from '../src/index.js'
import { play, seeds } from './helpers.js'

test('the autoplayer clears ponds on the calm levels', () => {
  for (const d of [0, 1]) for (const s of seeds(12)) assert.equal(play(makePond(d, s), 400).state, 'won', `level ${d} seed ${s}`)
})
