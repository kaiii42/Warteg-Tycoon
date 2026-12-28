import { homes } from '../world/plots'
import { appearance, jobs } from './appearance'
export const activities = ['water', 'sweep', 'read', 'tea', 'talk', 'groceries', 'rest'] as const
export type Activity = (typeof activities)[number]
const names = [
  'Surya',
  'Ida',
  'Farid',
  'Sri',
  'Tono',
  'Yanti',
  'Niko',
  'Nur',
  'Rudi',
  'Lilis',
  'Andi',
  'Indah',
  'Galih',
  'Intan',
  'Seno',
  'Rina',
  'Arif',
  'Citra',
  'Gita',
  'Yuli',
]
export const households = names.map((name, i) => {
  const home = homes[(i * 3 + 1) % homes.length],
    look = appearance(name, jobs[(i + 4) % jobs.length])
  const side = i < 10 ? 1 : -1
  const anchors = activities.map((activity) => {
    const dry = activity === 'water' || activity === 'sweep' || activity === 'groceries'
    const x = side === 1 ? (activity === 'water' ? 1.66 : 1.18) : -0.53,
      z = dry ? 3.66 : 2.82
    const yaw = activity === 'talk' ? (-side * Math.PI) / 2 : activity === 'water' ? Math.PI / 2 : 0
    return {
      activity,
      capacity: 1,
      allowed: look.job,
      access: home.access,
      prop: {
        water: 'can',
        sweep: 'broom',
        tea: 'cup',
        read: 'paper',
        groceries: 'bag',
        talk: '',
        rest: '',
      }[activity],
      dry,
      start: dry ? 360 : 330,
      end: dry ? 1080 : 1230,
      x: home.x + (home.rotation ? z : x),
      z: home.z + (home.rotation ? -x : z),
      yaw: home.rotation + yaw,
    }
  })
  return { name, look, anchors, home, side }
})
export function routine(i: number, day: number, minute: number, wet: number, forced?: Activity) {
  const a = households[i],
    seed = (a.look.seed + day * 47) % 83
  if (!forced && (minute < 330 + seed || minute >= 1230 - seed || (wet > 0.9 && i % 3 === 2))) return
  const block = Math.floor((minute + seed) / (32 + (seed % 35)))
  const choice: Activity =
    forced ??
    (minute < 675
      ? a.side > 0 && block % 2 === 0
        ? 'water'
        : 'sweep'
      : minute >= 1080
        ? (['tea', 'rest', 'read'] as const)[(block + i) % 3]
        : minute >= 890 && minute < 955
          ? 'talk'
          : (['groceries', 'read', 'tea', 'rest'] as const)[(block + i) % 4])
  const anchor = a.anchors[activities.indexOf(choice)]
  return !forced && anchor.dry && (wet > 0.02 || minute < anchor.start || minute >= anchor.end)
    ? a.anchors[2 + (i % 2)]
    : anchor
}
export const residentLimit = (preset: string) =>
  ({ potato: 3, low: 6, medium: 12, high: 18, ultra: 20 })[preset] ?? 6
