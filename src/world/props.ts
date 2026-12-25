import { Object3D } from 'three'
import {
  ball,
  black,
  box,
  cream,
  cyl,
  gold,
  green,
  group,
  mint,
  random,
  red,
  shadow,
  steel,
  stick,
  wood,
} from './art'
export function plant(root: Object3D, x: number, y: number, z: number, s: number, pot = 0xb94e2c) {
  const p = group(root, x, y, z)
  p.scale.setScalar(s)
  shadow(p, 0, 0, 1.24, 0.93)
  cyl(p, pot, 0, 0.26, 0, 0.34, 0.52, 0.72)
  cyl(p, pot, 0, 0.48, 0, 0.374, 0.115)
  cyl(p, 0x503321, 0, 0.54, 0, 0.31, 0.023)
  for (let i = 0; i < 18; i++) {
    const v = group(p, 0, 0.53, 0)
    v.rotation.y = i * 2.4
    const h = 0.52 + random() * 0.82
    const c = [0x207749, 0x70b12a, 0x318f38, 0x96c83b][i % 4]
    v.rotation.z = (i % 3) * 0.39 + 0.15
    stick(v, 0x538937, [0, 0, 0], [0, h, 0], 0.016)
    ball(v, c, 0, h * 0.73, 0, 0.27, h * 0.87, 0.084).rotation.y = 0.4
    stick(v, 0x99c73e, [0.014, h * 0.32, 0.04], [0.014, h * 1.12, 0.04], 0.006)
  }
}
export function stool(p: Object3D, x: number, z: number, c = red) {
  shadow(p, x, z, 0.91, 0.74)
  cyl(p, c, x, 0.47, z, 0.288, 0.1, 0.99)
  cyl(p, c, x, 0.386, z, 0.24, 0.095, 1.13)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      stick(p, c, [x + 0.19 * a, 0.02, z + 0.19 * b], [x + 0.13 * a, 0.4, z + 0.13 * b], 0.053, 1.1)
      box(p, c, x + 0.17 * a, 0.15, z, 0.04, 0.038, 0.35)
    }
}
export function scooter(root: Object3D, x: number, z: number, angle: number, c = red) {
  const p = group(root, x, 0, z)
  p.rotation.y = angle
  p.scale.setScalar(1.23)
  shadow(p, 0, 0, 2.63, 0.92)
  for (const a of [-1, 1]) {
    const t = group(p, 0.624 * a, 0.268, 0)
    for (const [r, d, col] of [
      [0.265, 0.155, black],
      [0.178, 0.177, steel],
      [0.138, 0.18, black],
      [0.059, 0.21, steel],
    ]) {
      cyl(t, col, 0, 0, 0, r, d, 1, 24).rotation.x = Math.PI * 0.5
    }
    for (let i = 0; i < 4; i++) box(t, steel, 0, 0, 0, 0.31, 0.022, 0.19).rotation.z = i * 0.7854
    stick(p, steel, [0.638, 0.26, 0.11], [0.437, 0.96, 0.11], 0.037)
  }
  box(p, black, -0.11, 0.29, 0, 1.18, 0.106, 0.42, 0.047)
  ball(p, c, -0.45, 0.513, 0, 1.11, 0.52, 0.542)
  ball(p, 0x302728, -0.428, 0.783, 0, 1.04, 0.19, 0.51)
  box(p, black, -0.526, 0.326, 0.2, 0.69, 0.158, 0.157, 0.055)
  box(p, steel, -0.58, 0.355, 0.28, 0.51, 0.082, 0.035, 0.012)
  ball(p, c, 0.435, 0.665, 0, 0.28, 0.79, 0.49).rotation.z = 0.31
  ball(p, c, 0.64, 0.51, 0, 0.626, 0.134, 0.273)
  ball(p, c, 0.573, 1.025, 0, 0.38, 0.242, 0.503)
  ball(p, cream, 0.701, 1.045, 0, 0.176, 0.174, 0.304)
  ball(p, 0xffaf13, -0.916, 0.664, 0, 0.12, 0.102, 0.32)
  box(p, black, 0.52, 1.044, 0, 0.057, 0.05, 0.815)
  for (const a of [-1, 1]) {
    stick(p, black, [0.55, 1.06, a * 0.28], [0.527, 1.282, a * 0.399], 0.014)
    ball(p, black, 0.52, 1.282, a * 0.397, 0.11, 0.1, 0.158)
    ball(p, cream, -0.44, 0.58, a * 0.266, 0.45, 0.035, 0.024).rotation.z = -0.12
  }
}
export { person } from './rig'
export function bowl(p: Object3D, x: number, y: number, z: number, c: number, food: number, r = 0.22) {
  cyl(p, c, x, y + 0.09, z, r, 0.17, 0.55)
  ball(p, food, x, y + 0.168, z, r * 1.85, 0.133, r * 1.85)
}
export function bottles(p: Object3D, x: number, y: number, z: number, n: number) {
  for (let i = 0; i < n; i++) {
    const c = [red, gold, 0x523127, green][i % 4],
      h = 0.247 + 0.115 * random(),
      a = x + i * 0.163
    cyl(p, c, a, y + h / 2, z, 0.07, h, 0.99, 10)
    cyl(p, cream, a, y + h * 0.49, z, 0.071, h * 0.42)
    cyl(p, c, a, y + h + 0.026, z, 0.031, 0.066, 2.15)
    cyl(p, i % 2 ? red : cream, a, y + h + 0.08, z, 0.029, 0.061)
  }
}
export function crates(p: Object3D, x: number, y: number, z: number, n: number) {
  for (let i = 0; i < n; i++) {
    const g = group(p, x + i * 0.996, y, z)
    box(g, wood, 0, 0.166, 0, 0.955, 0.315, 0.749)
    for (let j = 0; j < 3; j++) box(g, 0xe2934b, 0, 0.063 + j * 0.108, 0.378, 0.949, 0.081, 0.027)
    for (let j = 0; j < 30; j++)
      ball(
        g,
        [red, 0x9abd2b, gold, mint][i % 4],
        ((j % 6) - 2.5) * 0.145,
        0.36 + random() * 0.08,
        (Math.floor(j / 6) - 2) * 0.133,
        0.166,
      )
  }
}
