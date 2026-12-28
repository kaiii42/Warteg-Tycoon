import { floor, type Station } from './layout'
import { group, box, steel, black, cyl, cream, wood, stick, red } from './art'
import type { Object3D } from 'three'
export function workspace(tier: number, key: Station, oven = false) {
  const [x, z] = floor(tier)[key],
    small = tier === 1
  const bench = key.startsWith('bench')
  const base = oven
    ? 0.49
    : key === 'sink'
      ? 1
      : key === 'rice'
        ? 1.426
        : key === 'stove'
          ? 1.31
          : key === 'mortar'
            ? 1.12
            : bench
              ? 1.094
              : 1.05
  return {
    x:
      x +
      (bench
        ? 0.28
        : key === 'stove' && !small && !oven
          ? -0.39
          : key === 'mortar' && !small
            ? -0.3
            : 0),
    z: z + (oven ? 1.025 : bench ? 0.14 : 0),
    cameraHeight: oven ? 0.35 : 0.78,
    cameraDepth: oven ? 1.22 : 0.79,
    target: oven ? 0.062 : 0.085,
    base,
    radius: small ? 0.32 : 0.34,
  }
}
export function equipmentAt(root: Object3D, tier: number) {
  for (const key of ['sink', 'rice', 'prep', 'stove', 'mortar'] as const) {
    const { x, z, base, radius } = workspace(tier, key),
      g = group(root, x, base, z)
    if (key === 'mortar') {
      cyl(g, black, 0, -0.075, 0, tier === 1 ? 0.28 : 0.332, 0.17, 0.55)
      cyl(g, red, 0, 0.012, 0, 0.217, 0.01)
    } else if (key === 'sink') {
      const w = tier === 1 ? 0.71 : 1.29
      box(g, steel, 0, -0.02, 0, w, 0.04, 0.65)
      for (const a of [-1, 1]) {
        box(g, steel, a * (w / 2 - 0.018), 0.056, 0, 0.036, 0.112, 0.65)
        box(g, steel, 0, 0.056, a * 0.308, w - 0.072, 0.112, 0.034)
      }
      cyl(g, steel, 0, 0.263, -0.39, 0.03, 0.6)
      box(g, steel, 0, 0.54, -0.195, 0.064, 0.06, 0.41)
      cyl(g, steel, 0, 0.485, 0, 0.032, 0.1)
    } else if (key === 'prep')
      box(g, 0xcd7c3d, 0, -0.045, 0, tier === 1 ? 0.88 : 1.16, 0.09, 0.63, 0.024)
    else if (key === 'rice') {
      cyl(g, cream, 0, -0.233, 0, 0.326, 0.466, 0.89)
      cyl(g, black, 0, -0.002, 0, 0.302, 0.009)
      box(g, red, 0, -0.18, 0.316, 0.14, 0.07, 0.044)
    } else {
      box(g, steel, 0, -0.28, 0, tier === 1 ? 0.96 : 1.06, 0.14, 0.79)
      cyl(g, black, 0, -0.18, 0, 0.27, 0.07)
      cyl(g, 0x413c38, 0, -0.074, 0, radius + 0.025, 0.148, 0.62)
      for (let i = 0; i < 28; i++) {
        const a = (i * Math.PI) / 14
        box(
          g,
          black,
          Math.sin(a) * (radius + 0.012),
          0.026,
          Math.cos(a) * (radius + 0.012),
          0.083,
          0.063,
          0.027,
        ).rotation.y = a
      }
      stick(g, wood, [radius + 0.014, 0.026, 0], [0.54, 0.09, 0], 0.034)
    }
  }
}
