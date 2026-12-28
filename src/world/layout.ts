import { homes } from './plots'
import { bayTier, plans, district, isOpen, isShop, shops, type Shop } from '../core/district'
export type Point = { x: number; z: number }
export type Table =
  `table${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18}`
type Door = `door-${Shop}`
type Bounds = readonly [number, number, number, number, number]
export const tables = Array.from({ length: 18 }, (_, i) => ('table' + (i + 1)) as Table)
export const tableTier = (key: Table) => bayTier(Math.ceil(+key.slice(5) / 2) - 1)
export function tableAt(seat: number) {
  return tables[Math.floor(seat / 4) * 2 + (seat % 2)]
}
export const doorOf = (id: string) => (id.startsWith('door-') ? (id.slice(5) as Shop) : undefined)
export const threshold = 14.45
type Extension = `bench${2 | 3 | 4 | 5 | 6 | 7 | 8 | 9}`
const extra = {} as Record<Shop | Door | Table | Extension, Bounds>
for (const tier of [2, 3, 4, 5, 6, 7, 8, 9] as const)
  extra[`bench${tier}`] = [6.5 + 3 * (tier - 2), -7.35, 3, 1.03, 1.22]
export function stationTier(key: Station) {
  return key.startsWith('bench')
    ? bayTier(+key.slice(5) - 1)
    : key.startsWith('table')
      ? tableTier(key as Table)
      : 1
}
export const worktop = (key: Station) => (key.startsWith('bench') ? 'prep' : key)
for (const id of shops) {
  const x = district[id].x
  extra[id] = [x, 18.55, 3.8, 0.88, 1.13]
  extra[`door-${id}`] = [x, threshold, 1.8, 0.12, 2.5]
}
for (const [i, key] of tables.entries())
  extra[key] = [3.96 + Math.floor(i / 2) * 3, i % 2 ? -4.87 : -2.22, 1.36, 1.96, 1]
export type Solid = Point & { w: number; d: number; h: number }
const expanded = {
  sink: [-3.88, -7.36, 1.86, 1.05, 1.13],
  prep: [-1.92, -7.36, 1.96, 1.05, 1.06],
  rice: [0.05, -7.36, 1.97, 1.05, 1.42],
  stove: [2, -7.36, 1.93, 1.05, 1.33],
  pantry: [4, -7.36, 1.93, 1.05, 2.35],
  mortar: [-2.47, -3.66, 3.68, 1.03, 1.18],
  display: [-2.03, -0.53, 5.68, 1.05, 1.8],
  till: [1.25, -0.52, 0.88, 1.04, 1.1],
  ...extra,
} as const
export type Station = keyof typeof expanded
export const fixtures: Record<Station, Bounds> = {
  ...expanded,
  sink: [-0.46, -7.36, 0.83, 1.05, 1.14],
  rice: [0.44, -7.36, 0.96, 1.05, 1.48],
  prep: [1.46, -7.36, 1.08, 1.05, 1.06],
  stove: [2.65, -7.36, 1.3, 1.05, 1.33],
  pantry: [4.06, -7.36, 1.52, 1.05, 2.05],
  mortar: [-0.548, -3.66, 0.66, 1.03, 1.18],
  display: [-0.05, -0.53, 1.73, 1.05, 1.83],
}
export const floor = (tier: number): Record<Station, Bounds> => (tier === 1 ? fixtures : expanded)
export const stations = Object.keys(fixtures) as Station[]
export const layouts = plans.map((plan, i) => {
  const tier = i + 1,
    stations = floor(tier),
    [cx, z, width] = stations.display,
    columns = plan.displayColumns
  const pitch = Math.min(0.89, (width - 0.15) / columns)
  const slots = Array.from({ length: columns * 2 }, (_, j) => ({
    x: cx + ((j % columns) - (columns - 1) / 2) * pitch,
    y: j < columns ? 1 : 1.416,
    z: z - 0.035,
    signY: j < columns ? 0.888 : 1.346,
    signZ: -1.079,
  }))
  return {
    ...plan,
    stations,
    slots,
    pitch,
    clearance: 0.29,
    shelfWidth: columns * pitch,
    awning: i ? 2.19 : 1.48,
  }
})
type Block = Solid & { tier: number; only?: number }
export const solids: Block[] = []
const index = new Map<number, Block[]>(),
  targets = new Map<number, Station[]>()
function register<T>(
  grid: Map<number, T[]>,
  v: T,
  x: number,
  z: number,
  w: number,
  d: number,
  pad: number,
) {
  for (let i = Math.floor((x - w / 2 - pad) / 4); i <= Math.floor((x + w / 2 + pad) / 4); i++)
    for (let j = Math.floor((z - d / 2 - pad) / 4); j <= Math.floor((z + d / 2 + pad) / 4); j++) {
      const k = i * 100 + j
      if (!grid.has(k)) grid.set(k, [])
      grid.get(k)!.push(v)
    }
}
const cell = (x: number, z: number) => Math.floor(x / 4) * 100 + Math.floor(z / 4)
export const nearby = (p: Point) => targets.get(cell(p.x, p.z)) ?? []
function solid(x: number, z: number, w: number, d: number, h = 4, tier = 1, only?: number) {
  const b = { x, z, w, d, h, tier, only }
  solids.push(b)
  register(index, b, x, z, w, d, 1)
}
for (const a of homes)
  for (const b of [a.bounds, ...a.fence, ...(a.motorbike ? [a.motorbike] : [])])
    solid(b.x, b.z, b.w, b.d, b === a.bounds ? 6 : 1)
