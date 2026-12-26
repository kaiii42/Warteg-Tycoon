import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ball, box, cream, cyl, green, red, stick } from '../world/art'
import { dishes, type Dish, type Kitchen } from '../core/kitchen'

type Factory = (g: T.Group) => void
// All models stand on local y=0 and fit a serving zone with radius .11.
const models: Record<Dish, Factory> = {
  eilla(g) {
    cyl(g, 0xad5419, 0, 0.034, 0, 0.081, 0.067, 1.14)
    for (let j = 0; j < 52; j++) {
      const r = 0.081 * Math.sqrt(j / 52),
        a = j * 2.4
      box(
        g,
        [0xe18a30, 0xbc6119, 0xf5aa42, green, red][j % 5],
        Math.cos(a) * r,
        0.073 - r * r,
        Math.sin(a) * r,
        0.019,
        0.012,
        0.009,
      ).rotation.y = a
    }
    ball(g, 0xfff9db, -0.021, 0.083, 0.014, 0.118, 0.022, 0.104)
    ball(g, 0xffa715, -0.021, 0.097, 0.014, 0.059, 0.029, 0.057)
    for (let i = 0; i < 3; i++) cyl(g, 0x91cd53, 0.061, 0.078, i * 0.029 - 0.03, 0.023, 0.01)
  },
  annya(g) {
    for (let j = 0; j < 3; j++) {
      const x = Math.cos(j * 2.094) * 0.052,
        z = Math.sin(j * 2.094) * 0.052
      cyl(g, 0xc4712c, x, 0.014, z, 0.045, 0.026, 1.04, 12)
      cyl(g, 0xe7a24d, x, 0.028, z, 0.043, 0.009, 1.06, 12)
      for (let i = 0; i < 8; i++)
        ball(
          g,
          0x4b261b,
          x + Math.cos(i * 2.4) * 0.011 * Math.sqrt(i),
          0.033,
          z + Math.sin(i * 2.4) * 0.011 * Math.sqrt(i),
          0.013,
          0.009,
          0.012,
        )
    }
  },
  ikan(g) {
    ball(g, 0xbd712e, 0, 0.029, 0, 0.169, 0.054, 0.084)
    for (const a of [-1, 1])
      box(g, 0xc08238, -0.077, 0.025, a * 0.017, 0.038, 0.019, 0.027).rotation.y = a * 0.52
    for (let i = -1; i <= 1; i++)
      box(g, 0x743617, i * 0.031, 0.055, 0, 0.006, 0.005, 0.057).rotation.y = 0.35
    ball(g, 0x392b25, 0.061, 0.05, 0.008, 0.013)
  },
  kangkung(g) {
    for (let j = 0; j < 25; j++)
      ball(
        g,
        j % 5 ? green : red,
        Math.sin(j) * 0.062,
        0.022 + j * 0.001,
        Math.cos(j * 4) * 0.045,
        0.026,
        0.026,
        0.089,
      ).rotation.y = j
  },
  jeruk(g) {
    cyl(g, 0xffab1a, 0, 0.083, 0, 0.062, 0.165, 0.76)
    cyl(g, cream, 0, 0.168, 0, 0.061, 0.009)
    stick(g, red, [0, 0.131, 0], [0.033, 0.23, 0], 0.004)
  },
  rendang(g) {
    for (let j = 0; j < 4; j++)
      box(
        g,
        j % 2 ? 0x6f3419 : 0x8d4e29,
        ((j % 2) - 0.5) * 0.067,
        0.031,
        (Math.floor(j / 2) - 0.5) * 0.075,
        0.067,
        0.057,
        0.074,
        0.012,
      )
  },
  nasi(g) {
    cyl(g, 0xfff4d3, 0, 0.042, 0, 0.078, 0.08, 1.24)
    ball(g, 0xfffae7, 0, 0.079, 0, 0.158, 0.038, 0.158)
    for (let i = 0; i < 37; i++) {
      const a = i * 2.4,
        r = 0.077 * Math.sqrt(i / 37)
      ball(
        g,
        i % 3 ? 0xfff6d6 : 0xfffdf6,
        Math.cos(a) * r,
        0.098 - r * r * 2.29,
        Math.sin(a) * r,
        0.017,
        0.01,
        0.008,
      ).rotation.y = a
    }
    for (let i = 0; i < 3; i++)
      box(g, 0xcc7337, 0.026 * i - 0.026, 0.102, -0.004, 0.026, 0.005, 0.008).rotation.y = i * 2
  },
  ayam(g) {
    stick(g, cream, [0.019, 0.041, 0], [0.092, 0.058, 0], 0.012)
    for (const a of [-1, 1]) ball(g, cream, 0.09, 0.057, a * 0.01, 0.027, 0.032, 0.024)
    ball(g, 0xc6601a, -0.028, 0.053, 0, 0.139, 0.103, 0.116)
    ball(g, 0xe59128, 0.019, 0.047, 0, 0.1, 0.069, 0.076)
    for (let i = 0; i < 27; i++) {
      const a = i * 2.4,
        r = Math.sqrt(i / 27)
      ball(
        g,
        [0xf2a034, 0xb74914, 0xe08020][i % 3],
        -0.032 + 0.062 * Math.cos(a) * r,
        0.05 + 0.05 * Math.sqrt(1 - r * r),
        0.056 * Math.sin(a) * r,
        0.031,
        0.022,
        0.025,
      )
    }
  },
  telur(g) {
    for (let i = 0; i < 3; i++) {
      const fold = box(
        g,
        [0xe79518, 0xf6b735, 0xffd253][i],
        0,
        0.014 + i * 0.019,
        0,
        0.168 - i * 0.007,
        0.026,
        0.103,
        0.012,
      )
      fold.rotation.y = i * 0.12
    }
    for (let i = 0; i < 12; i++)
      ball(
        g,
        i % 2 ? green : 0xb75519,
        Math.sin(i * 7) * 0.062,
        0.065,
        Math.cos(i * 2) * 0.033,
        0.012,
        0.006,
        0.009,
      )
  },
  tempe(g) {
    box(g, 0xb96825, 0, 0.02, 0, 0.164, 0.04, 0.105, 0.011)
    box(g, 0xeaa34d, 0, 0.04, 0, 0.15, 0.007, 0.091)
    for (let i = 0; i < 20; i++)
      ball(
        g,
        i % 4 ? 0xffce73 : 0xb97332,
        ((i % 5) - 2) * 0.028,
        0.045,
        (Math.floor(i / 5) - 1.5) * 0.021,
        0.024,
        0.009,
        0.014,
      ).rotation.y = i * 0.68
  },
  sambal(g) {
    cyl(g, 0x506456, 0, 0.021, 0, 0.07, 0.042, 0.72)
    cyl(g, 0xc93716, 0, 0.043, 0, 0.062, 0.01)
    for (let i = 0; i < 20; i++) {
      const r = 0.051 * Math.sqrt(i / 20),
        a = i * 2.4
      ball(
        g,
        i % 4 ? red : 0xff9c28,
        r * Math.cos(a),
        0.057 - 0.21 * r,
        r * Math.sin(a),
        0.024,
        0.018,
        0.022,
      )
    }
    ball(g, green, 0.005, 0.065, 0, 0.049, 0.01, 0.023).rotation.y = 0.58
  },
  teh(g) {
    cyl(g, 0xc3e8e3, 0, 0.009, 0, 0.048, 0.018)
    cyl(g, 0xb75513, 0, 0.074, 0, 0.056, 0.13, 0.86)
    cyl(g, 0xf9b842, 0, 0.139, 0, 0.056, 0.012)
    cyl(g, 0xb5e0d5, 0, 0.15, 0, 0.059, 0.012)
    cyl(g, 0xb85b15, 0, 0.157, 0, 0.052, 0.004)
    for (let i = 0; i < 3; i++)
      box(
        g,
        0xffeed0,
        Math.cos(i * 2.1) * 0.028,
        0.16,
        Math.sin(i * 2.1) * 0.028,
        0.035,
        0.027,
        0.03,
        0.005,
      ).rotation.y = i
    stick(g, cream, [-0.032, 0.069, 0.039], [-0.037, 0.137, 0.043], 0.004)
    stick(g, red, [0.022, 0.143, 0.019], [0.05, 0.224, 0.013], 0.005)
  },
}
const cache = new Map<Dish, T.BufferGeometry>()
const fresh = new T.MeshLambertMaterial({ vertexColors: true })
const scorched = new T.MeshLambertMaterial({ vertexColors: true, color: 0x74412a })
// Bake the small details once per dish into a shared vertex-colored mesh.
export function model(id: Dish) {
  if (!cache.has(id)) {
    const source = new T.Group()
    models[id](source)
    source.updateMatrixWorld(true)
    const parts: T.BufferGeometry[] = []
    source.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return
      const original = obj.geometry as T.BufferGeometry
      const g = original.index ? original.toNonIndexed() : original.clone()
      g.applyMatrix4(obj.matrixWorld)
      g.deleteAttribute('uv')
      const colors = new Float32Array(g.getAttribute('position').count * 3)
      for (let i = 0; i < colors.length; i += 3) obj.material.color.toArray(colors, i)
      g.setAttribute('color', new T.BufferAttribute(colors, 3))
      parts.push(g)
    })
    cache.set(id, mergeGeometries(parts))
    parts.forEach((g) => g.dispose())
  }
  return cache.get(id)!
}
export function serving(id: Dish, quality = 100) {
  const m = new T.Mesh(model(id), quality < 40 ? scorched : fresh)
  m.name = id
  return m
}
export function contents(food: Kitchen['plate']) {
  return dishes.flatMap((id) => Array.from({ length: food[id]?.count ?? 0 }, () => id))
}
export function zones(count: number) {
  const size = [0, 1.24, 1.09, 0.962, 0.87, 0.774, 0.724, 0.677, 0.61][count]
  return Array.from({ length: count }, (_, i) => {
    const angle = (i * 2 * Math.PI) / count + Math.PI + (count === 4 ? Math.PI / 4 : 0)
    const r = count === 1 ? 0 : count === 2 ? 0.12 : count === 3 ? 0.132 : count === 4 ? 0.146 : 0.171
    return { x: r * Math.cos(angle), z: r * Math.sin(angle), size }
  })
}
export class Plate {
  root = new T.Group()
  private servings = new T.Group()
  private signature = ''
  constructor() {
    this.root.add(this.servings)
    cyl(this.root, cream, 0, 0.016, 0, 0.278, 0.031, 0.79, 32)
    cyl(this.root, 0x187757, 0, 0.034, 0, 0.284, 0.01, 0.98, 32)
    cyl(this.root, 0xfff9e9, 0, 0.041, 0, 0.277, 0.009, 0.98, 32)
    this.root.traverse((o) => (o.castShadow = false))
  }
  set(ids: Dish[], qualities: number[] = [], dirty = false) {
    const key = ids.join() + ':' + qualities.join() + ':' + dirty
    if (this.signature === key) return
    this.signature = key
    this.servings.clear()
    const wide = ids.length > 4
    const positions = wide
      ? [...zones(4), ...zones(ids.length - 4).map((v) => ({ ...v, x: v.x - 0.58 }))]
      : zones(ids.length)
    if (wide) {
      cyl(this.servings, green, -0.58, 0.017, 0, 0.282, 0.034, 0.82, 24)
      cyl(this.servings, cream, -0.58, 0.039, 0, 0.273, 0.012, 1, 24)
    }
    ids.forEach((id, i) => {
      const m = serving(id, qualities[i]),
        p = positions[i]
      m.position.set(p.x, 0.046, p.z)
      m.rotation.y = id === 'ayam' ? -0.51 : 0.21
      m.scale.setScalar(p.size)
      this.servings.add(m)
    })
    if (dirty)
      for (let j = 0; j < 5; j++) {
        const spot = ball(
          this.servings,
          0xad5526,
          Math.sin(j) * 0.131,
          0.048,
          Math.cos(2 * j) * 0.109,
          0.04,
          0.005,
          0.033,
        )
        spot.castShadow = false
      }
  }
}
