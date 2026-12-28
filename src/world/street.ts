import { infill } from './warteg'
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
  foliage,
  steel,
  stick,
  wood,
} from './art'
import { scooter } from './props'
import { awning } from './warteg'
import { luminous, asphalt } from './art'
import { homes, roads, paths } from './plots'
function neighborhood(g: T.Object3D) {
  for (const a of roads) box(g, asphalt, a.x, -0.124, a.z, a.w, 0.091, a.d)
  for (const a of paths) box(g, 0xe3be8a, a.x, -0.077, a.z, a.w, 0.096, a.d)
  for (const [i, a] of homes.entries()) {
    const p = group(g, a.x, 0, a.z)
    p.rotation.y = a.rotation
    const w = a.width,
      h = a.type === 'terrace' ? 5.45 : 3.16,
      c = [0x69b3a3, 0xebad70, 0x89b7ca, 0xde896b][i % 4],
      tile = [0x8d412e, 0x515f67, 0xc9633a][i % 3]
    box(p, c, 0, h / 2, 0, w, h, a.depth)
    box(p, 0x789842, 0, -0.053, 3.4, 6, 0.094, 2.3)
    box(p, 0xb29e82, 0, -0.022, 3.48, 1.98, 0.067, 2.5)
    for (const side of [-1, 1]) {
      box(p, wood, side * 2, 0.44, 4.365, 1.9, 0.11, 0.065)
      for (let j = 0; j < 6; j++)
        box(p, i % 2 ? cream : wood, side * (1.16 + j * 0.33), 0.38, 4.44, 0.19, 0.82, 0.09)
      for (let j = 0; j < 3; j++)
        foliage(
          p,
          [0x4a883d, 0x829e2e, 0xdc6454][j],
          side * 2.45,
          0.37 + j * 0.19,
          2.93 + j * 0.3,
          0.81,
          0.77,
          0.79,
        )
      if (a.type === 'gable')
        box(p, tile, (side * (w + 0.54)) / 4, h + 0.36, 0, (w + 0.7) * 0.54, 0.19, 5.23).rotation.z =
          -side * 0.37
    }
    if (a.type === 'gable') {
      for (const side of [-1, 1])
        infill(
          p,
          (side * w) / 4,
          h,
          0,
          a.depth,
          w / 2,
          h + 0.36 + 0.135 * Math.tan(0.37),
          0.37,
          (side * Math.PI) / 2,
        )
      box(p, tile, 0, h + 0.36 + (w + 0.54) * 0.25 * Math.tan(0.37), 0, 0.23, 0.23, 5.31)
    } else {
      infill(p, 0, h, 0, w, a.depth, h + 0.32, 0.127)
      box(p, tile, 0, h + 0.32, 0, w + 0.59, 0.24, 5.17).rotation.x = 0.127
      for (let j = 0; j < 12; j++)
        box(p, 0x552e24, (j / 11 - 0.5) * (w + 0.46), h + 0.45, 0, 0.065, 0.07, 5.18).rotation.x = 0.127
    }
    for (let j = 0; j < (h > 4 ? 2 : 1); j++)
      for (const side of [-1, 1]) {
        const door = side === (i % 2 ? 1 : -1),
          x = side * w * 0.23,
          y = (door ? 1.07 : 1.43) + j * 2.56
        box(p, cream, x, y, 2.23, 1.52, door ? 2.24 : 1.52, 0.13)
        box(p, door ? wood : luminous, x, y, 2.32, 1.32, door ? 2.1 : 1.32, 0.08)
        box(p, dark, x, y, 2.373, 0.055, 1.32, 0.06)
        if (door) ball(p, gold, x + 0.46, y, 2.39, 0.11)
      }
    if (h > 4) {
      box(p, cream, 0, 2.59, 2.69, w, 0.16, 1.17)
      box(p, dark, 0, 3.41, 3.21, w, 0.08, 0.08)
      for (let j = 0; j <= 10; j++) box(p, dark, (j / 10 - 0.5) * w, 3, 3.21, 0.05, 0.85, 0.05)
    } else awning(p, 0, 2.47, 3.31, w, 1.16, 0x208067, 11)
    if (a.motorbike) scooter(p, -1.7, 3.39, 0, i % 4 ? green : red)
  }
  for (const x of [-19, -8, 4, 17, 28]) {
    cyl(g, black, x, 2, -16.68, 0.071, 4, 1.4, 8)
    box(g, black, x, 3.96, -16.27, 0.11, 0.1, 0.94)
    box(g, luminous, x, 3.89, -15.91, 0.37, 0.16, 0.61)
  }
  for (let i = 0; i < 5; i++) box(g, cream, -14.2 + i * 0.85, -0.064, -0.32, 0.41, 0.025, 1.55)
}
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
    for (let j = 0; j < 6; j++) {
      const x = j * 0.55,
        y = x * 0.53 - 0.233 * x * x
      const size = Math.sin((j / 6) * Math.PI) * 0.67 + 0.24
      box(b, color, x, y, 0, 0.62, 0.072, 0.154).rotation.z = 0.53 - 0.466 * x
      for (const s of [-1, 1])
        foliage(b, color, x + 0.128, y - 0.108, s * 0.32 * size, 0.76, 0.105, size).rotation.set(
          s * 0.46,
          s * 0.48,
          0.53 - 0.466 * x,
        )
    }
    if (i % 3 === 0) foliage(b, 0x7c8c17, 0.211, -0.235, 0, 0.35, 0.464, 0.35)
  }
}
function tree(root: T.Object3D, x: number, z: number, h: number) {
  cyl(root, wood, x, h / 2, z, 0.212, h, 1.77)
  for (let i = 0; i < 29; i++) {
    const y = h + random() * 2,
      a = x + random() * 5 - 2.5,
      b = z + random() * 4 - 2
    if (i % 4 === 0) stick(root, wood, [x, h * 0.6, z], [a, y, b], 0.084, 2)
    foliage(root, [0x559933, 0x428236, 0x87b83d, 0x76ab32][i % 4], a, y, b, 2.4, 2.02, 2.3)
  }
}
function pole(g: T.Object3D, x: number, z: number) {
  cyl(g, 0x71655a, x, 3.78, z, 0.112, 7.56, 1.6)
  cyl(g, black, x, 1.31, z, 0.17, 2.62)
  for (let i = 0; i < 4; i++) cyl(g, i % 2 ? red : cream, x, i * 0.265 + 1.49, z, 0.173, 0.265)
  box(g, wood, x, 7.12, z, 0.148, 0.122, 2.13)
  for (let i = -1; i <= 1; i++) cyl(g, black, x, 7.32, z + i * 0.88, 0.088, 0.313)
  stick(g, black, [x, 5.58, z], [x, 6.38, z + 1.62])
  ball(g, luminous, x, 6.388, z + 1.68, 0.422, 0.228, 0.89)
}
export function street(
  root: T.Object3D,
  { near, far, fine, trim }: Record<'near' | 'far' | 'fine' | 'trim', T.Group>,
) {
  const g = group(root)
  box(g, 0x887e71, 0, -0.2, 0, 100, 0.22, 80)
  for (let i = 0; i < 33; i++)
    for (let j = 0; j < 4; j++) {
      if (Math.abs(i - 16 + 12.5) < 2) continue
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
    if (Math.abs(i * 0.674 - 1.5) > 2)
      box(g, i % 2 ? 0xf4e1bd : 0x4a4941, i * 0.674 - 14, -0.057, 3.068, 0.655, 0.162, 0.194)
  for (let i = -12; i < 12; i++) box(g, cream, i * 2, -0.068, 6, 1.04, 0.016, 0.082)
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
  neighborhood(g)
  box(g, 0xd6af85, 0, -0.066, 11.75, 44, 0.124, 5.6)
  box(g, 0x655644, 0, -0.072, 8.8, 44, 0.046, 0.19)
  for (let j = -22; j < 23; j++) box(g, j % 2 ? cream : black, j, -0.059, 9, 0.136 + 0.84, 0.145, 0.17)
  box(g, 0x738f46, 12, -0.068, -4, 34, 0.11, 8)
  box(g, 0x689642, -7.8, -0.068, -4.5, 4.7, 0.11, 8)
  for (let x = -4; x < 29; x++) box(g, wood, x, 0.24, -8.24, 0.08, 0.49, 0.08)
  box(g, wood, 12, 0.42, -8.24, 34, 0.08, 0.092)
  for (const x of [-13.5, 11.5]) {
    box(g, wood, x, 0.5, 10, 2.3, 0.13, 0.46)
    for (const v of [-0.85, 0.85]) box(g, black, x + v, 0.25, 10, 0.1, 0.5, 0.4)
    cyl(g, green, x + 1.61, 0.42, 10, 0.32, 0.84)
    cyl(g, dark, x + 1.61, 0.85, 10, 0.35, 0.09)
  }
  for (let i = 0; i < 5; i++) box(g, cream, 2.5, -0.068, 3.83 + i * 1.1, 2.2, 0.02, 0.46)
  cyl(g, steel, 16.9, 1.32, 9.4, 0.048, 2.64)
  label(g, 16.9, 2.28, 9.49, 0.74, 0.74, 'P', '#126395', '#ffffff').rotation.y = Math.PI
  for (const a of [-1, 1]) {
    palm(near, a < 0 ? -8 : 19, -8.91, 7.167, -a * 0.1)
    palm(far, -3.5 + 5 * a, 13.357, 7.127, a * 0.125)
    tree(far, 17.6 * a, 2.163, 4.738)
    tree(near, -1 + 7.5 * a, 9.781, 5.07)

    pole(g, a * 7.43, 0.69)
  }
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 22; j++) {
      const x = j * 0.675 - 7.43,
        y = (x: number) => 5.871 + 0.037 * x * x + i * 0.191,
        z = -0.19 + i * 0.88
      stick(trim, black, [x, y(x), z], [x + 0.675, y(x + 0.569), z], 0.016)
    }
  for (let i = 0; i < 36; i++) {
    const x = random() * 64 - 32,
      z = random() < 0.5 ? -33 : 23
    foliage(g, 0x68ae94, x, -0.5, z > 0 ? 30 : z, 19, random() * 12 + 8, 12)
  }
  // Indonesian flag
  cyl(g, steel, 7.02, 2.731, 1.12, 0.041, 5.462)
  ball(g, gold, 7.02, 5.492, 1.12, 0.145)
  for (let i = 0; i < 18; i++)
    for (let j = 0; j < 2; j++) {
      box(
        g,
        j ? white : 0xf13224,
        7.072 + i * 0.101,
        5.177 - j * 0.511 + Math.sin(i * 0.361) * 0.057,
        1.105 + Math.sin(i * 0.487) * 0.159,
        0.118,
        0.531,
        0.075,
      ).rotation.y = -Math.cos(i * 0.487) * 0.521
    }
  scooter(g, 15.85, 10, -0.25, red)
  scooter(g, -15.86, 10, 0.12, green)
}
const white = 0xfff9e9
