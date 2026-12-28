import * as T from 'three'
import { asphalt, random, luminous } from '../world/art'
import { intensity } from '../core/weather'
import { preferences, type State } from '../core/game'
import { layouts } from '../world/layout'
import { homes } from '../world/plots'
import { ambience } from './sound'
import type { Quality } from './quality'

export const shelters = layouts.map((l) => [
  { x: (l.left + l.right) / 2, z: -4, w: l.right - l.left + 0.44, d: 8.69 },
  { x: l.bays ? 0 : 2, z: l.awning / 2, w: l.bays ? 10.25 : 6.2, d: l.awning + 0.12 },
  ...(l.bays ? [{ x: 5 + l.bays * 1.5, z: 0.85, w: l.bays * 3 + 0.1, d: 1.8 }] : []),
  { x: -1, z: 17.1, w: 35.24, d: 9.48 },
  ...homes.map((h) => ({
    ...h.bounds,
    x: h.x + (h.rotation ? 0.4 : 0),
    z: h.z + (h.rotation ? 0 : 0.4),
    w: h.bounds.w + (h.rotation ? 1.56 : 0.58),
    d: h.bounds.d + (h.rotation ? 0.58 : 1.56),
  })),
])
export function covered(x: number, z: number, tier: number) {
  for (const r of shelters[tier - 1])
    if (Math.abs(x - r.x) <= r.w / 2 && Math.abs(z - r.z) <= r.d / 2) return true
  return false
}
export function daylight(minutes: number) {
  const elevation = Math.sin(((minutes - 360) * Math.PI) / 720)
  return {
    elevation,
    light: T.MathUtils.smoothstep(elevation, -0.14, 0.28),
    golden: 1 - T.MathUtils.smoothstep(Math.abs(elevation), 0, 0.35),
  }
}
const color = (c: number) => new T.Color(c)
const day = color(0x87d9f4),
  haze = color(0x94a6b3),
  night = color(0x192645),
  warm = color(0xffac68),
  amber = color(0xffce79),
  blue = color(0x87adff),
  clear = color(0xfff2ce),
  dry = color(0x82786b),
  wet = color(0x484f58),
  windowDay = color(0x497e82)
const disc = (c: number, r: number) =>
  new T.Mesh(new T.SphereGeometry(r, 10, 8), new T.MeshBasicMaterial({ color: c, fog: false }))
