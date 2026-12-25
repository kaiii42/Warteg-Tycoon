import { fixtures } from './layout'
export const seats = ([fixtures.table1, fixtures.table2] as const).map(([x, z]) => ({
  type: 'stool' as const,
  x: x - 0.054,
  z: z + 0.945,
  height: 0.52,
  offset: 0.102,
  yaw: Math.PI,
  entry: { x: 3.04, z: z + 0.945 },
  exit: { x: 3.04, z: z + 0.945 },
  plate: { x: x - 0.054, z: z + 0.275, y: 0.9 },
}))
