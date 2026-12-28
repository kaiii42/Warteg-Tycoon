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
      const { initial, preferences, View } = await import('/src/devtools/benchmark.ts')
      await import('/src/ui/style.css')
      await document.fonts.load('32px "Lilita One"')
      preferences.graphics = 'low'
      preferences.dynamic = false
      const v = new View()
      if (v.config.preset !== 'low' || v.config.shadows !== 0) throw Error('Inconsistent preset')
      const { gpuTimer } = await import('/src/devtools/gpu.ts')
      const gpu = gpuTimer(v.renderer.getContext())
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
          facade: [2.5, 8, 0],
          walk: [-4, 6, Math.PI],
          feast: [2.45, -0.87, -1.29],
          dusk: [2.5, 8, 0],
          housing: [-12, -10, 0],
          neighborhood: [-12, -14, 0],
          shadows: [-12, -14, 0],
          rain: [2.5, 1.2, Math.PI],
          night: [2.5, 1.2, Math.PI],
          storm: [-6, 7, Math.PI],
          renovated: [2.45, -0.87, -1.29],
        }
        const [x, z, yaw] = points[name]
        Object.assign(s.player, { x, z, yaw })
        if (name === 'neighborhood' || name === 'shadows') {
          preferences.graphics = 'high'
          preferences.overrides = { shadows: name === 'shadows' ? 2048 : 0 }
          v.configure()
          s.minutes = 840
        }
        if (name === 'walk') s.minutes = 810
        if (name === 'dusk') s.minutes = 1080
        if (name === 'rain') s.day = 3
        if (name === 'night' || name === 'storm') s.minutes = 1250
        if (name === 'storm') s.day = 5
        if (s.weather) {
          const { climate } = await import('/src/core/weather.ts')
          s.weather = climate(name === 'storm' ? 'storm' : name === 'rain' ? 'rain' : 'sun')
        }
        if (name === 'busy' || name === 'feast') {
          for (let i = 0; i < (name === 'feast' ? 16 : 2); i++)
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
        if (name === 'renovated' || name === 'feast') {
          const { rebuild } = await import('/src/core/business.ts')
          rebuild(s, 5)
          if (name === 'feast') s.kitchen.plates -= 16
        }
        s.business.open = false
        const render = () => {
          for (const c of s.business.queue) c.elapsed += 1 / 30
          if (['walk', 'neighborhood', 'shadows'].includes(name)) s.minutes += 0.8 / 30
          v.draw(s, 1 / 30)
        }
        for (let n = 0; n < 6; n++) {
          render()
          await raf()
        }
        const start = performance.now()
        let cpu = 0,
          animation = 0,
          weather = 0
        const times = []
        const count = 120,
          intervals = []
        let last = start
        for (let n = 0; n < count; n++) {
          const t = performance.now()
          render()
          cpu += performance.now() - t
          animation += v.metrics.animationMs
          weather += v.metrics.weatherMs
          await raf()
          const end = performance.now()
          intervals.push(end - last)
          last = end
        }
        const ms = (performance.now() - start) / count
        // Keep GPU queries outside the timing window, including on slower mobile GPUs.
        for (let n = 0; n < 9; n++) {
          gpu.begin()
          render()
          gpu.end()
          if (n && gpu.ms !== undefined) times.push(gpu.ms)
          await raf()
        }
        const { render: stats, memory } = v.renderer.info
        const mats = new Set(),
          maps = new Set()
        v.scene.traverseVisible((o) => {
          if (!o.material) return
          mats.add(o.material)
          if (o.material.map) maps.add(o.material.map)
        })
        const measure = (fn) => {
          const start = performance.now()
          for (let i = 0; i < 250; i++) fn()
          return +((performance.now() - start) / 250).toFixed(4)
        }
        const { clear } = await import('/src/world/layout.ts')
        const { tickBusiness } = await import('/src/core/business.ts')
        const probe = structuredClone(s)
        const collisionMs = measure(() =>
          clear(s.player.x, s.player.z, 0.29, 0, s.estate.tier, s.minutes),
        )
        const aimMs = measure(() => v.aimed(s))
        const aiMs = measure(() => tickBusiness(probe, 1 / 60))
        return {
          name,
          fps: +(1000 / ms).toFixed(1),
          ms: +ms.toFixed(1),
          submitMs: +(cpu / count).toFixed(2),
          low: +(1000 / intervals.sort((a, b) => b - a)[Math.ceil(count * 0.01) - 1]).toFixed(1),
          peak: +intervals[0].toFixed(1),
          calls: stats.calls,
          triangles: stats.triangles,
          geometries: memory.geometries,
          textures: memory.textures,
          npc: s.business.queue.length + (v.pedestrians || 0) + (v.commerce?.active.length || 0),
          animated: v.crowd.counts.reduce((a, b) => a + b, 0),
          simulated: v.metrics.simulated,
          shadowMap: v.config.shadows,
          particles: v.rainCount,
          animationMs: +(animation / count).toFixed(3),
          weatherMs: +(weather / count).toFixed(3),
          materials: mats.size,
          texturePixels: [...maps].reduce((n, t) => n + t.image.width * t.image.height, 0),
          collisionMs,
          aimMs,
          aiMs,
          gpuMs: times.length ? +(times.reduce((a, b) => a + b, 0) / times.length).toFixed(2) : null,
          heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
        }
      }
    })
    const trace = await page.context().newCDPSession(page)
    const gc = []
    trace.on('Tracing.dataCollected', ({ value }) => {
      for (const entry of value)
        if (/^(MinorGC|MajorGC)$/.test(entry.name) && entry.dur) gc.push(entry.dur / 1000)
    })
    for (const scene of [
      'empty',
      'busy',
      'street',
      'shops',
      'walk',
      'feast',
      'dusk',
      'housing',
      'facade',
      'rain',
      'night',
      'storm',
      ...(label === 'baseline' ? [] : ['inside', 'renovated']),
      ...(label === 'release' ? ['neighborhood', 'shadows'] : []),
    ]) {
      if (scene === 'neighborhood')
        await trace.send('Tracing.start', {
          categories: 'devtools.timeline,v8',
          transferMode: 'ReportEvents',
        })
      const row = { mobile, ...(await page.evaluate((scene) => window.bench(scene), scene)) }
      rows.push(row)
      console.log(JSON.stringify(row))
      if (!mobile)
        await page.screenshot({ path: 'test-results/' + label + '-' + scene + '.jpg', quality: 90 })
    }
    if (label === 'release') {
      const done = new Promise((resolve) => trace.once('Tracing.tracingComplete', resolve))
      await trace.send('Tracing.end')
      await done
      rows.at(-1).pairGC = {
        events: gc.length,
        ms: +gc.reduce((a, b) => a + b, 0).toFixed(2),
        peak: Math.max(0, ...gc),
      }
    }
    await page.close()
  }
  writeFileSync('test-results/' + label + '.json', JSON.stringify(rows, null, 2))
} finally {
  await browser.close()
}
