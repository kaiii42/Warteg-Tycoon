import { layouts } from './layout'
import * as T from 'three'
import {
  ball,
  black,
  board,
  box,
  cream,
  cyl,
  dark,
  gold,
  green,
  group,
  label,
  luminous,
  mint,
  random,
  red,
  shadow,
  steel,
  stick,
  wood,
} from './art'
import { bottles, bowl, plant, scooter, stool } from './props'
import { plans } from '../core/district'
import { floor, stations } from './layout'
import { tables } from './layout'
import type { Gear } from '../core/district'
const glass = new T.MeshBasicMaterial({
  color: 0x9decee,
  transparent: true,
  opacity: 0.165,
  depthWrite: false,
})
const lamp = luminous
const timber = 0x61351d
// A shared wedge closes the roof pitch without overlapping coplanar panels.
const wedge = new T.BoxGeometry(1, 1, 1)
const vertices = wedge.attributes.position
for (let i = 0; i < vertices.count; i++)
  if (vertices.getY(i) > 0) vertices.setY(i, 0.001 - vertices.getZ(i))
wedge.computeVertexNormals()
export function infill(
  p: T.Object3D,
  x: number,
  h: number,
  z: number,
  w: number,
  d: number,
  y: number,
  slope: number,
  rotation = 0,
) {
  const g = group(p, x, h, z)
  g.rotation.y = rotation
  const rise = d * Math.tan(slope),
    base = y - rise / 2 - h
  if (base > 0.001) box(g, timber, 0, base / 2, 0, w - 0.025, base, d - 0.025)
  const panel = box(g, timber, 0, base + rise / 2, 0, w - 0.025, rise, d - 0.025)
  panel.geometry = wedge
}
export function roof(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  slope: number,
) {
  const g = group(p, x, y, z)
  g.rotation.x = slope
  box(g, timber, 0, 0, 0, w, 0.21, d)
  box(g, 0xe27236, 0, 0.115, 0, w, 0.06, d)
  for (let a = -w / 2; a < w / 2; a += 0.206) {
    cyl(
      g,
      [0xc94725, 0xe05b2c, 0xe76b31, 0xdb5424][Math.floor(random() * 4)],
      a,
      0.135,
      0,
      0.088,
      d,
      1,
      8,
    ).rotation.x = Math.PI / 2
  }
  for (let a = -d / 2; a < d / 2; a += 0.54) box(g, 0xa83e1f, 0, 0.227, a, w, 0.02, 0.023)
  box(g, 0x8c381d, 0, -0.048, d / 2, w, 0.14, 0.088)
}
export function awning(
  p: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  c = red,
  n = 23,
) {
  const g = group(p, x, y, z)
  const b = w / n
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) * b - w / 2,
      col = i % 2 ? cream : c
    box(g, col, a, 0.251, -d / 2, b + 0.005, 0.05, Math.hypot(0.5, d)).rotation.x = Math.atan(0.5 / d)
    box(g, col, a, -0.061, 0, b + 0.002, 0.149, 0.054)
    cyl(g, col, a, -0.126, 0, b * 0.5, 0.052, 1, 16).rotation.x = Math.PI / 2
  }
}
function front(p: T.Object3D, gear: Gear[]) {
  box(p, green, 0, 3.4, 0, 10, 0.98, 0.22)
  box(p, gold, -2.08, 0.48, 0, 5.81, 0.96, 0.21)
  for (let i = 0; i < 22; i++) box(p, 0xf6ac24, -4.87 + i * 0.265, 0.46, 0.11, 0.018, 0.8, 0.023)
  for (const y of [0.106, 0.864]) box(p, dark, -2.08, y, 0.126, 5.86, 0.146, 0.15)
  box(p, gold, 4.29, 1.55, 0, 1.46, 3.1, 0.23)
  for (const x of [-4.88, 0.81, 1.65, 3.58, 4.9]) {
    box(p, green, x, 1.55, 0.06, 0.195, 3.1, 0.33)
    box(p, mint, x - 0.075, 1.55, 0.24, 0.035, 3.03, 0.044)
  }
  box(p, green, 1.21, 0.48, 0, 0.8, 0.96, 0.25)
  box(p, wood, -1.63, 0.996, 0.13, 6.77, 0.135, 0.52)
  for (const x of [-3.05, -1.12]) box(p, dark, x, 1.94, 0.084, 0.103, 1.96, 0.174)
  box(p, green, -1.64, 2.51, 0.074, 6.733, 0.12, 0.2)
  for (let i = 0; i < 26; i++) box(p, dark, -4.79 + 0.263 * i, 2.742, 0.04, 0.048, 0.4, 0.08)
  box(p, glass, -2.047, 1.58, 0.051, 5.605, 1.11, 0.03)
  box(p, dark, -2.045, 2.093, 0.078, 5.69, 0.087, 0.15)
  for (const x of [-4.28, -2.68, -0.745])
    box(p, glass, x, 1.54, 0.094, 0.118, 1.052, 0.005).rotation.z = -0.42
  label(p, -2.05, 0.507, 0.137, 4.449, 0.482, 'NASI  •  LAUK  •  SAYUR  •  SAMBAL', '#ffcc39', '#0a573a')
  box(p, timber, 4.257, 1.61, 0.17, 1.143, 1.753, 0.085)
  board(p, 4.257, 1.61, 0.219, 1.062, 1.664, (c, W, H) => {
    c.fillStyle = '#134535'
    c.fillRect(0, 0, W, H)
    c.textAlign = 'center'
    c.fillStyle = '#ffdc66'
    c.font = '95px "Lilita One"'
    c.fillText('MENU', 256, 117)
    c.fillRect(45, 152, 422, 5)
    c.font = '50px "Nunito Variable"'
    c.fillStyle = '#fff3cf'
    ;[
      'Nasi Putih',
      'Ayam Goreng',
      'Telur Dadar',
      'Tempe Goreng',
      'Sambal Terasi',
      'Es Teh Manis',
    ].forEach((s, i) => c.fillText(s, 256, 244 + 87 * i))
    c.fillStyle = '#ffdb61'
    c.fillText('✦  ✦  ✦', 256, 762)
  })
  for (const a of [-1, 1]) stick(p, black, [1.22, 2.41, 0.24], [1.22 + a * 0.29, 1.98, 0.24], 0.011)
  for (const a of [-1, 1]) {
    cyl(p, green, a * 4.95, 1.446, 2.03, 0.081, 2.892)
    cyl(p, gold, a * 4.95, 0.41, 2.03, 0.094, 0.82)
    stick(p, dark, [a * 4.95, 2.113, 2.03], [a * 4.95, 3.12, 0.04], 0.048)
  }
  awning(p, 0, 2.976, 2.082, 10.28, 2.26, 0xe94229, 25)
  // The painted fascia sits above the canvas canopy.
  box(p, dark, 0, 4.192, 0.85, 9.46, 1.533, 0.211, 0.066)
  board(
    p,
    0,
    4.192,
    0.968,
    9.298,
    1.374,
    (c, W, H) => {
      c.fillStyle = gear.includes('sign') ? '#ffcf40' : '#e3bb68'
      c.fillRect(0, 0, W, H)
      c.lineWidth = 10
      c.strokeStyle = '#fff29a'
      c.strokeRect(11, 11, W - 22, H - 22)
      c.lineWidth = 6
      c.strokeStyle = '#17613c'
      c.strokeRect(24, 24, W - 48, H - 48)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = '218px "Lilita One"'
      for (const [s, x, col] of [
        ['WARTEG', 0.292, '#075939'],
        ['JAE', 0.735, '#c9341a'],
      ] as const) {
        c.lineJoin = 'round'
        c.fillStyle = '#9a5a22'
        c.fillText(s, x * W, H * 0.57, W * 0.427)
        c.strokeStyle = '#fff7c4'
        c.lineWidth = 15
        c.strokeText(s, x * W, H * 0.529, W * 0.427)
        c.fillStyle = col
        c.fillText(s, x * W, H * 0.529, W * 0.427)
      }
      c.font = '94px sans-serif'
      c.fillStyle = '#14633d'
      for (const a of [0.054, 0.946]) c.fillText('✦', W * a, H * 0.526)
    },
    2048,
  )
  for (let i = 0; i < 11; i++) {
    const a = i * 0.927 - 4.635,
      b = 2.685 + 0.16 * (a / 4.635) ** 2
    if (i < 10)
      stick(
        p,
        black,
        [a, b, 1.724],
        [a + 0.927, 2.685 + 0.16 * ((a + 0.927) / 4.635) ** 2, 1.724],
        0.011,
      )
    cyl(p, black, a, b - 0.062, 1.724, 0.032, 0.13)
    ball(p, lamp, a, b - 0.166, 1.724, 0.113, 0.148, 0.113)
  }
  for (const x of [-4.5, -1.05, 4.49]) {
    const a = group(p, x, 2.133, 1.403)
    for (const t of [-1, 1]) stick(a, wood, [0, 0.79, 0], [0.202 * t, 0.04, 0], 0.012)
    cyl(a, 0xcb6133, 0, 0, 0, 0.225, 0.252, 0.67)
    for (let i = 0; i < 17; i++)
      ball(
        a,
        i % 3 ? 0x70ac2c : green,
        random() * 0.53 - 0.26,
        0.16 - random() * 0.27,
        random() * 0.35 - 0.17,
        0.168,
        0.34,
        0.143,
      ).rotation.z = random() * 1.8 - 0.9
  }
  plant(p, 4.65, 0, 0.75, 0.866)
  plant(p, 3.88, 0, 0.85, 0.523, green)
  plant(p, -4.54, 0, 0.56, 0.95)
  plant(p, -4.44, 0, 1.11, 0.62, gold)
  stool(p, -1.74, 0.64, red)
  stool(p, -0.882, 0.64, 0x188a66)
  scooter(p, -3.44, 1.945, -0.55, 0x22b7ac)
}
// The inherited stall has its own shell, service window and single burner.
function inherited(p: T.Object3D, gear: Gear[]) {
  const old = gear.includes('paint') ? mint : 0xc5ad83
  box(p, old, 2, 1.73, -8, 6, 3.46, 0.18)
  box(p, timber, 2, 3.49, -4, 6, 0.13, 8)
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 16; j++)
      box(
        p,
        gear.includes('tiles') ? mint : [0xc9a376, 0xd1b083, 0xdab88b][(i * 7 + j * j) % 3],
        i * 0.5 - 0.75,
        -0.051,
        -0.25 - j * 0.5,
        0.493,
        0.102,
        0.493,
      )
  for (const x of [-1, 5]) {
    const side = x === 5 ? -1 : 1
    box(p, old, x, 1.73, -4, 0.19, 3.46, 8)
    box(p, 0x5a806d, x + 0.1 * side, 0.48, -4, 0.062, 0.96, 8)
    for (let i = 0; i < 36 && !gear.includes('paint'); i++)
      box(
        p,
        i % 2 ? 0xa78f71 : 0xddc59f,
        x + 0.102 * side,
        1 + random() * 2,
        -0.36 - random() * 7,
        0.018,
        0.035 + random() * 0.09,
        0.065 + random() * 0.27,
      )
    box(p, timber, x + 0.14 * side, 2.13, -4.45, 0.09, 1.19, 1.49)
    box(p, luminous, x + 0.2 * side, 2.13, -4.45, 0.056, 1.05, 1.35)
    for (let i = 0; i < 5; i++) box(p, wood, x + 0.25 * side, 2.13, -5 + i * 0.28, 0.066, 1.06, 0.056)
  }
  box(p, old, 4.27, 1.71, 0, 1.5, 3.42, 0.19)
  box(p, 0x885e3f, 0.34, 0.47, 0, 2.68, 0.94, 0.17)
  for (let i = 0; i < 20; i++)
    box(p, i % 2 ? 0xa5754c : 0xac7d5c, -0.92 + i * 0.13, 0.47, 0.11, 0.121, 0.94, 0.04)
  box(p, old, 2, 3.03, 0, 6, 0.9, 0.19)
  for (const x of [-0.9, 1.7, 3.54, 4.9]) box(p, timber, x, 1.37, 0.07, 0.118, 2.74, 0.12)
  for (const x of [-0.85, 0.76]) box(p, wood, x, 1.44, -0.52, 0.07, 1.04, 1.02)
  box(p, wood, -0.05, 1.89, -0.52, 1.75, 0.067, 1.03)
  box(p, glass, -0.05, 1.39, -0.02, 1.72, 0.93, 0.04)
  box(p, timber, 2, 3.39, 0.52, 5.72, 1.11, 0.23)
  label(
    p,
    2,
    3.43,
    0.65,
    5.47,
    0.83,
    'WARTEG JAE',
    gear.includes('sign') ? '#19664a' : '#78502d',
    '#ffe2a4',
  )
  for (let j = 0; j < 19; j++)
    box(
      p,
      0x946a42,
      -0.57 + random() * 5.1,
      3.04 + random() * 0.09,
      0.67,
      0.06 + random() * 0.22,
      0.02,
      0.019,
    )
  label(p, 4.25, 1.57, 0.15, 1.09, 0.52, 'NASI • LAUK', '#456854', '#fff0c4')
  awning(p, 2, 2.48, 1.39, 6.08, 1.32, 0x9f4736, 15)
  const roof = group(p, 2, 4.06, -3.95)
  roof.rotation.x = 0.138
  for (let i = 0; i < 32; i++) {
    const c = [0x864632, 0x7d5140, 0xa56242, 0x9b4c35][i % 4]
    box(roof, c, -3.1 + i * 0.2, 0, 0, 0.2, 0.1, 8.69)
    box(roof, 0x6b3926, -3.1 + i * 0.2, 0.061, 0, 0.036, 0.049, 8.69)
  }
  for (const z of [-6, -1.75]) {
    box(p, wood, 2, 3.32, z, 5.96, 0.14, 0.17)
    box(p, lamp, 1.56, 3.21, z, gear.includes('lights') ? 2.24 : 0.95, 0.079, 0.136)
  }
  for (const key of ['sink', 'rice', 'prep', 'stove', 'pantry', 'mortar', 'display', 'till'] as const) {
    const [x, z, w] = floor(1)[key]
    box(p, gear.includes('sink') && key === 'sink' ? steel : 0x667c63, x, 0.45, z, w - 0.027, 0.9, 0.98)
    box(p, wood, x, 0.917, z, w, 0.087, 1.04)
    box(p, 0x435e51, x, 0.46, z + 0.5, w * 0.84, 0.66, 0.03)
    box(p, cream, x, 0.64, z + 0.53, w * 0.3, 0.044, 0.041)
  }
  for (const [i, key] of (['sink', 'rice', 'prep', 'stove', 'pantry'] as const).entries()) {
    const [x, , w] = floor(1)[key]
    label(
      p,
      x,
      2.45,
      -7.88,
      w * 0.91,
      0.275,
      ['CUCI', 'NASI', 'POTONG', 'GORENG', 'STOK'][i],
      '#514c34',
      '#fff1bf',
    )
  }
  box(p, steel, -0.46, 0.984, -7.36, 0.71, 0.06, 0.64)
  box(p, 0x547882, -0.46, 1.016, -7.36, 0.56, 0.019, 0.5)
  cyl(p, steel, -0.45, 1.23, -7.75, 0.027, 0.62)
  box(p, steel, -0.45, 1.52, -7.57, 0.061, 0.06, 0.36)
  cyl(p, cream, 0.44, 1.21, -7.34, 0.334, 0.48, 0.88)
  cyl(p, 0x39745c, 0.44, 1.46, -7.34, 0.34, 0.08)
  box(p, black, 0.44, 1.54, -7.34, 0.21, 0.08, 0.055)
  box(p, red, 0.44, 1.23, -7.007, 0.12, 0.069, 0.048)
  box(p, 0xde9a56, 1.46, 1, -7.36, 0.89, 0.09, 0.61)
  for (let i = 0; i < 3; i++) ball(p, red, 1.21 + i * 0.15, 1.119, -7.33, 0.16)
  box(p, steel, 2.65, 1.06, -7.36, 1, 0.186, 0.73)
  cyl(p, black, 2.65, 1.19, -7.36, 0.31, 0.09)
  cyl(p, 0x434444, 2.65, 1.3, -7.36, 0.397, 0.146, 0.68)
  stick(p, wood, [2.93, 1.31, -7.36], [3.22, 1.4, -7.36])
  for (const x of [3.39, 4.73]) box(p, timber, x, 1.5, -7.35, 0.082, 1.13, 1)
  for (let i = 0; i < 3; i++) {
    box(p, wood, 4.06, 0.99 + i * 0.52, -7.35, 1.36, 0.06, 1)
    if (i < 2) bottles(p, 3.55, 1.03 + i * 0.52, -7.41, 6)
  }
  bowl(p, -0.54, 0.962, -3.66, black, red, 0.28)
  stick(p, steel, [-0.54, 1.1, -3.66], [-0.36, 1.41, -3.66])
  box(p, wood, 1.24, 1.066, -0.53, 0.67, 0.22, 0.58)
  box(p, black, 1.24, 1.19, -0.55, 0.43, 0.083, 0.33)
  for (let j = 0; j < 7; j++) box(p, cream, 1.07 + 0.055 * j, 1.236, -0.56, 0.036, 0.018, 0.15)
  for (let x = -4.92; x < -1; x += 0.28) box(p, wood, x, 0.42, -0.18, 0.23, 0.85, 0.07)
  box(p, wood, -3, 0.59, -0.2, 4, 0.13, 0.12)
}
function kitchen(p: T.Object3D, tier: number, gear: Gear[]) {
  const layout = layouts[tier - 1]
  const [cx, cz] = layout.stations.display
  for (const { x, y, z } of layout.slots) {
    box(p, steel, x, y, z, 0.728, 0.075, 0.57, 0.025)
    box(p, 0x768687, x, y + 0.039, z, 0.69, 0.007, 0.527)
  }
  box(p, steel, cx, 1.358, cz - 0.04, layout.shelfWidth, 0.04, 0.94)
  for (const { signY, signZ } of layout.slots.filter((_, i) => i % layout.displayColumns === 0)) {
    box(p, timber, cx, signY, signZ + 0.03, layout.shelfWidth, 0.172, 0.055)
  }
  if (tier > 1) {
    for (const sign of [-1, 1])
      box(p, wood, cx + sign * (layout.shelfWidth / 2 + 0.02), 1.39, cz, 0.04, 0.86, 0.86)
    const w = layout.right - layout.left
    roof(p, layout.left + w / 2, 4.55, -4, w + 0.6, 9.06, 0.192)
    infill(p, layout.left + w / 2, 3.66, -4, w, 8, 4.55, 0.192)
  } else infill(p, 2, 3.47, -4, 6, 8, 4.067, 0.138)
  const has = (key: Gear) => gear.includes(key)
  const { bays, capacity } = plans[tier - 1],
    width = bays * 3,
    fixtures = floor(tier)
  if (tier < 5) {
    const start = 5 + width
    for (let x = start + 0.25; x < 29; x += 0.51) box(p, wood, x, 0.43, -0.18, 0.43, 0.86, 0.08)
    for (const x of [start + 1.64, 28.2]) {
      plant(p, x, 0, -0.97, 1.32)
      box(p, wood, x, 0.68, -3, 0.15, 1.37, 0.15)
    }
    box(p, cream, start + 1.46, 1.14, -0.18, 2.38, 0.55, 0.08)
    label(p, start + 1.46, 1.14, -0.13, 2.26, 0.457, 'TANAH WARTEG JAE', '#175b41', '#ffe4a1')
  }
  if (tier === 1) inherited(p, gear)
  else {
    box(p, cream, 0, 1.84, -8, 10, 3.7, 0.192)
    for (const a of [-1, 1]) {
      const offset = a === 1 ? width : 0
      box(p, has('paint') ? mint : 0xbaa881, a * 5 + offset, 1.84, -4, 0.19, 3.7, 8)
      box(p, has('paint') ? green : 0x698365, a * 4.88 + offset, 0.56, -4, 0.08, 1.135, 8)
      if (!has('paint'))
        for (let j = 0; j < 18; j++)
          box(
            p,
            0x99896d,
            a * 4.889,
            1.2 + ((j * 13) % 9) * 0.176,
            -0.7 - ((j * 7) % 11) * 0.61,
            0.033,
            0.05 + (j % 4) * 0.02,
            0.16 + (j % 5) * 0.06,
          )
      for (const z of [-2.28, -4.75]) {
        const g = group(p, a * 4.802 + offset, 1.952, z)
        g.rotation.y = (-a * Math.PI) / 2
        box(g, timber, 0, 0, 0, 1.929, 1.63, 0.1)
        box(g, 0x9edbd9, 0, 0, 0.065, 1.742, 1.45, 0.043)
        for (let j = -1; j <= 1; j++) box(g, green, 0.45 * j, 0, 0.116, 0.036, 1.46, 0.11)
        box(g, cream, 0, 0.33, 0.116, 1.8, 0.067, 0.11)
      }
    }
    box(p, cream, 0, 3.671, -4, 10, 0.112, 8)
    for (let i = 0; i < 6; i++) box(p, timber, 0, 3.533, -0.251 - i * 1.45, 10, 0.14, 0.127)
    for (let i = 0; i < 20; i++)
      for (let j = 0; j < 16; j++) {
        box(
          p,
          has('tiles') ? ((i + j) % 2 ? 0x85cab1 : cream) : (i + j) % 2 ? 0xcaa87d : 0xe6cca3,
          i * 0.5 - 4.75,
          -0.054,
          -0.25 - j * 0.5,
          0.492,
          0.108,
          0.492,
        )
      }
    for (let i = 0; i < 32; i++)
      for (let j = 0; j < 7; j++)
        box(
          p,
          (i + j) % 2 ? 0x80bb99 : 0x9dd4ad,
          -4.85 + i * 0.314,
          0.148 + j * 0.304,
          -7.877,
          0.307,
          0.295,
          0.064,
        )
    for (const a of [-1, 1])
      for (const z of [-5.75, -1.83]) {
        cyl(p, black, a * 2.741, 3.25, z, 0.023, 0.61)
        cyl(p, green, a * 2.741, 2.913, z, 0.138, 0.222, 2.6)
        ball(p, lamp, a * 2.741, 2.794, z, 0.245, 0.182, 0.245)
      }
    for (const key of stations) {
      const [x, z, w] = fixtures[key]
      if (z > 0 || key.startsWith('table') || key.startsWith('bench') || key === 'pantry') continue
      shadow(p, x, z, w * 1.56, 1.856)
      box(p, key === 'mortar' ? wood : green, x, 0.435, z, w - 0.045, 0.822, 0.918)
      box(p, key === 'mortar' ? 0xf7b360 : cream, x, 0.9, z, w, 0.12, 1.03, 0.035)
      for (const a of [-1, 1]) {
        box(
          p,
          key === 'mortar' ? timber : 0x399369,
          x + w * a * 0.242,
          0.469,
          z + 0.46,
          w * 0.448,
          0.663,
          0.036,
        )
        box(p, steel, x + a * 0.135, 0.674, z + 0.5, 0.046, 0.164, 0.088)
      }
    }
    for (const [i, name] of ['CUCI', 'POTONG', 'NASI', 'GORENG', 'STOK'].entries()) {
      const x = -3.88 + i * 1.96
      label(p, x, 2.758, -7.843, 1.3, 0.332, name, '#126241', '#fff2b9')
      if (i === 4) continue
      box(p, wood, x, 1.994, -7.617, 1.906, 0.082, 0.472)
      if (i % 2 === 0) bottles(p, x - 0.687, 2.041, -7.573, 9)
      else
        for (let j = 0; j < 5; j++) {
          const a = x - 0.721 + j * 0.36
          cyl(p, cream, a, 2.176, -7.556, 0.134, 0.287)
          cyl(p, j % 2 ? green : red, a, 2.341, -7.556, 0.147, 0.068)
          cyl(p, gold, a, 2.17, -7.556, 0.135, 0.128)
        }
    }
    // Sink, cutting board and cleaver
    box(p, steel, -3.88, 0.986, -7.338, 1.353, 0.077, 0.734, 0.036)
    box(p, 0x547882, -3.88, 1.025, -7.338, 1.224, 0.019, 0.623)
    cyl(p, steel, -3.88, 1.263, -7.759, 0.035, 0.64)
    box(p, steel, -3.88, 1.56, -7.586, 0.069, 0.072, 0.38)
    cyl(p, steel, -3.88, 1.51, -7.42, 0.04, 0.131)
    box(p, 0xcd7c3d, -1.962, 1.003, -7.311, 1.166, 0.094, 0.669, 0.044)
    for (let i = 0; i < 3; i++) ball(p, red, -1.578, 1.116, -7.49 + i * 0.158, 0.172)
    // Electric rice cooker, stack of plates
    cyl(p, black, 0.014, 1.023, -7.32, 0.341, 0.123)
    cyl(p, cream, 0.014, 1.269, -7.32, 0.359, 0.415, 0.93)
    cyl(p, green, 0.014, 1.489, -7.32, 0.37, 0.086)
    ball(p, cream, 0.014, 1.536, -7.32, 0.715, 0.162, 0.715)
    box(p, black, 0.014, 1.633, -7.32, 0.288, 0.071, 0.068, 0.028)
    box(p, black, 0.014, 1.239, -6.96, 0.231, 0.146, 0.048)
    box(p, red, 0.014, 1.24, -6.932, 0.127, 0.064, 0.013)
    for (let j = 0; j < 6; j++) cyl(p, cream, 0.656, 0.995 + j * 0.04, -7.31, 0.229, 0.063, 0.7)
    box(p, steel, 1.998, 1.036, -7.323, 1.618, 0.151, 0.762, 0.042)
    for (const a of [1.623, 2.404]) {
      cyl(p, black, a, 1.125, -7.333, 0.298, 0.08)
      cyl(p, black, a, 1.037, -6.919, 0.066, 0.061).rotation.x = Math.PI / 2
    }
    if (has('wok')) {
      cyl(p, black, 1.627, 1.286, -7.33, 0.414, 0.243, 0.432)
      cyl(p, 0x484440, 1.627, 1.407, -7.33, 0.382, 0.015)
      stick(p, wood, [1.328, 1.392, -7.323], [0.92, 1.49, -7.302], 0.052)
    }
    cyl(p, steel, 2.457, 1.399, -7.322, 0.306, 0.461)
    ball(p, steel, 2.457, 1.635, -7.322, 0.669, 0.104, 0.669)
    cyl(p, black, 2.457, 1.711, -7.322, 0.073, 0.062)
    if (has('fridge') || has('freezer')) {
      box(p, 0x97bfc0, 4.27, 1.117, -7.36, 1.084, 2.213, 1.037, 0.064)
      for (const [y, h] of [
        [0.765, 1.414],
        [1.867, 0.691],
      ]) {
        box(p, cream, 4.27, y, -6.829, 1.07, h, 0.154, 0.061)
        box(p, steel, 3.9, y, -6.717, 0.056, 0.32, 0.086)
      }
    } else {
      for (let i = 0; i < 3; i++) {
        box(p, wood, 4.21, 0.12 + i * 0.62, -7.41, 1.01, 0.1, 0.92)
        bottles(p, 3.81, 0.17 + i * 0.62, -7.21, 4)
      }
    }
    for (let i = 0; i < 4; i++) {
      box(p, wood, 3.354, 0.13 + i * 0.577, -7.339, 0.645, 0.091, 0.935)
      bowl(p, 3.354, 0.187 + i * 0.577, -7.182, cream, [green, red, gold, mint][i], 0.274)
    }
    bowl(p, -2.77, 0.96, -3.66, black, red, 0.332)
    stick(p, 0x414749, [-2.769, 1.138, -3.66], [-2.412, 1.441, -3.66], 0.065, 1.55)
    bottles(p, -1.697, 0.959, -3.857, 5)
    plant(p, -3.935, 0.96, -3.813, 0.468)
    box(p, black, 1.191, 1.108, -0.568, 0.645, 0.307, 0.41, 0.053)
    box(p, 0x64ceae, 1.191, 1.12, -0.779, 0.421, 0.125, 0.032)
    for (let i = 0; i < bays; i++) {
      const x = 6.5 + i * 3
      box(p, cream, x, -0.065, -4, 3, 0.13, 8)
      box(p, mint, x, 1.84, -8, 3, 3.7, 0.19)
      box(p, cream, x, 3.64, -4, 3, 0.1, 8)
      box(p, green, x + 0.72, 1.58, 0, 1.56, 3.16, 0.19)
      box(p, cream, x, 3.36, 0, 3, 0.56, 0.2)
      box(p, 0x68a6aa, x + 0.72, 1.86, 0.1, 1.26, 1.53, 0.054)
      for (const a of [-1, 1]) box(p, cream, x + 0.72 + a * 0.61, 1.86, 0.15, 0.066, 1.55, 0.07)
      box(p, steel, x, 0.46, -7.36, 2.96, 0.94, 1.03)
      box(p, wood, x, 0.99, -7.36, 2.96, 0.11, 1.03)
      for (const j of [0, 1, 2]) box(p, cream, x - 1 + j, 1.72, -7.76, 0.96, 1.2, 0.4)
      bottles(p, x - 0.8, 1.06, -7.25, 3)
      box(p, cream, x + 0.28, 1.073, -7.21, 0.93, 0.042, 0.52)
      label(p, x, 2.63, -7.82, 1.38, 0.34, 'POTONG ' + (i + 2), '#126241', '#fff2b9')
      box(p, lamp, x, 3.46, -3.4, 0.26, 0.14, 1.5)
      awning(p, x, 2.93, 1.7, 3, 1.8, green, 9)
    }
    if (has('decor')) plant(p, 4.69, 0, 1.51, 0.42)
    if (has('lights')) box(p, lamp, 0, 3.38, -6.345, 4, 0.14, 0.17)
    if (has('counter')) box(p, steel, -2.47, 0.98, -3.66, 3.68, 0.05, 1)
    if (has('sink')) box(p, steel, -3.88, 0.57, -6.87, 1.78, 0.78, 0.08)
    if (has('shelves')) box(p, wood, 4, 2.42, -7.32, 1.76, 0.11, 0.81)
    if (has('cabinet')) box(p, gold, -2.03, 1.86, -0.53, 5.68, 0.092, 1.05)
    if (has('oven')) {
      box(p, steel, 1.99, 0.49, -6.83, 1.71, 0.88, 0.08)
      box(p, black, 1.99, 0.48, -6.778, 1.47, 0.57, 0.031)
      box(p, steel, 1.99, 0.74, -6.72, 1.32, 0.05, 0.06)
    }
    if (has('wok')) label(p, 1.56, 0.63, -6.709, 0.76, 0.17, 'WAJAN', '#174a37', '#ffda85')
    if (has('fryer')) box(p, steel, 2.7, 1.14, -7.33, 0.48, 0.29, 0.47)
    for (const [i, id] of (['fridge', 'freezer', 'stove', 'cooker'] as const).entries())
      if (has(id)) {
        const x = [3.53, 4.46, 2, 0.05][i]
        box(
          p,
          i < 2 ? steel : black,
          x,
          i < 2 ? 1.15 : 0.55,
          -6.67,
          i < 2 ? 0.86 : 1.67,
          i < 2 ? 2.21 : 0.66,
          0.05,
        )
        label(
          p,
          x,
          i < 2 ? 1.7 : 0.54,
          -6.63,
          0.69,
          0.19,
          ['KULKAS', 'FREEZER', 'PRO', 'PRO'][i],
          '#164c42',
          '#ffe27a',
        )
      }
    if (has('oven')) {
      bowl(p, -1.55, 0.96, -7.31, steel, cream, 0.23)
      box(p, steel, -1.94, 1.088, -7.56, 0.74, 0.035, 0.33)
    }
  }
  for (const key of tables.slice(0, capacity / 2)) {
    const [x, z] = fixtures[key]
    shadow(p, x, z, 2.063, 2.31)
    for (const a of [-1, 1]) {
      stool(p, x - 0.054, a > 0 ? z + 0.945 : z - 0.776, has('chairs') ? green : 0xac5137)
      for (const b of [-1, 1]) box(p, timber, x + a * 0.501, 0.397, z + b * 0.422, 0.088, 0.794, 0.088)
    }
    box(p, wood, x, 0.81, z, 1.393, 0.113, 1.108, 0.033)
    for (let i = 0; i < 5; i++)
      box(
        p,
        has('tables') ? cream : i % 2 ? 0xc18450 : 0xd99952,
        x,
        0.877,
        z - 0.435 + 0.218 * i,
        1.392,
        0.043,
        0.213,
      )
    bottles(p, x + 0.235, 0.896, z, 3)
  }
}
export function warteg(root: T.Object3D, tier = 1, gear: Gear[] = []) {
  if (tier > 1) box(root, 0x9d8b75, 0, -0.127, -4, 10, 0.228, 8)
  kitchen(root, tier, gear)
  if (tier > 1) front(root, gear)
}
