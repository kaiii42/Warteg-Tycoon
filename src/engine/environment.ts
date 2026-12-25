import * as T from 'three'
import { person } from '../world/props'
import { random, red } from '../world/art'
import { marketOpen, weather } from '../core/day'
import type { State } from '../core/game'
import type { Quality } from './quality'

export class Environment {
  private warmth = new T.Color(0xfff0d3)
  private seller
  private rain
  private particles = new Float32Array(600 * 3)
  private day = new T.Color(0x87d9f4)
  private gray = new T.Color(0x8fadb8)
  private night = new T.Color(0x202945)
  constructor(
    private scene: T.Scene,
    private sun: T.DirectionalLight,
    private ambient: T.HemisphereLight,
  ) {
    this.seller = person(scene, red).body
    this.seller.position.set(-10.466, 0, 1.671)
    this.seller.rotation.y = Math.PI / 2
    for (let i = 0; i < 600; i++) {
      this.particles[i * 3] = random() * 24 - 12
      this.particles[i * 3 + 1] = random() * 9
      this.particles[i * 3 + 2] = random() * 9 + 2.3
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(this.particles, 3))
    this.rain = new T.Points(
      geo,
      new T.PointsMaterial({
        color: 0xe1f5ff,
        size: 0.043,
        opacity: 0.78,
        transparent: true,
        depthWrite: false,
      }),
    )
    scene.add(this.rain)
  }
  update(s: State | undefined, dt: number, eye: T.Vector3, q: Quality) {
    this.seller.visible =
      !s || (marketOpen(s) && eye.distanceToSquared(this.seller.position) < q.distance ** 2)
    const w = s ? weather(s.day) : 'sun'
    const overcast = w !== 'sun'
    const brightness = s
      ? T.MathUtils.smoothstep(Math.sin(((s.minutes - 347) / 720) * Math.PI), -0.16, 0.42)
      : 1
    this.sun.intensity = (overcast ? 0.93 : 2.04) * brightness
    this.ambient.intensity = 0.47 + brightness * (overcast ? 0.82 : 1.17)
    const bg = this.scene.background as T.Color
    bg.copy(this.night).lerp(overcast ? this.gray : this.day, brightness)
    this.scene.fog!.color.copy(bg).lerp(this.warmth, brightness * 0.88)
    this.rain.visible = q.particles > 0 && overcast && w !== 'cloud'
    if (this.rain.visible) {
      const count = Math.round(((w === 'storm' ? 600 : w === 'rain' ? 350 : 140) * q.particles) / 100)
      this.rain.geometry.setDrawRange(0, count)
      for (let i = 0; i < count; i++)
        this.particles[3 * i + 1] = (this.particles[3 * i + 1] + 9 - dt * 6.4) % 9
      this.rain.geometry.attributes.position.needsUpdate = true
    }
  }
}
