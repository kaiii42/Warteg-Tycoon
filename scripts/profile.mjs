import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const label = process.argv[2] || 'expanded'
const rows = []
mkdirSync('test-results', { recursive: true })
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 844, height: 390 } : { width: 960, height: 540 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    await page.route('**/profile.html', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"></body>',
      }),
    )
    await page.goto('http://127.0.0.1:5173/profile.html')
    await page.evaluate(async () => {
      const { initial, preferences } = await import('/src/core/game.ts')
      const { View } = await import('/src/engine/view.ts')
      await import('/src/ui/style.css')
      await document.fonts.load('32px "Lilita One"')
      preferences.graphics = 'low'
      const v = new View()
      document.body.append(v.canvas)
      const raf = () => new Promise((resolve) => requestAnimationFrame(resolve))
      window.bench = async (name) => {
        const s = initial('sandbox')
        const points = {
          empty: [0.15, -4.75, 0],
          busy: [1.82, -2.56, -2.04],
          street: [2.5, 1.2, Math.PI],
          shops: [-6, 7, Math.PI],
          inside: [-1, 15.7, Math.PI],
          renovated: [2.45, -0.87, -1.29],
        }
        const [x, z, yaw] = points[name]
        Object.assign(s.player, { x, z, yaw })
        if (name === 'busy') {
          for (let i = 0; i < 2; i++)
            s.business.queue.push({
              id: i + 1,
              table: i,
              stage: 'eating',
              elapsed: 0,
              order: ['nasi', 'ayam'],
              total: 17000,
              rating: 88,
            })
          s.kitchen.plates -= 2
        }
        if (name === 'renovated' && s.estate) {
          const { rebuild } = await import('/src/core/business.ts')
          rebuild(s, 5)
        }
        s.business.open = false
        const render = () => {
          for (const c of s.business.queue) c.elapsed += 1 / 30
          v.draw(s, 1 / 30)
        }
        for (let n = 0; n < 6; n++) {
          render()
          await raf()
        }
        const start = performance.now()
        let cpu = 0
        const count = 24
        for (let n = 0; n < count; n++) {
          const t = performance.now()
          render()
          cpu += performance.now() - t
          await raf()
        }
        const ms = (performance.now() - start) / count
        const { render: stats, memory } = v.renderer.info
        return {
          name,
          fps: +(1000 / ms).toFixed(1),
          ms: +ms.toFixed(1),
          submitMs: +(cpu / count).toFixed(2),
          calls: stats.calls,
          triangles: stats.triangles,
          geometries: memory.geometries,
          textures: memory.textures,
          npc: s.business.queue.length + (v.pedestrians || 0) + (v.commerce?.active.length || 0),
          heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
        }
      }
    })
    for (const scene of [
      'empty',
      'busy',
      'street',
      'shops',
      ...(label === 'baseline' ? [] : ['inside', 'renovated']),
    ]) {
      const row = { mobile, ...(await page.evaluate((scene) => window.bench(scene), scene)) }
      rows.push(row)
      console.log(JSON.stringify(row))
      if (!mobile)
        await page.screenshot({ path: 'test-results/' + label + '-' + scene + '.jpg', quality: 90 })
    }
    await page.close()
  }
  writeFileSync('test-results/' + label + '.json', JSON.stringify(rows, null, 2))
} finally {
  await browser.close()
}
