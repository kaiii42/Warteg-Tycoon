export type Point = { x: number; z: number }
export type Solid = Point & { w: number; d: number; h: number }
export const fixtures = {
  sink: [-3.88, -7.36, 1.86, 1.05, 1.13],
  prep: [-1.92, -7.36, 1.96, 1.05, 1.06],
  rice: [0.05, -7.36, 1.97, 1.05, 1.42],
  stove: [2, -7.36, 1.93, 1.05, 1.33],
  pantry: [4, -7.36, 1.93, 1.05, 2.35],
  mortar: [-2.47, -3.66, 3.68, 1.03, 1.18],
  display: [-2.03, -0.53, 5.68, 1.05, 1.8],
  till: [1.25, -0.52, 0.88, 1.04, 1.1],
  table1: [3.96, -2.22, 1.36, 1.96, 1],
  table2: [3.96, -4.87, 1.36, 1.96, 1],
  market: [-9.85, 1.58, 1.05, 4.3, 1.4],
} as const
export type Station = keyof typeof fixtures
export const stations = Object.keys(fixtures) as Station[]
export const solids: Solid[] = []
function solid(x: number, z: number, w: number, d: number, h = 4) {
  solids.push({ x, z, w, d, h })
}
solid(0, -8, 10, 0.22)
// One continuous kickboard prevents getting caught in gaps between adjoining worktops.
solid(0, -7.36, 9.8, 1.05, 1.05)
solid(-5, -4, 0.22, 8)
solid(5, -4, 0.22, 8)
solid(-1.66, 0, 6.75, 0.16)
solid(4.27, 0, 1.5, 0.2)
solid(-8, -4.2, 5.95, 7.15, 6)
solid(9, -3, 7.97, 7, 5)
solid(-11, 1, 1, 6)
solid(-4.57, 0.6, 0.78, 0.91, 1.4)
solid(4.42, 0.7, 1.16, 1, 1.8)
solid(-3.38, 1.86, 2.53, 0.93, 1.3)
solid(-1.25, 0.6, 1.31, 0.57, 0.6)
solid(4.95, 2.03, 0.23, 0.23)
solid(-4.95, 2.03, 0.23, 0.23)
for (const key of stations) {
  const [x, z, w, d, h] = fixtures[key]
  solid(x, z, w, d, h)
  if (key === 'table1' || key === 'table2') solid(x - 0.054, z + 0.945, 0.584, 0.584, 0.52)
}
export const spawn = { x: 0.15, z: -4.75, yaw: 0, pitch: -0.14 }
export function clear(x: number, z: number, r = 0.29, height = 0) {
  return (
    x >= -9.36 + r &&
    x <= 8 - r &&
    z >= -8 + r &&
    z <= 8.4 - r &&
    !solids.some((b) => {
      if (b.h < height) return false
      const dx = Math.max(0, Math.abs(x - b.x) - b.w / 2),
        dz = Math.max(0, Math.abs(z - b.z) - b.d / 2)
      return dx * dx + dz * dz < r * r
    })
  )
}
export function walk(p: Point, dx: number, dz: number) {
  if (clear(p.x + dx, p.z)) p.x += dx
  if (clear(p.x, p.z + dz)) p.z += dz
}
export const interaction = { reach: 1.65 }
// Only the first intersected footprint is eligible. A nearer counter blocks the ray even if the
// player is looking above it. Use a head-height hit area for low work surfaces at arm's length.
export function nearest(p: Point, yaw: number, pitch = -0.14, reach = interaction.reach) {
  const dx = -Math.sin(yaw),
    dz = -Math.cos(yaw)
  let distance = Infinity,
    result: Station | undefined
  function slab(origin: number, dir: number, center: number, width: number) {
    if (Math.abs(dir) < 1e-7)
      return Math.abs(origin - center) < width / 2 ? [-Infinity, Infinity] : [Infinity, -Infinity]
    const a = (center - width / 2 - origin) / dir,
      b = (center + width / 2 - origin) / dir
    return [Math.min(a, b), Math.max(a, b)]
  }
  for (const key of stations) {
    const [x, z, w, d, h] = fixtures[key]
    const [x0, x1] = slab(p.x, dx, x, w),
      [z0, z1] = slab(p.z, dz, z, d)
    const start = Math.max(x0, z0, 0),
      end = Math.min(x1, z1)
    if (start > end || start >= distance || start > reach) continue
    distance = start
    const y = 1.567 + Math.tan(pitch) * start
    const behindWall = p.z > 0 && z < 0 && key !== 'display' && key !== 'till'
    result = !behindWall && y >= 0 && y <= Math.max(h + 0.22, 1.59) && pitch < 0.65 ? key : undefined
  }
  return result
}
