import * as T from 'three'
import { surface } from '../world/art'
import { person, type Rig } from '../world/rig'
import type { Look } from '../core/appearance'

// Scene graph joints remain responsible for poses, instances for drawing.
const servingSurface = new T.MeshLambertMaterial({ vertexColors: true })
export function actor(scene: T.Object3D, look: Look) {
  const rig = person(scene, undefined, undefined, undefined, look)
  const parts: { mesh: T.Mesh; color: T.Color; minor: boolean }[] = []
  rig.body.traverse((o) => {
    if (!(o instanceof T.Mesh) || o.material.transparent) return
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
  private bodies: T.Vector3[] = []
  private bodyCount = 0
  cameraLimit(origin: T.Vector3, forward: T.Vector3, distance: number) {
    if (!distance) return 0
    for (let i = 0; i < this.bodyCount; i++) {
      const p = this.bodies[i]
      const dx = origin.x - p.x,
        dz = origin.z - p.z
      const a = forward.x ** 2 + forward.z ** 2
      if (a < 0.001) continue
      const b = dx * forward.x + dz * forward.z
      const disc = b * b - a * (dx * dx + dz * dz - 0.39 ** 2)
      if (disc <= 0) continue
      const hit = (b - Math.sqrt(disc)) / a
      if (hit > 0 && hit < distance && origin.y - forward.y * hit < 2.02) distance = hit
    }
    return distance
  }
  counts = [0, 0, 0]
  constructor(private scene: T.Scene) {}
  begin() {
    this.bodyCount = 0
    this.counts.fill(0)
    for (const m of this.batches.values()) m.count = 0
  }
  visible(a: Actor, eye: T.Vector3, f: T.Frustum, near: number) {
    if (eye.distanceToSquared(a.rig.body.position) < 144)
      this.bodies[this.bodyCount++] = a.rig.body.position
    this.sphere.center.copy(a.rig.body.position).y += 0.97
    const d = eye.distanceTo(this.sphere.center)
    a.lod = level(d, near, a.lod)
    return (a.rig.body.visible =
      d < renderDistance &&
      !(
        d < 1.12 &&
        eye.y < 1.99 &&
        Math.hypot(eye.x - this.sphere.center.x, eye.z - this.sphere.center.z) < 0.31
      ) &&
      f.intersectsSphere(this.sphere))
  }
  submit(a: Actor) {
    this.counts[a.lod]++
    a.rig.body.updateMatrixWorld(true)
    for (const { mesh, color, minor } of a.parts) {
      if ((a.lod === 2 && minor) || (mesh.parent === a.rig.spoon && !a.rig.spoon.visible)) continue
      this.instance(mesh, color)
    }
  }
  // Table settings have independent bounds, including the second plate in a large order.
  table(root: T.Group, frustum: T.Frustum) {
    root.visible = false
    this.sphere.center.copy(root.position)
    if (!frustum.intersectsSphere(this.sphere)) return
    root.updateMatrixWorld(true)
    root.traverse((part) => {
      if (part instanceof T.Mesh) this.instance(part, part.material.color)
    })
  }
  private instance(mesh: T.Mesh, color: T.Color) {
    const geometry = mesh.geometry
    let m = this.batches.get(geometry)
    if (!m || m.count === m.instanceMatrix.count) {
      const next = new T.InstancedMesh(
        geometry,
        geometry.hasAttribute('color') ? servingSurface : surface,
        m ? m.count * 2 : 64,
      )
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
