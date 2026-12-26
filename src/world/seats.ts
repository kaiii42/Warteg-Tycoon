import { fixtures, tableAt } from './layout'
export const seats = Array.from({ length: 36 }, (_, i) => {
  const [x, z] = fixtures[tableAt(i)]
  const near = i % 4 < 2,
    offset = near ? 0.945 : -0.776
  return {
    type: 'stool' as const,
    x: x - 0.054,
    z: z + offset,
    height: 0.52,
    offset: 0.102,
    yaw: near ? Math.PI : 0,
    entry: { x: x - 1.03, z: z + offset },
    exit: { x: x - 1.03, z: z + offset },
    plate: { x: x - 0.054, z: z + (near ? 0.3 : -0.3), y: 0.9 },
  }
})
