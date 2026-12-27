import { test, expect } from '@playwright/test'

test.use({ serviceWorkers: 'allow' })

test('the website plays offline after the first visit', async ({ page, context }) => {
  await page.goto('./')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await expect.poll(() => page.evaluate(async () => (await Promise.all((await caches.keys()).map(async k => (await (await caches.open(k)).keys()).length))).reduce((a, b) => a + b, 0))).toBeGreaterThan(5)
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await page.locator('#play').click()
  await expect(page.locator('#hud')).toBeVisible()
  expect(await page.evaluate(() => document.fonts.check('16px Fredoka'))).toBe(true)
})

test('privacy and support pages exist and give a way to reach us', async ({ page }) => {
  for (const p of ['privacy.html', 'support.html']) {
    expect((await page.goto(p)).status()).toBe(200)
    await expect(page.locator('body')).toContainText('Lull in the Pond')
    await expect(page.locator('a[href="mailto:service@famerlo.com"]')).toBeVisible()
    await expect(page.locator('body')).not.toContainText('Sudoku')
  }
})
