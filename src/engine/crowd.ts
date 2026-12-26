import * as T from 'three'
import { surface } from '../world/art'
import { person, type Rig } from '../world/rig'
import type { Look } from '../core/appearance'

// Scene graph joints remain responsible for poses, instances for drawing.
// Capture only the body. Food, shadows and utensils keep their own materials.
export function actor(scene: T.Object3D, look: Look) {
  const rig = person(scene, undefined, undefined, undefined, look)
  const parts: { mesh: T.Mesh; color: T.Color; minor: boolean }[] = []
  rig.body.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.material.transparent || o.parent === rig.spoon) return
    o.updateMatrix()
    o.matrixAutoUpdate = false
    o.visible = false
    parts.push({ mesh: o, color: o.material.color, minor: o.scale.length() < 0.23 })
  })
  return { rig, parts, look, lod: 0 }
}
export type Actor = ReturnType<typeof actor>
export const renderDistance = 76
export function level(d: number, near: number, previous: number) {
  const a = near + (previous === 0 ? 1 : -1),
    b = near + 10 + (previous === 2 ? -2 : 2)
  return d < a ? 0 : d < b ? 1 : 2
}
export class Crowd {
  private batches = new Map<T.BufferGeometry, T.InstancedMesh>()
  private sphere = new T.Sphere(new T.Vector3(), 1.25)
  counts = [0, 0, 0]
  constructor(private scene: T.Scene) {}
  begin() {
    this.counts.fill(0)
    for (const m of this.batches.values()) m.count = 0
  }
  visible(a: Actor, eye: T.Vector3, f: T.Frustum, near: number) {
    this.sphere.center.copy(a.rig.body.position).y += 0.97
    const d = eye.distanceTo(this.sphere.center)
    a.lod = level(d, near, a.lod)
    return (a.rig.body.visible = d < renderDistance && f.intersectsSphere(this.sphere))
  }
  submit(a: Actor) {
    this.counts[a.lod]++
    a.rig.body.updateMatrixWorld(true)
    for (const { mesh, color, minor } of a.parts) {
      if (a.lod === 2 && minor) continue
      const geometry = mesh.geometry
      let m = this.batches.get(geometry)
      if (!m || m.count === m.instanceMatrix.count) {
        const next = new T.InstancedMesh(geometry, surface, m ? m.count * 2 : 64)
        next.instanceMatrix.setUsage(T.DynamicDrawUsage)
        next.count = m?.count ?? 0
        if (m) {
          next.instanceMatrix.array.set(m.instanceMatrix.array)
          if (m.instanceColor) {
            next.setColorAt(0, color)
            next.instanceColor!.array.set(m.instanceColor.array)
          }
          m.removeFromParent()
          m.dispose()
        }
        // The entire batch was already tested against conservative per-character spheres.
        next.frustumCulled = false
        this.scene.add(next)
        this.batches.set(geometry, next)
        m = next
      }
      m.setMatrixAt(m.count, mesh.matrixWorld)
      m.setColorAt(m.count++, color)
    }
  }
  finish() {
    for (const m of this.batches.values()) {
      m.visible = m.count > 0
      if (m.visible) {
        m.instanceMatrix.needsUpdate = true
        m.instanceColor!.needsUpdate = true
      }
    }
  }
}
export function turn(rig: Rig, yaw: number, dt: number) {
  const p = rig.body.rotation
  const delta = yaw - p.y
  p.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 14))
}
