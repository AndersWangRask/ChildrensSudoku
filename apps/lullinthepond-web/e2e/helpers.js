import { expect } from '@playwright/test'

/* A pond with nothing in it but one far, large one: calm water to test input in. */
export async function calmPond(page) {
  await page.evaluate(() => {
    const w = lull.makePond(1, 5, 'still')
    w.p.x = w.p.y = 0; w.R = 900
    w.m = [{ ...w.m[0], x: 700, y: 0, r: 70, k: 'm', vx: 0, vy: 0, ux: 0, uy: 0 }]
    w.goal = 'grow'; w.stones = []; w.pads = []; w.vort = []
    lull.begin(w)
  })
}
/* Touches as the browser delivers them. fingers: [[id, x, y]] */
export const finger = (page, type, id, x, y) => page.evaluate(([type, id, x, y]) => {
  const c = document.getElementById('c')
  c.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, button: type === 'pointermove' ? -1 : 0, buttons: type === 'pointerup' ? 0 : 1, clientX: x, clientY: y, bubbles: true, cancelable: true }))
}, [type, id, x, y])
export const puffs = page => page.evaluate(() => lull.w.puffs)
export const state = page => page.evaluate(() => ({ ...lull.state, mode: lull.mode }))
export const inside = async (page, sel, area = '#stage') => {
  const [b, s] = [await page.locator(sel).boundingBox(), await page.locator(area).boundingBox()]
  expect(b, sel).toBeTruthy()
  expect(b.x, `${sel} left`).toBeGreaterThanOrEqual(s.x - .5)
  expect(b.y, `${sel} top`).toBeGreaterThanOrEqual(s.y - .5)
  expect(b.x + b.width, `${sel} right`).toBeLessThanOrEqual(s.x + s.width + .5)
  expect(b.y + b.height, `${sel} bottom`).toBeLessThanOrEqual(s.y + s.height + .5)
}
export const watchErrors = page => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => m.type() === 'error' && errors.push(m.text()))
  return errors
}