export class Environment {
  private solar = disc(0xfff6b2, 2.4)
  private moon = disc(0xffebbb, 1.67)
  private rain
  private seeds = new Float32Array(2100 * 3)
  private positions = new Float32Array(2100 * 6)
  private cloudMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false })
  private clouds = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), this.cloudMat, 40)
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private clock = 0
  private lightning = 0
  private delay = 17
  private previousSun = -1
  darkness = 0
  count = 0
  constructor(
    private scene: T.Scene,
    private sun: T.DirectionalLight,
    private ambient: T.HemisphereLight,
  ) {
    const m = new T.Matrix4()
    for (let i = 0; i < 40; i++) {
      m.makeScale(3 + random() * 8, 1 + random(), 4 + random() * 4)
      m.setPosition(random() * 96 - 48, 10 + random() * 7, random() * 92 - 46)
      this.clouds.setMatrixAt(i, m)
    }
    for (let i = 0; i < this.seeds.length; i++) this.seeds[i] = random()
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(this.positions, 3).setUsage(T.DynamicDrawUsage))
    this.rain = new T.LineSegments(
      geo,
      new T.LineBasicMaterial({ color: 0xc7e5fc, transparent: true, opacity: 0.58, depthWrite: false }),
    )
    this.rain.frustumCulled = false
    scene.add(this.rain, this.clouds, this.solar, this.moon)
  }
  update(s: State | undefined, dt: number, eye: T.Vector3, q: Quality) {
    const m = s?.minutes ?? 570,
      w = s?.weather
    const { light, golden, elevation } = daylight(m)
    const cover = w ? intensity(w, 0) : 0.06,
      rain = w ? intensity(w, 1) : 0,
      wind = w ? intensity(w, 2) : 0.1,
      mist = w ? intensity(w, 3) : 0
    const tier = s?.estate.tier ?? 1
    const inside = covered(eye.x, eye.z, tier)
    this.clock += dt
    this.delay -= dt
    const thunder = rain > 0.85 && w?.kind === 'storm' && this.delay <= 0
    if (thunder) {
      this.delay = 16 + random() * 26
      if (preferences.lightning && !this.reduced.matches) this.lightning = 0.63
    }
    this.lightning *= Math.exp(-dt * 5)
    ambience(rain * (inside ? 0.29 : 1), !!thunder)
    const x = Math.cos(((m - 360) * Math.PI) / 720)
    this.solar.position.set(x * 49, elevation * 49, 15).add(eye)
    this.moon.position.set(-x * 49, -elevation * 49, -15).add(eye)
    this.solar.visible = elevation > -0.04 && cover < 0.93
    this.moon.visible = elevation < 0.04 && cover < 0.93
    this.sun.position.set(x * 14, Math.abs(elevation) * 14 + 2, 6)
    if (q.shadows && Math.abs(this.previousSun - m) > 10) {
      this.sun.shadow.needsUpdate = true
      this.previousSun = m
    }
    this.sun.color
      .copy(blue)
      .lerp(clear, light)
      .lerp(warm, golden * 0.91)
    this.sun.intensity = (0.26 + 1.82 * light) * (1 - 0.72 * cover)
    this.ambient.color
      .copy(blue)
      .lerp(clear, 0.38 + 0.62 * light)
      .lerp(warm, golden * 0.4)
    this.ambient.intensity = 0.72 + light * (0.96 - 0.44 * cover) + this.lightning
    this.darkness = 1 - light
    luminous.color.copy(amber).lerp(windowDay, light)
    asphalt.color.copy(dry).lerp(wet, rain)
    asphalt.shininess = 4 + rain * 30
    const bg = this.scene.background as T.Color
    bg.copy(day)
      .lerp(haze, cover)
      .lerp(warm, golden * (1 - cover * 0.7))
      .lerp(night, 1 - light)
      .addScalar(this.lightning * 0.23)
    const fog = this.scene.fog as T.FogExp2
    fog.color.copy(bg).lerp(clear, 0.62 * light * (1 - cover))
    fog.density = 0.019 + 0.051 * mist
    this.clouds.position.set(eye.x + Math.sin(this.clock * 0.024) * 3, 0, eye.z)
    this.cloudMat.color
      .copy(clear)
      .lerp(haze, cover)
      .lerp(night, 1 - light)
    this.cloudMat.opacity = 0.37 + cover * 0.59
    this.clouds.count = 6 + Math.round(cover * 34)
    this.count = 0
    if (rain > 0.001 && q.particles) {
      const particles = Math.round(21 * rain * q.particles)
      for (let i = 0; i < particles; i++) {
        const j = i * 3
        const x = eye.x + (((this.seeds[j] + this.clock * 0.079 * wind) % 1) - 0.5) * 19
        const z = eye.z + (this.seeds[j + 2] - 0.5) * 19
        if (covered(x, z, tier)) continue
        const y = (1 - ((this.clock * 1.36 + this.seeds[j + 1]) % 1)) * 8
        const k = this.count++ * 6
        this.positions[k] = x
        this.positions[k + 1] = y
        this.positions[k + 2] = z
        this.positions[k + 3] = x - wind * 0.049
        this.positions[k + 4] = y + 0.34
        this.positions[k + 5] = z
      }
      this.rain.geometry.setDrawRange(0, 2 * this.count)
      this.rain.geometry.attributes.position.needsUpdate = true
    }
    this.rain.visible = this.count > 0
  }
}
