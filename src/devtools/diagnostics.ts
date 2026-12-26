import { gpuTimer } from './gpu'
import type { View } from '../engine/view'
import type { State } from '../core/game'
import { solids } from '../world/layout'
import { installed } from '../pwa'
import { preferences } from '../core/game'
export function diagnostics(view: View) {
  const panel = document.createElement('pre')
  panel.style.cssText =
    'position:fixed;left:10px;top:21%;padding:12px;background:#100d22e8;color:#ddd6ff;pointer-events:none;z-index:7;font:13px monospace'
  panel.hidden = true
  let storage = 'SW unavailable'
  if ('serviceWorker' in navigator) {
    storage = 'Checking SW'
    void Promise.all([navigator.serviceWorker.getRegistration(), window.caches?.keys()])
      .then(([worker, names]) => {
        const count = names?.filter((name) =>
          name.startsWith('warteg:' + new URL('./', location.href).href + ':'),
        ).length
        storage =
          'SW ' + (worker?.active?.state ?? 'inactive') + ' • offline caches ' + (count ?? 'unavailable')
      })
      .catch(() => (storage = 'Storage unavailable'))
  }
  document.body.append(panel)
  const timer = gpuTimer(view.renderer.getContext() as WebGL2RenderingContext)
  const samples: number[] = []
  const lights = new Set<number>()
  let graph = ''
  let frames = 0,
    elapsed = 0
  const stats = { simulation: 0, hud: 0 }
  return {
    stats,
    begin: () => {
      if (!panel.hidden || document.getElementById('metrics')) timer.begin()
    },
    toggle: () => {
      panel.hidden = !panel.hidden
    },
    update: (s: State | undefined, dt: number) => {
      timer.end()
      const metrics = document.getElementById('metrics')
      if (panel.hidden && !metrics) return
      if (dt > 0) {
        samples.push(dt)
        if (samples.length > 240) samples.shift()
      }
      graph = (graph + '▁▂▃▄▅▆▇█'[Math.min(7, Math.floor(dt * 125))]).slice(-30)
      frames++
      elapsed += dt
      if (elapsed < 0.4) return
      const r = view.renderer,
        c = view.camera.position
      const memory = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
      lights.clear()
      view.scene.traverseVisible((o) => {
        if ('isLight' in o) lights.add(o.id)
      })
      const m = view.metrics
      const ranks = samples.slice().sort((a, b) => b - a)
      panel.textContent = [
        'Average ' +
          (samples.length / samples.reduce((a, b) => a + b, 0)).toFixed(1) +
          ' fps • 1% low ' +
          (1 / ranks[Math.ceil(ranks.length * 0.01) - 1]).toFixed(1),
        'CPU draw ' +
          m.submitMs.toFixed(2) +
          ' ms • GPU ' +
          (timer.ms === undefined ? 'unavailable' : timer.ms.toFixed(2) + ' ms'),
        'Simulation ' + stats.simulation.toFixed(2) + ' ms • HUD ' + stats.hud.toFixed(2) + ' ms',
        'Pose ' + m.animationMs.toFixed(2) + ' ms • Weather ' + m.weatherMs.toFixed(2) + ' ms',
        lights.size + ' lights • rain ' + view.rainCount + ' • ' + m.simulated + ' simulated',
        'LOD near/mid/far ' + view.crowd.counts.join('/') + ' • near ' + view.config.distance + ' m',
        'WARTEG / DIAGNOSTICS',
        'DPR ' +
          devicePixelRatio +
          ' • ' +
          view.config.preset +
          ' • ' +
          ((s?.business.queue.length ?? 0) + view.pedestrians + view.commerce.active.length) +
          ' active NPCs',
        graph + ' 8ms/div',
        view.commerce.visible + ' shop chunks · interiors ' + (view.commerce.active.join() || '—'),
        'Animated rigs ' +
          (view.crowd.counts.reduce((a, b) => a + b, 0) + Number(view.player.body.visible)) +
          ' • ' +
          (preferences.dynamic ? 'Auto ' : 'Fixed ') +
          Math.round(view.scale * 100) +
          '%',
        memory
          ? 'JS heap ' + Math.round(memory.usedJSHeapSize / 1048576) + ' MB'
          : 'JS heap unavailable',
        (installed() ? 'Standalone' : 'Browser') + ' • ' + storage,
        Math.round(frames / elapsed) + ' fps • ' + ((elapsed * 1000) / frames).toFixed(1) + ' ms',
        r.domElement.width + ' × ' + r.domElement.height,
        r.info.render.calls + ' calls / ' + r.info.render.triangles + ' triangles',
        r.info.memory.textures + ' textures • ' + solids.length + ' colliders',
        s ? 'Warung / ' + s.camera : 'Title',
        'Camera ' + [c.x, c.y, c.z].map((n) => n.toFixed(2)).join(', '),
        s
          ? 'Player ' + s.player.x.toFixed(2) + ', ' + s.player.z.toFixed(2) + ' • save v' + s.version
          : '',
        document.pointerLockElement ? 'Pointer lock' : 'Free cursor',
      ].join('\n')
      if (metrics) metrics.textContent = panel.textContent
      elapsed = frames = 0
    },
  }
}
