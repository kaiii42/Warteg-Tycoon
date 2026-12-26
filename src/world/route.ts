import type { Guest } from '../core/business'
import { seats } from './seats'
import type { Point } from './layout'
const door = { x: 1.21, z: 0.637 }
const smooth = (n: number) => {
  const a = Math.max(0, Math.min(1, n))
  return a * a * (3 - 2 * a)
}
// Arc length keeps the walking speed uniform for aisles of different lengths.
function path(points: Point[], startYaw?: number) {
  let total = 0
  const segments = points.slice(1).map((end, i) => {
    const a = points[i],
      dx = end.x - a.x,
      dz = end.z - a.z
    const length = Math.hypot(dx, dz),
      start = total
    total += length
    return { a, dx, dz, start, length, end: total, angle: Math.atan2(dx, dz) }
  })
  return (u: number) => {
    const distance = Math.min(1, Math.max(0, u)) * total
    const i = segments.findIndex((v) => v.end >= distance)
    const { a, dx, dz, start, length, angle } = segments[i]
    const fraction = (distance - start) / length,
      prev = segments[i - 1]?.angle ?? startYaw ?? angle
    const yaw =
      prev +
      Math.atan2(Math.sin(angle - prev), Math.cos(angle - prev)) *
        smooth((distance - start) / Math.min(0.34, length))
    return { travel: distance, x: a.x + dx * fraction, z: a.z + dz * fraction, yaw, sit: 0, walk: 1 }
  }
}
const road = [{ x: 3.254, z: 7.982 }, { x: 1.21, z: 3.567 }, door]
const arrive = path(road),
  cancel = path([...road].reverse(), Math.PI)
const routes = seats.map((s) => ({
  in: path(
    [
      door,
      ...(s.x > 5
        ? [
            { x: 2.48, z: 2.61 },
            { x: s.entry.x, z: 2.61 },
          ]
        : [{ x: 2.48, z: 0.616 }]),
      ...(s.x > 5 ? [s.entry] : [{ x: 2.48, z: s.entry.z }, s.entry]),
      { x: s.x - 0.87, z: s.z },
    ],
    Math.PI,
  ),
  out: path([
    { x: s.x - 0.87, z: s.z },
    s.exit,
    ...(s.x > 5
      ? [{ x: s.exit.x, z: 2.61 }]
      : [
          { x: 2.79, z: s.exit.z },
          { x: 2.94, z: 1.38 },
        ]),
    { x: 3.15, z: 3.58 },
    { x: 3.26, z: 7.982 },
  ]),
}))
export const approachTime = (table: number) => 4 + Math.floor(table / 4) * 1.52
export const leaveTime = (table: number) => 8 + Math.floor(table / 4) * 1.52
export function pose(c: Guest, offset = 0) {
  const seat = seats[c.table],
    route = routes[c.table],
    t = c.elapsed + offset
  if (c.stage === 'arriving') return arrive(t / 4)
  if (c.stage === 'waiting' || c.stage === 'served')
    return { ...door, travel: 0, yaw: Math.PI, sit: 0, walk: 0 }
  if (c.stage === 'eating') return { travel: 0, x: seat.x, z: seat.z, yaw: seat.yaw, sit: 1, walk: 0 }
  if (c.stage === 'seating') {
    const duration = approachTime(c.table)
    const p = route.in(t / (duration - 0.76))
    const end = t - (duration - 4)
    const turn = smooth((end - 2.94) / 0.51)
    return {
      ...p,
      x: p.x + 0.87 * smooth((end - 3.42) / 0.58),
      yaw: p.yaw + Math.atan2(Math.sin(seat.yaw - p.yaw), Math.cos(seat.yaw - p.yaw)) * turn,
      sit: smooth((end - 3.18) / 0.82),
      walk: 1 - turn,
    }
  }
  if (!c.rating) return cancel((t - 4) / 4)
  const p = route.out((t - 0.83) / (leaveTime(c.table) - 0.83)),
    turn = smooth((t - 0.48) / 0.61)
  return {
    ...p,
    x: p.x + 0.87 * (1 - smooth(t / 0.56)),
    yaw: t < 1.1 ? seat.yaw + (seat.yaw ? Math.PI / 2 : -Math.PI / 2) * turn : p.yaw,
    sit: 1 - smooth(t / 0.77),
    walk: turn,
  }
}
