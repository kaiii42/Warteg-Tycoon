import { homes, roads, paths, validatePlots } from '../world/plots'
import { district, shops, plans } from '../core/district'
import { clear, spawn } from '../world/layout'
import { schedule, neighbors } from '../core/neighbors'
import { pose, approachTime, leaveTime } from '../world/route'
export function validateWorld() {
  const faults = validatePlots()
  for (const [i, r] of [...roads, ...paths].entries()) {
    const horizontal = r.w > r.d
    for (let k = -Math.max(r.w, r.d) / 2 + 0.4; k < Math.max(r.w, r.d) / 2; k += 0.2) {
      const x = r.x + (horizontal ? k : 0),
        z = r.z + (horizontal ? 0 : k)
      if (x < -23.7 || x > 33.2 || z < -24.7) continue
      if (!clear(x, z, 0.21)) {
        faults.push('Blocked street/path ' + i + ' at ' + [x, z])
        break
      }
    }
  }
  for (const h of homes) {
    if (!clear(h.access.x, h.access.z)) faults.push('Home gate ' + h.x)
  }
  for (const [i, n] of neighbors.entries())
    for (const wet of [0, 1]) {
      for (let m = n.start * 60 + 1; m < n.end * 60 - 1; m += 0.19) {
        const p = schedule(i, m, wet)
        if (!p || !clear(p.x, p.z, 0.17)) {
          faults.push('Resident ' + n.name + ' at ' + m + ' ' + JSON.stringify(p))
          break
        }
      }
    }
  for (const [i, plan] of plans.entries()) {
    const tier = i + 1
    if (!clear(spawn.x, spawn.z, 0.29, 0, tier)) faults.push('Spawn tier ' + tier)
    for (let z = -5; z <= 4; z += 0.12)
      if (!clear(2.55, z, 0.29, 0, tier)) faults.push('Restaurant entrance tier ' + tier)
    for (const id of shops)
      for (let z = 11.85; z < 17.7; z += 0.14)
        if (!clear(district[id].x, z, 0.29, 0, tier, 540)) faults.push('Unreachable ' + id + ' at ' + z)
    for (let table = 0; table < plan.capacity; table++) {
      for (const stage of ['seating', 'leaving'] as const) {
        const end = stage === 'seating' ? approachTime(table) : leaveTime(table)
        for (let elapsed = 0; elapsed <= end; elapsed += 0.04) {
          const p = pose({ id: 1, order: ['ayam'], stage, rating: 1, elapsed, total: 1, table })
          if (p.sit > 0.01 || p.walk < 0.95) continue
          if (!clear(p.x, p.z, 0.155, 0, tier)) {
            faults.push(
              'Tier ' +
                tier +
                ' seat ' +
                table +
                ' ' +
                stage +
                ' at ' +
                p.x.toFixed(2) +
                ',' +
                p.z.toFixed(2),
            )
            break
          }
        }
      }
    }
  }
  return faults
}
