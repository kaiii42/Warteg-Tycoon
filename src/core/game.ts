import { spawn, walk } from '../world/layout'
import { kitchen } from './kitchen'
import { business } from './business'
import { guide } from './guide'
import { climate } from './weather'
import { estate } from './district'

export const modes = ['first', 'close', 'wide', 'orbit', 'top'] as const
export type Mode = (typeof modes)[number]
export const preferences = {
  lang: 'en' as 'id' | 'en',
  graphics: 'auto',
  sound: true,
  lightning: true,
  dynamic: true,
  sensitivity: 1,
  fov: 68,
  touch: 'auto',
  fps: 0,
  stickSize: 112,
  buttonSize: 48,
  opacity: 92,
  deadzone: 14,
  overrides: {} as Record<string, number>,
}
export type Settings = typeof preferences
export function readPreferences() {
  try {
    const input = JSON.parse(localStorage.getItem('warteg.prefs') || '{}')
    for (const k of Object.keys(preferences) as (keyof Settings)[]) {
      if (k === 'lang' && input[k] !== 'en' && input[k] !== 'id') continue
      if (typeof preferences[k] === typeof input[k]) Object.assign(preferences, { [k]: input[k] })
    }
  } catch {
    /* use defaults in private browsing */
  }
}
export const t = (id: string, en: string) => (preferences.lang === 'id' && id ? id : en)
export const rp = (n: number) => 'Rp' + n.toLocaleString('id-ID')
export function initial(slot: 'career' | 'sandbox' | 'dev' = 'career') {
  return {
    version: 6,
    weather: climate(),
    timeScale: 0.8,
    estate: estate(),
    guide: guide(),
    slot,
    updated: 0,
    player: { ...spawn, heading: Math.PI },
    camera: 'first' as Mode,
    kitchen: kitchen(),
    business: business(),
    day: 1,
    minutes: 480,
    balance: slot === 'sandbox' ? 50000000 : 5000000,
    water: 0,
    seat: '',
    visited: [] as string[],
  }
}
export type State = ReturnType<typeof initial>
export class Movement {
  vx = 0
  vz = 0
  speed = 0
  reset() {
    this.vx = this.vz = this.speed = 0
  }
  tick(s: State, x: number, z: number, run: boolean, dt: number) {
    const p = s.player,
      cos = Math.cos(p.yaw),
      sin = Math.sin(p.yaw)
    const factor = (run ? 5.17 : 2.87) / Math.max(1, Math.hypot(x, z))
    this.vx += ((cos * x + sin * z) * factor - this.vx) * 0.24
    this.vz += ((-sin * x + cos * z) * factor - this.vz) * 0.24
    this.speed = Math.hypot(this.vx, this.vz)
    if (this.speed > 0.05) {
      const x0 = p.x,
        z0 = p.z
      walk(p, this.vx * dt, this.vz * dt, s.estate.tier, s.minutes)
      if ((x0 !== p.x || z0 !== p.z) && s.slot !== 'sandbox' && !s.guide.done.includes('move'))
        s.guide.done.push('move')
      const angle = Math.atan2(this.vx, this.vz) - p.heading
      p.heading += Math.atan2(Math.sin(angle), Math.cos(angle)) * 0.219
    }
    if (s.camera === 'first') p.heading = p.yaw + Math.PI
  }
}
