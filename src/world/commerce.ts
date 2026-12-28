import * as T from 'three'
import { district, shops, isOpen, hours, type Shop } from '../core/district'
import { items } from '../core/kitchen'
import { threshold } from './layout'
import {
  batch,
  luminous,
  box,
  cream,
  cyl,
  group,
  label,
  red,
  steel,
  wood,
  dark,
  black,
  gold,
  foliage,
} from './art'
import { crates } from './props'
import { person } from './rig'
import { appearance } from '../core/appearance'
import { awning, roof, infill } from './warteg'

function facade(root: T.Group, id: Shop, i: number) {
  const a = district[id],
    c = a.color,
    h = 4.18 + (i % 3) * 0.57
  box(root, 0xead7b0, 0, h / 2 + 0.0, -7, 5, h, 0.2)
  box(root, cream, 0, -0.055, -3.5, 5, 0.11, 7)
  for (const sign of [-1, 1]) {
    box(root, cream, sign * 2.435, h / 2, -3.5, 0.12, h, 6.8)
    box(root, c, sign * 1.7, 1.28, 0, 1.6, 2.56, 0.19)
    box(root, cream, sign * 1.65, 1.49, 0.105, 1.22, 1.52, 0.07)
    box(root, luminous, sign * 1.65, 1.49, 0.15, 1.06, 1.34, 0.04)
    box(root, cream, sign * 1.65, 1.49, 0.186, 0.04, 1.34, 0.04)
    box(root, cream, sign * 1.65, 1.76, 0.186, 1.08, 0.05, 0.04)
    box(root, wood, sign * 0.91, 1.28, 0.11, 0.1, 2.56, 0.09)
    for (let j = 0; j < 6; j++)
      box(root, dark, sign * (0.44 + j * 0.31), h - 0.32, 0.12, 0.21, 0.145, 0.1)
  }
  box(root, cream, 0, (h + 2.56) / 2, 0, 5, h - 2.56, 0.22)
  box(root, steel, 0, 2.49, 0.08, 1.82, 0.15, 0.24)
  box(root, 0xe7c28d, 0, 3.04, -3.52, 5, 0.12, 7)
  box(root, steel, 2.34, 1.96, 0.18, 0.082, 3.92, 0.08)
  if (i % 3 === 1) {
    box(root, steel, -1.4, 4.35, 0.3, 1.1, 0.62, 0.4)
    for (let j = 0; j < 5; j++) box(root, black, -1.4, 4.17 + j * 0.085, 0.51, 0.86, 0.04, 0.025)
  } else if (i % 3 === 2) cyl(root, 0xdb6821, 1.3, h + 1.52, -3, 0.68, 1.6)
  infill(root, 0, h - 0.025, -3.5, 5, 7, h + 0.725, 0.18)
  roof(root, 0, h + 0.67, -3.2, 5.06, 7.9, 0.18)
  awning(root, 0, 2.65, 1.37, 4.91, 1.45, c, 13)
  const bg = '#' + c.toString(16).padStart(6, '0')
  box(root, wood, 0, 3.49, 0.27, 4.68, 0.94, 0.13)
  label(root, 0, 3.49, 0.35, 4.54, 0.81, a.title.toUpperCase(), bg, '#fff5cb')
  label(root, -1.66, 0.51, 0.12, 1.36, 0.29, hours(id), '#203932', '#ffec8f')
  batch(root)
  const shutter = group(root, 0, 0, 0)
  box(shutter, wood, 0, 1.2, 0, 1.72, 2.4, 0.1)
  for (const side of [-1, 1]) {
    box(shutter, c, 0, 1.47, side * 0.055, 1.47, 1.56, 0.018)
    box(shutter, gold, 0.61, 1.06, side * 0.095, 0.066, 0.32, 0.08)
  }
  for (const x of [-0.865, 0.865]) box(shutter, wood, x, 1.21, 0, 0.035, 2.42, 0.18)
  batch(shutter)
  return shutter
}
function interior(root: T.Group, id: Shop) {
  const a = district[id],
    c = a.color
  const room = group(root)
  box(room, c, 0, 0.51, -4.1, 3.8, 1.02, 0.85)
  box(room, wood, 0, 1.045, -4.1, 3.95, 0.1, 0.96)
  label(room, 0, 0.63, -3.65, 2.1, 0.42, a.merchant, '#ffdf87', '#134534')
  label(room, 0, 2.14, -6.86, 3.2, 0.52, a.title, '#18533d', '#fff5bf')
  for (const side of [-1, 1]) {
    const x = side * 2.06
    box(room, wood, x, 0.47, -2.46, 0.74, 0.94, 2.56)
    box(room, wood, x + side * 0.32, 1.46, -2.46, 0.076, 1.03, 2.56)
    for (let j = 0; j < 3; j++) {
      const y = 0.96 + j * 0.41
      box(room, 0xd6914d, x, y, -2.46, 0.74, 0.06, 2.6)
      for (let k = 0; k < 6; k++) {
        const z = -1.42 - k * 0.411
        const item = a.goods[(j * 6 + k) % a.goods.length]
        const color = item ? items[item].color : j ? steel : wood
        if (id === 'market') {
          for (let n = 0; n < 4; n++)
            foliage(
              room,
              [0x81be28, red, 0xff971e, 0x85c75a, 0x99344f, gold][(k + j) % 6],
              x + ((n % 2) - 0.5) * 0.25,
              y + 0.14,
              z + (Math.floor(n / 2) - 0.5) * 0.19,
              0.253,
              0.24,
              0.21,
            )
        } else if (id === 'tools') {
          if (j === 1) {
            cyl(room, black, x, y + 0.11, z, 0.17, 0.15, 0.53)
            box(room, wood, x - side * 0.16, y + 0.18, z, 0.26, 0.038, 0.04)
          } else if (j === 2) {
            box(room, steel, x, y + 0.17, z, 0.36, 0.28, 0.32)
            box(room, black, x - side * 0.187, y + 0.17, z, 0.018, 0.19, 0.26)
          } else {
            cyl(room, cream, x, y + 0.16, z, 0.15, 0.26)
            cyl(room, c, x, y + 0.305, z, 0.153, 0.035)
          }
        } else if (id === 'builder') {
          for (let n = 0; n < 3; n++)
            box(room, j ? wood : steel, x, y + 0.078 + n * 0.095, z, 0.52, 0.087, 0.28)
        } else if (id === 'grocer') {
          if (j === 1) {
            cyl(room, gold, x, y + 0.15, z, 0.087, 0.24)
            cyl(room, red, x, y + 0.29, z, 0.046, 0.058)
          } else cyl(room, cream, x, y + 0.17, z, 0.126, 0.277, 1.22)
        } else if (id === 'meat' || id === 'fish') {
          box(room, cream, x, y + 0.052, z, 0.48, 0.044, 0.34)
          cyl(room, id === 'meat' ? red : steel, x, y + 0.127, z, 0.146, 0.11, 0.9)
        } else if (id === 'gas') cyl(room, 0x39ae68, x, y + 0.18, z, 0.15, 0.29, 0.87, 8)
        else box(room, color, x, y + 0.175, z, 0.4, 0.28, 0.31)
      }
    }
    box(room, wood, side * 1.64, 0.65, -6.16, 1.18, 1.3, 1.17)
    box(room, 0x996232, side * 1.64, 0.69, -6.16, 1.21, 0.1, 1.2)
  }
  if (id === 'market') crates(room, -1.41, 1.1, -4.12, 1)
  if (id === 'tools') {
    box(room, steel, 1.11, 1.42, -4.18, 0.83, 0.64, 0.52)
    box(room, black, 1.11, 1.4, -3.91, 0.67, 0.42, 0.04)
  }
  if (id === 'gas') cyl(room, 0x46a451, 1.14, 1.41, -4.1, 0.25, 0.62)
  box(room, 0xfff6d8, 0, 2.88, -3.15, 1.64, 0.096, 0.31)
  const vendor = person(
    room,
    cream,
    c,
    undefined,
    appearance(
      a.merchant,
      id === 'fish'
        ? 'fisher'
        : id === 'tools'
          ? 'mechanic'
          : id === 'builder'
            ? 'builder'
            : id === 'gas'
              ? 'delivery'
              : 'vendor',
    ),
  )
  vendor.body.position.set(0, 0, -4.98)
  if (a.merchant.startsWith('Bu')) foliage(vendor.head, c, 0, 0.009, -0.107, 0.72, 0.75, 0.58)

  vendor.body.traverse((o) => {
    if (o instanceof T.Mesh && !o.material.transparent && o.parent?.visible) o.castShadow = true
  })
  batch(room)
  room.traverse((o) => (o.castShadow = false))
  return room
}
export class Commerce {
  private parts
  private light = new T.PointLight(0xffe7b4, 12, 6)
  visible = 0
  active: Shop[] = []
  constructor(scene: T.Scene) {
    scene.add(this.light)
    this.parts = shops.map((id, i) => {
      const root = group(scene, district[id].x, 0, threshold)
      root.rotation.y = Math.PI
      const door = facade(root, id, i)
      const sign = label(root, 1.66, 0.51, 0.13, 1.31, 0.29, 'TUTUP', '#902f26', '#fff4c6')
      door.scale.y = 1
      return {
        id,
        root,
        door,
        sign,

        inside: undefined as T.Group | undefined,
        box: new T.Box3().setFromObject(root),
      }
    })
  }
  update(
    _eye: T.Vector3,
    p: { x: number; z: number },
    minutes: number,
    frustum: T.Frustum,
    _dt: number,
    _distance: number,
  ) {
    this.visible = 0
    this.active.length = 0
    this.light.visible = false
    for (const v of this.parts) {
      const { root, id } = v
      const dx = Math.abs(root.position.x - p.x),
        dz = p.z - threshold
      const here = dx < 2.5 && dz >= 0
      const open = isOpen(minutes, id)
      root.visible = here || (p.z < threshold && frustum.intersectsBox(v.box))
      if (v.inside) v.inside.visible = here
      if (!root.visible) continue
      this.visible++
      v.sign.visible = !open
      const seeInside = here
      if (!v.inside && seeInside) v.inside = interior(root, id)
      if (v.inside) v.inside.visible = seeInside
      if (v.inside?.visible) this.active.push(id)
      if (here) {
        this.light.visible = true
        this.light.position.set(root.position.x, 2.61, 17.44)
      }
    }
  }
}
