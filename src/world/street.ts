import * as T from 'three'
import {
  ball,
  black,
  box,
  cream,
  cyl,
  dark,
  gold,
  green,
  group,
  label,
  random,
  red,
  shadow,
  steel,
  stick,
  wood,
} from './art'
import { crates, plant, scooter } from './props'
import { awning, roof } from './warteg'
function palm(root: T.Object3D, x: number, z: number, h: number, a: number) {
  const g = group(root, x, 0, z)
  g.rotation.z = a
  for (let i = 0; i < 18; i++)
    cyl(g, i % 2 ? 0x8c5b38 : 0x966643, 0, (h * (i + 0.5)) / 18, 0, 0.209 - i * 0.006, h / 17.7, 1.15, 9)
  for (let i = 0; i < 14; i++) {
    const b = group(g, 0, h, 0)
    b.rotation.y = i * 2.4
    b.rotation.z = random() * 0.82 - 0.24
    const color = [0x368a3b, 0x6fad2c, 0x268058, 0x8db933][i % 4]
    for (let j = 0; j < 10; j++) {
      const x = j * 0.34,
        y = x * 0.53 - 0.233 * x * x
      const size = Math.sin((j / 10) * Math.PI) * 0.67 + 0.24
      box(b, color, x, y, 0, 0.417, 0.072, 0.154).rotation.z = 0.53 - 0.466 * x
      for (const s of [-1, 1])
        ball(b, color, x + 0.128, y - 0.108, s * 0.32 * size, 0.48, 0.096, size).rotation.set(
          s * 0.46,
          s * 0.48,
          0.53 - 0.466 * x,
        )
    }
    if (i % 3 === 0) ball(b, 0x7c8c17, 0.211, -0.235, 0, 0.35, 0.464, 0.35)
  }
}
function tree(root: T.Object3D, x: number, z: number, h: number) {
  cyl(root, wood, x, h / 2, z, 0.212, h, 1.77)
  for (let i = 0; i < 29; i++) {
    const y = h + random() * 2,
      a = x + random() * 5 - 2.5,
      b = z + random() * 4 - 2
    if (i % 4 === 0) stick(root, wood, [x, h * 0.6, z], [a, y, b], 0.084, 2)
    ball(root, [0x559933, 0x428236, 0x87b83d, 0x76ab32][i % 4], a, y, b, 2.4, 2.02, 2.3)
  }
}
function pole(g: T.Object3D, x: number, z: number) {
  cyl(g, 0x71655a, x, 3.78, z, 0.112, 7.56, 1.6)
  cyl(g, black, x, 1.31, z, 0.17, 2.62)
  for (let i = 0; i < 4; i++) cyl(g, i % 2 ? red : cream, x, i * 0.265 + 1.49, z, 0.173, 0.265)
  box(g, wood, x, 7.12, z, 0.148, 0.122, 2.13)
  for (let i = -1; i <= 1; i++) cyl(g, black, x, 7.32, z + i * 0.88, 0.088, 0.313)
  stick(g, black, [x, 5.58, z], [x, 6.38, z + 1.62])
  ball(g, steel, x, 6.388, z + 1.68, 0.422, 0.228, 0.89)
}
export function street(
  root: T.Object3D,
  { near, far, fine, trim }: Record<'near' | 'far' | 'fine' | 'trim', T.Group>,
) {
  const g = group(root)
  box(g, 0x887e71, 0, -0.2, 0, 100, 0.22, 80)
  for (let i = 0; i < 33; i++)
    for (let j = 0; j < 4; j++) {
      box(
        g,
        [0xe2be8a, 0xe6c593, 0xe2be8a, 0xeaca99][Math.floor(random() * 4)],
        i - 16,
        -0.066,
        j * 0.762 + 0.381,
        0.988,
        0.119,
        0.748,
      )
    }
  for (let i = 0; i < 45; i++)
    box(g, i % 2 ? 0xf4e1bd : 0x4a4941, i * 0.674 - 14, -0.057, 3.068, 0.655, 0.162, 0.194)
  for (let i = -12; i < 12; i++) box(g, cream, i * 2, -0.084, 6, 1.04, 0.016, 0.082)
  for (let i = 0; i < 340; i++) {
    const z = random() * 8 + 0.11
    box(
      fine,
      i % 3 ? 0xbca17e : 0xc98f33,
      random() * 22 - 11,
      z > 3.2 ? -0.083 : 0,
      z,
      0.065 + random() * 0.096,
      0.011,
      0.053,
    ).rotation.y = random() * 5
  }
  for (const [x, z, c, h] of [
    [-8.19, -4.31, 0xf19b65, 3.35],
    [8.541, -3.34, 0x62bdbe, 4.91],
    [14, -3.741, 0xf5ae65, 3.486],
    [-14, -4.15, 0x74b5bd, 5],
  ]) {
    box(g, c, x, h / 2, z, 6.37, h, 7.31)
    roof(g, x, h + 0.61, z, 6.828, 8.66, 0.2)
    for (let j = 0; j < (h > 4 ? 2 : 1); j++) {
      for (let i = -1; i <= 1; i++) {
        const y = 1.405 + j * 2.502,
          a = x + i * 1.93
        box(g, cream, a, y, z + 3.706, 1.68, 1.994, 0.183)
        box(g, i ? 0x397472 : 0x875537, a, y, z + 3.821, 1.478, 1.811, 0.108)
        for (let k = 0; k < 10; k++)
          box(trim, i ? dark : wood, a, y - 0.801 + k * 0.174, z + 3.91, 1.433, 0.1, 0.081)
      }
    }
    awning(g, x, 2.815, z + 4.936, 6.35, 1.447, 0x18a28a, 17)
    plant(g, x - 2.3, 0, z + 4.31, 1.26)
  }
  for (let i = 0; i < 8; i++) {
    const b = group(g, 19 - i * 5, 0, 17.95)
    b.rotation.y = Math.PI
    const h = i % 2 ? 4.6 : 3.43
    box(b, [0xd86a44, 0xedb860, 0xf5e0ad, 0x58b89b][i % 4], 0, h / 2, 0, 5, h, 7)
    roof(b, 0, h + 0.59, 0, 5.36, 8.38, 0.19)
    box(b, wood, 0, 1.31, 3.592, 1.607, 2.62, 0.2)
    for (const a of [-1, 1]) {
      box(b, cream, a * 1.607, 1.584, 3.58, 1.246, 1.686, 0.2)
      box(b, dark, a * 1.607, 1.584, 3.701, 0.998, 1.449, 0.086)
      box(b, white, a * 1.607, 1.584, 3.75, 0.058, 1.5, 0.068)
    }
    awning(b, 0, 2.785, 4.814, 4.938, 1.524, i % 2 ? red : green, 15)
    plant(b, -2.122, 0, 4.53, 1.313)
  }
  for (const a of [-1, 1]) {
    palm(near, 6.521 * a, -3.46, 7.167, -a * 0.113)
    palm(far, a * 11.85, -5.94, 9.556, -a * 0.165)
    palm(far, 3.224 * a, 13.357, 7.127, a * 0.125)
    tree(far, 16.1 * a, 2.163, 4.738)
    tree(near, 8.542 * a, 9.781, 4.418)
    tree(far, 3.36 * a, -10.374, 5.12)
    pole(g, a * 6.246, 2.422)
  }
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 22; j++) {
      const x = j * 0.569 - 6.25,
        y = (x: number) => 5.871 + 0.037 * x * x + i * 0.191,
        z = 1.54 + i * 0.88
      stick(trim, black, [x, y(x), z], [x + 0.569, y(x + 0.569), z], 0.016)
    }
  for (let i = 0; i < 36; i++) {
    const x = random() * 64 - 32,
      z = random() < 0.5 ? -18 : 23
    ball(g, 0x68ae94, x, -0.5, z, 19, random() * 12 + 8, 12)
    ball(g, white, x, 10.688 + random() * 6, z, 4 + random() * 6, 1.85 + random() * 2, 5)
  }
  // Indonesian flag
  cyl(g, steel, 5.68, 2.731, 1.873, 0.041, 5.462)
  ball(g, gold, 5.68, 5.492, 1.873, 0.145)
  for (let i = 0; i < 18; i++)
    for (let j = 0; j < 2; j++) {
      box(
        g,
        j ? white : 0xf13224,
        5.732 + i * 0.101,
        5.177 - j * 0.511 + Math.sin(i * 0.361) * 0.057,
        1.858 + Math.sin(i * 0.487) * 0.159,
        0.118,
        0.531,
        0.075,
      ).rotation.y = -Math.cos(i * 0.487) * 0.521
    }
  scooter(g, 2.39, 9.538, -0.25, red)
  const m = group(g, -9.823, 0, 1.671)
  m.rotation.y = Math.PI / 2
  shadow(m, 0, 0, 6, 2.3)
  box(m, wood, 0, 0.412, 0, 4.4, 0.824, 1.12)
  crates(m, -1.5, 0.824, 0, 4)
  for (const x of [-2.14, 2.14]) cyl(m, wood, x, 1.467, 0, 0.064, 2.934)
  awning(m, 0, 2.657, 0.974, 4.684, 2.984, gold, 13)
  label(m, 0, 2.948, 1.02, 4.169, 0.608, 'PASAR MELATI', '#106549', '#ffe68c')
}
const white = 0xfff9e9
