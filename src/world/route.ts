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
    return { x: a.x + dx * fraction, z: a.z + dz * fraction, yaw, sit: 0, walk: 1 }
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
            { x: s.entry.x + 0.013, z: 2.61 },
          ]
        : [{ x: 2.48, z: 0.616 }]),
      { x: s.x > 5 ? s.entry.x + 0.013 : 2.48, z: s.entry.z },
      s.entry,
      { x: s.x - 0.485, z: s.z },
    ],
    Math.PI,
  ),
  out: path([
    { x: s.x - 0.485, z: s.z },
    s.exit,
    { x: s.x > 5 ? s.exit.x + 0.013 : 2.94, z: s.exit.z },
    { x: s.x > 5 ? s.exit.x + 0.013 : 2.94, z: s.x > 5 ? 2.61 : 1.38 },
    { x: 3.15, z: 3.58 },
    { x: 3.26, z: 7.982 },
  ]),
}))
export function pose(c: Guest) {
  const seat = seats[c.table],
    route = routes[c.table],
    t = c.elapsed
  if (c.stage === 'arriving') return arrive(t / 4)
  if (c.stage === 'waiting' || c.stage === 'served') return { ...door, yaw: Math.PI, sit: 0, walk: 0 }
  if (c.stage === 'eating') return { x: seat.x, z: seat.z, yaw: seat.yaw, sit: 1, walk: 0 }
  if (c.stage === 'seating') {
    const p = route.in(t / 3.24)
    const turn = smooth((t - 2.94) / 0.51)
    return {
      ...p,
      x: p.x + 0.485 * smooth((t - 3.42) / 0.58),
      yaw: p.yaw + (seat.yaw - p.yaw) * turn,
      sit: smooth((t - 3.18) / 0.82),
      walk: 1 - turn,
    }
  }
  if (!c.rating) return cancel((t - 4) / 4)
  const p = route.out((t - 0.83) / 7.17),
    turn = smooth((t - 0.48) / 0.61)
  return {
    ...p,
    x: p.x + 0.485 * (1 - smooth(t / 0.56)),
    yaw: t < 1.1 ? seat.yaw + (seat.yaw ? Math.PI / 2 : -Math.PI / 2) * turn : p.yaw,
    sit: 1 - smooth(t / 0.77),
    walk: turn,
  }
}
