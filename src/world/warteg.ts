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
  mint,
  random,
  red,
  shadow,
  steel,
  stick,
  wood,
} from './art'
import { bottles, bowl, plant, scooter, stool } from './props'
import { fixtures, stations } from './layout'
import { seats } from './seats'
const glass = new T.MeshBasicMaterial({
  color: 0x9decee,
  transparent: true,
  opacity: 0.165,
  depthWrite: false,
})
const lamp = new T.MeshBasicMaterial({ color: 0xfff3b2 })
const timber = 0x61351d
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
function front(p: T.Object3D) {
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
  for (let i = 0; i < 4; i++) {
    const x = -3.99 + i * 1.365
    box(p, 0xe3af56, x, 1.423, -0.122, 1.347, 0.062, 0.438)
    for (let j = 0; j < 3; j++) {
      const a = x + (j - 1) * 0.442
      cyl(p, cream, a, 1.535, -0.12, 0.185, 0.153, 0.59)
      cyl(p, i % 2 ? green : red, a, 1.607, -0.12, 0.189, 0.025)
    }
  }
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
  label(p, 1.236, 1.87, 0.25, 0.761, 0.354, 'BUKA', '#d43222', '#fff7cd').rotation.z = 0.079
  for (const a of [-1, 1]) stick(p, black, [1.22, 2.41, 0.24], [1.22 + a * 0.29, 1.98, 0.24], 0.011)
  roof(p, 0, 4.47, -3.65, 10.69, 9.06, 0.192)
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
      c.fillStyle = '#ffcf40'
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
        ['MELATI', 0.735, '#c9341a'],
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
  for (const x of [-4.5, 0.39, 4.49]) {
    const a = group(p, x, 1.974, 1.403)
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
function kitchen(p: T.Object3D) {
  box(p, cream, 0, 1.84, -8, 10, 3.7, 0.192)
  for (const a of [-1, 1]) {
    box(p, mint, a * 5, 1.84, -4, 0.19, 3.7, 8)
    box(p, green, a * 4.88, 0.56, -4, 0.08, 1.135, 8)
    for (const z of [-2.28, -4.75]) {
      const g = group(p, a * 4.802, 1.952, z)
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
        (i + j) % 2 ? 0xf1d9ad : 0xffedc9,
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
    if (['table1', 'table2', 'market', 'pantry'].includes(key)) continue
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
  cyl(p, black, 1.627, 1.286, -7.33, 0.414, 0.243, 0.432)
  cyl(p, 0x484440, 1.627, 1.407, -7.33, 0.382, 0.015)
  stick(p, wood, [1.328, 1.392, -7.323], [0.92, 1.49, -7.302], 0.052)
  cyl(p, steel, 2.457, 1.399, -7.322, 0.306, 0.461)
  ball(p, steel, 2.457, 1.635, -7.322, 0.669, 0.104, 0.669)
  cyl(p, black, 2.457, 1.711, -7.322, 0.073, 0.062)
  box(p, 0x97bfc0, 4.27, 1.117, -7.36, 1.084, 2.213, 1.037, 0.064)
  for (const [y, h] of [
    [0.765, 1.414],
    [1.867, 0.691],
  ]) {
    box(p, cream, 4.27, y, -6.829, 1.07, h, 0.154, 0.061)
    box(p, steel, 3.9, y, -6.717, 0.056, 0.32, 0.086)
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
  for (const seat of seats) {
    const z = seat.z - 0.945
    shadow(p, 3.96, z, 2.063, 2.31)
    for (const a of [-1, 1]) {
      stool(p, seat.x, a > 0 ? seat.z : z - 0.776)
      for (const b of [-1, 1])
        box(p, timber, 3.96 + a * 0.501, 0.397, z + b * 0.422, 0.088, 0.794, 0.088)
    }
    box(p, wood, 3.96, 0.81, z, 1.393, 0.113, 1.108, 0.033)
    for (let i = 0; i < 5; i++)
      box(p, i % 2 ? 0xe59a4d : 0xf1a857, 3.96, 0.877, z - 0.435 + 0.218 * i, 1.392, 0.043, 0.213)
    bottles(p, 4.195, 0.896, z, 3)
  }
}
export function warteg(root: T.Object3D) {
  box(root, 0x9d8b75, 0, -0.127, -4, 10, 0.228, 8)
  kitchen(root)
  front(root)
}
