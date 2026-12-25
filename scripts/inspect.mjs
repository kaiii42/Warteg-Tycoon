import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
try {
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:5173/')
  for (const type of process.argv.slice(2)) {
    await page.evaluate(async (type) => {
      const { initial } = await import('/src/core/game.ts'),
        { save } = await import('/src/save/store.ts')
      const s = initial('sandbox')
      s.business.open = false
      if (type.includes('seat')) {
        Object.assign(s.player, { x: 1.82, z: -2.56, yaw: -2.04, pitch: -0.3 })
        s.kitchen.plates = 3
        s.business.next = 2
        s.business.queue = [
          {
            id: 1,
            stage: 'eating',
            table: 0,
            order: ['nasi', type.includes('tea') ? 'teh' : 'ayam'],
            total: type.includes('tea') ? 9000 : 17000,
            rating: 90,
            elapsed: type.includes('tea') ? 5.85 : 0.69,
          },
        ]
      } else {
        Object.assign(s.player, { x: -1.83, z: -2.7, yaw: Math.PI, pitch: -0.29 })
        for (const dish of ['nasi', 'ayam', 'telur', 'tempe', 'sambal', 'teh'])
          s.kitchen.trays[dish] = { count: 5, quality: 98 }
        if (type.includes('meal')) {
          s.kitchen.plate = { nasi: { count: 1, quality: 98 }, ayam: { count: 1, quality: 88 } }
          s.kitchen.plates--
        }
        s.business.dirty[0] = true
        s.kitchen.plates--
      }
      await save(s)
    }, type)
    await page.reload()
    await page.locator('[data-do=continue]').click()
    await page.waitForTimeout(620)
    await page.screenshot({ path: 'test-results/' + type + '.jpg', quality: 92 })
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
