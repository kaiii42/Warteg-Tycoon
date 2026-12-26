export type Lot = { x: number; z: number; w: number; d: number }
export const expansion = { x: 12, z: -4, w: 34, d: 8 }
export const roads: Lot[] = [
  { x: 5, z: 6, w: 60, d: 5.7 },
  { x: -12.5, z: -4, w: 4, d: 18 },
  { x: 31.7, z: -4, w: 3.4, d: 18 },
  { x: 4, z: -13, w: 60, d: 4 },
  { x: -2, z: -21, w: 1.6, d: 12 },
]
export const paths = [
  { x: 5, z: 2.92, w: 58, d: 0.44 },
  { x: 5, z: 11.9, w: 58, d: 1.8 },
  { x: -15.4, z: -5, w: 1.4, d: 13 },
  { x: -9.6, z: -5, w: 1.4, d: 13 },
  { x: 4, z: -15.86, w: 58, d: 1.6 },
  { x: 9, z: -10.06, w: 49, d: 1.6 },
]
export function overlaps(a: Lot, b: Lot) {
  return 2 * Math.abs(a.x - b.x) < a.w + b.w && 2 * Math.abs(a.z - b.z) < a.d + b.d
}
function plot(i: number, x: number, z: number, east = false) {
  const width = 4.7 + (i % 3) * 0.39,
    depth = 4.42
  const bounds = { x, z, w: east ? depth : width, d: east ? width : depth }
  const yard = { x: x + (east ? 3.4 : 0), z: z + (east ? 0 : 3.4), w: east ? 2.3 : 6, d: east ? 6 : 2.3 }
  const access = { x: east ? -15.4 : x, z: east ? z : -15.86 }
  const fence = [-1, 1].map((a) => ({
    x: x + (east ? 4.44 : 2 * a),
    z: z + (east ? 2 * a : 4.44),
    w: east ? 0.09 : 1.9,
    d: east ? 1.9 : 0.09,
  }))
  const motorbike =
    i % 2 === 0
      ? {
          x: x + (east ? 3.39 : -1.7),
          z: z + (east ? 1.7 : 3.39),
          w: east ? 0.71 : 1.8,
          d: east ? 1.8 : 0.71,
        }
      : undefined
  return {
    x,
    z,
    width,
    depth,
    bounds,
    footprint: { x, z, w: 6.25, d: 6.25 },
    yard,
    access,
    fence,
    motorbike,
    rotation: east ? Math.PI / 2 : 0,
    entrance: east ? 'east' : 'south',
    setback: 2.2,
    type: i % 3 === 2 ? 'terrace' : i % 3 ? 'gable' : 'bungalow',
  }
}
export const homes = [
  ...[-20, -12, -6, 2, 9, 16, 23, 30].map((x, i) => plot(i, x, -21.45)),
  plot(8, -21, -7.86, true),
  plot(9, -21, -1.3, true),
]
export function validatePlots(plots = homes) {
  const errors: string[] = []
  for (const [i, a] of plots.entries()) {
    const where = 'Plot ' + (i + 1) + ' (' + a.x + ', ' + a.z + ')'
    if (a.bounds.w > a.footprint.w || a.bounds.d > a.footprint.d)
      errors.push(where + ' exceeds footprint')
    for (const lot of [a.bounds, a.yard, ...a.fence]) {
      if (roads.some((b) => overlaps(lot, b))) errors.push(where + ' overlaps road')
      if (paths.some((b) => overlaps(lot, b))) errors.push(where + ' overlaps path')
      if (overlaps(lot, expansion)) errors.push(where + ' inside restaurant expansion')
      if (plots.some((b) => a !== b && (overlaps(lot, b.bounds) || overlaps(lot, b.yard))))
        errors.push(where + ' overlaps another building or yard')
    }
  }
  return errors
}
