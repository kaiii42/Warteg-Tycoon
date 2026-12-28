import { homes } from '../world/plots'
import { appearance, jobs } from './appearance'
export const neighbors = [
  {
    name: 'Ayu · Pelajar',
    color: 0x46679d,
    start: 7,
    end: 14,
    from: -13,
    to: 4,
    en: ['Ayu · Student', 'Bu Sari has sweet oranges today!'],
    hello: 'Bu Sari punya jeruk manis hari ini!',
  },
  {
    name: 'Ujang · Ojek',
    color: 0x269144,
    start: 6,
    end: 21,
    from: 15,
    to: -7,
    en: ['Ujang · Motorbike taxi', 'Need gas? Pak Agus is at the east end.'],
    hello: 'Mau cari gas? Pak Agus di ujung timur.',
  },
  {
    name: 'Eko · Mandor',
    color: 0xe98831,
    start: 8,
    end: 17,
    from: 7,
    to: -15,
    en: ['Eko · Foreman', 'Pak Joko built the roof of Grandpa’s warteg.'],
    hello: 'Pak Joko yang dulu memasang atap warteg Kakek.',
  },
  {
    name: 'Ratih · Guru',
    color: 0xac5284,
    start: 13,
    end: 18,
    from: -10,
    to: 11,
    en: ['Ratih · Teacher', 'I like stopping for iced tea after school.'],
    hello: 'Sepulang sekolah, saya suka mampir untuk es teh.',
  },
].map((n, i) => ({ ...n, look: appearance(n.name, jobs[i]) }))
// Commute on the northern footpath and western crossing, return through the same gate.
const routes = neighbors.map((n, i) => {
  const lot = homes[[2, 3, 4, 1][i]],
    lane = -9.58 - i * 0.093
  const points = [
    [lot.x, lot.z + 1.66],
    [lot.x, -15.86],
    [lane, -15.86],
    [lane, 11.15 + i * 0.44],
    [n.from, 11.15 + i * 0.44],
    [n.to, 11.15 + i * 0.44],
  ]
  let length = 0
  const legs = points.slice(1).map(([x, z], j) => {
    const [a, b] = points[j],
      dx = x - a,
      dz = z - b,
      start = length
    length += Math.hypot(dx, dz)
    return { a, b, dx, dz, start, end: length }
  })
  return { length, legs, entry: legs[3].end }
})
export const interactionDistance = 1.6,
  simulationDistance = 19
export function schedule(i: number, minutes: number, rain = 0) {
  const n = neighbors[i],
    { length, legs, entry } = routes[i]
  const start = minutes - n.start * 60,
    remaining = n.end * 60 - minutes
  if (start < 0 || remaining <= 0) return
  const clock = Math.min(start, remaining) * 1.73
  const span = length - entry,
    pause = 21 + i * 7,
    legTime = span + pause,
    cycle = Math.max(0, clock - entry) % (2 * legTime)
  const forward = clock < entry || cycle < legTime
  const u = Math.min(span, cycle % legTime)
  const sign = (forward ? 1 : -1) * (remaining < start ? -1 : 1)
  let distance = clock < entry ? clock : entry + (forward ? u : span - u)
  // In rain, flatten the middle of each trip into a rest under the awning.
  const wet = rain * Math.min(1, Math.max(0, (distance - entry) / 4))
  const t = (distance - entry) / span
  const ease = Math.max(-1, Math.min(1, (t - 0.5) * 2))
  distance += wet * span * (0.5 + 0.5 * ease ** 3 - t)
  const leg = legs.find((v) => distance <= v.end) ?? legs[legs.length - 1]
  const a = (distance - leg.start) / (leg.end - leg.start)
  const x = leg.a + leg.dx * a,
    z = leg.b + leg.dz * a + wet * (12.81 - (11.15 + i * 0.44))
  return {
    x,
    z,
    yaw: Math.atan2(leg.dx * sign, leg.dz * sign),
    travel: distance,
    speed: u === span ? 0 : 1 - wet * (1 - 3 * ease * ease),
  }
}
