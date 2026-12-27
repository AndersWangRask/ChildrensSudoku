import { step, puff, bot } from '../src/index.js'

export const DT = 1 / 60
export const seeds = n => Array.from({ length: n }, (_, i) => (i + 1) * 7919)
export function play(w, secs, skill) {
  let b = 0
  for (let t = 0; t < secs && w.state === 'play'; t += DT) {
    step(w, DT); w.ev.length = 0
    if ((b -= DT) < 0) { b = .22; const v = bot(w, skill); if (v) puff(w, ...v) }
  }
  return w
}
export const sane = w => [w.p, ...w.m].every(q => [q.x, q.y, q.vx, q.vy, q.r].every(Number.isFinite))