for (const [i, plan] of plans.entries()) {
  const tier = i + 1,
    { left, right } = plan
  const wall = (x: number, z: number, w: number, d: number, h = 4) => solid(x, z, w, d, h, 1, tier)
  wall((left + right) / 2, -8, right - left, 0.22)
  wall(left, -4, 0.22, 8)
  wall(right, -4, 0.22, 8)
  wall((left + 1.69) / 2, 0, 1.69 - left, 0.16)
  wall(4.27, 0, 1.5, 0.2)
  for (let bay = 1; bay <= plan.bays; bay++) wall(5 + 3 * bay - 0.78, 0, 1.56, 0.2)
  if (right < 29) wall((right + 29) / 2, -4, 29 - right, 8)
  if (!i) wall(-3, -4, 4, 8)
  if (i)
    for (const [x, z, w, d, h] of [
      [-4.57, 0.6, 0.78, 0.91, 1.4],
      [4.42, 0.7, 1.16, 1, 1.8],
      [-3.38, 1.86, 2.53, 0.93, 1.3],
      [-1.25, 0.6, 1.31, 0.57, 0.6],
      [-4.95, 2.03, 0.23, 0.23, 4],
      [4.95, 2.03, 0.23, 0.23, 4],
    ])
      wall(x, z, w, d, h)
}
for (const id of shops) {
  const { x } = district[id]
  for (const a of [-1, 1]) {
    solid(x + a * 1.7, threshold, 1.6, 0.2)
    solid(x + a * 2.45, 17.93, 0.12, 7.12)
    solid(x + a * 2.06, 16.91, 0.78, 2.6, 1.98)
  }
  solid(x, 19.8, 5, 3.25)
}
for (const x of [-13.5, 11.5]) {
  solid(x, 10, 2.3, 0.46, 0.57)
  solid(x + 1.61, 10, 0.66, 0.66, 0.88)
}
for (const a of [-1, 1]) {
  solid(a * 7.43, 0.69, 0.33, 0.33)
  solid(-1 + a * 7.5, 9.781, 0.6, 0.6)
  solid(a * 15.86, 10, 1.95, 0.8, 1.35)
  solid(-3.5 + a * 5, 13.357, 0.4, 0.4)
}
solid(7.02, 1.12, 0.09, 0.09)
for (const key of stations) {
  const tier = stationTier(key)
  for (const only of fixtures[key] === expanded[key] ? [undefined] : [1, 2, 3, 4, 5]) {
    const [x, z, w, d, h] = floor(only ?? 1)[key]
    register(targets, key, x, z, w, d, 2)
    if (doorOf(key)) continue
    solid(x, z, w, d, h, tier, only)
    if (key.startsWith('table')) solid(x - 0.054, z + 0.945, 0.584, 0.584, 0.52, tier)
  }
}
export const spawn = { x: 0.15, z: -4.75, yaw: 0, pitch: -0.14 }
export function clear(x: number, z: number, r = 0.29, height = 0, tier = 1, minutes = 480) {
  if (
    x < -24 + r ||
    x > 33.5 - r ||
    z < -25 + r ||
    z > 18.55 - r ||
    (z > 14.25 - r && (x < -18.5 || x > 16.5))
  )
    return false
  if (
    Math.abs(z - threshold) < r + 0.1 &&
    shops.some((id) => Math.abs(x - district[id].x) < 1.2 && !isOpen(minutes, id))
  )
    return false
  return !(index.get(cell(x, z)) ?? []).some((b) => {
    if (b.tier > tier || (b.only && b.only !== tier)) return false
    if (b.h < height) return false
    const dx = Math.max(0, Math.abs(x - b.x) - b.w / 2),
      dz = Math.max(0, Math.abs(z - b.z) - b.d / 2)
    return dx * dx + dz * dz < r * r
  })
}
export function crossDoor(p: Point, id: Shop, minutes: number) {
  const x = district[id].x
  const exit = p.z >= threshold
  if (Math.abs(p.x - x) > 1.65 || Math.abs(p.z - threshold) > 1.8 || (!exit && !isOpen(minutes, id)))
    return false
  p.x = x
  p.z = threshold + (exit ? -1 : 1)
  return true
}
export function walk(p: Point, dx: number, dz: number, tier = 1, minutes = 480) {
  const time = p.z >= threshold || (p.z >= threshold - 0.4 && dz <= 0) ? 480 : minutes
  if (clear(p.x + dx, p.z, 0.29, 0, tier, time)) p.x += dx
  if (
    (Math.abs(p.z + dz - threshold) > 0.39 ||
      Math.abs(p.z + dz - threshold) > Math.abs(p.z - threshold)) &&
    (p.z - threshold) * (p.z + dz - threshold) >= 0 &&
    clear(p.x, p.z + dz, 0.29, 0, tier, time)
  )
    p.z += dz
}
export const interaction = { reach: 1.65 }
// Only the first intersected footprint is eligible. A nearer counter blocks the ray even if the
// player is looking above it. Use a head-height hit area for low work surfaces at arm's length.
export function nearest(p: Point, yaw: number, pitch = -0.14, reach = interaction.reach, tier = 1) {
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
  for (const key of nearby(p)) {
    if (stationTier(key) > tier) continue
    if (isShop(key) && (p.z < threshold || Math.abs(p.x - district[key].x) > 2.4)) continue
    const [x, z, w, d, h] = floor(tier)[key]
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
