import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
mkdirSync('test-results', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 900, height: 520 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/inspection.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"></body>' }),
  )
  await page.goto('http://127.0.0.1:5173/inspection.html')
  const shops = await page.evaluate(async () => {
    const { initial, preferences, View } = await import('/src/devtools/benchmark.ts')
    const { rebuild } = await import('/src/core/business.ts')
    const { climate } = await import('/src/core/weather.ts')
    const { dishes } = await import('/src/core/kitchen.ts')
    const { district, shops } = await import('/src/core/district.ts')
    await import('/src/ui/style.css')
    await document.fonts.load('32px "Lilita One"')
    preferences.graphics = 'medium'
    const v = new View()
    document.body.append(v.canvas)
    const s = initial('sandbox')
    for (const id of dishes) s.kitchen.trays[id] = { count: 6, quality: 95 }
    s.minutes = 600
    s.camera = 'first'
    window.shot = async (t, scene) => {
      rebuild(s, t)
      preferences.lang = t % 2 ? 'en' : 'id'
      const cx = t === 1 ? -0.05 : -2.03
      const [x, z, yaw, pitch] =
        scene === 'display'
          ? [cx, -2.65, Math.PI, -0.18]
          : scene === 'roof'
            ? [2, 9, 0, 0.18]
            : scene === 'dining'
              ? [1.4, -3.8, -Math.PI / 2, -0.1]
              : [district[scene].x, 15.6, Math.PI, 0]
      Object.assign(s.player, { x, z, yaw, pitch })
      s.weather = climate(scene === 'dining' ? 'storm' : 'sun')
      for (let j = 0; j < 6; j++) {
        v.draw(s, 1 / 30)
        await new Promise(requestAnimationFrame)
      }
      if (v.currentTier !== t) throw Error('Stale tier')
      if (scene in district && !v.commerce.active.includes(scene)) throw Error('Missing ' + scene)
    }
    return shops
  })
  async function capture(t, scene) {
    await page.evaluate(([t, scene]) => window.shot(t, scene), [t, scene])
    await page.screenshot({ path: 'test-results/inspect-' + t + '-' + scene + '.jpg', quality: 90 })
  }
  for (let t = 1; t <= 5; t++) for (const scene of ['display', 'dining', 'roof']) await capture(t, scene)
  for (const id of shops) await capture(1, id)
  assert.deepEqual(errors, [])
  console.log('Captured five displays, dining rooms in storms, facades and all seven suppliers.')
} finally {
  await browser.close()
}
