import type { layouts } from '../world/layout'
import * as T from 'three'
import { households, residentLimit, routine, type Activity } from '../core/residents'
import { actor, turn, type Actor, type Crowd } from './crowd'
import { box, cyl, group, wood, cream } from '../world/art'
import { animate } from '../world/rig'
import type { Quality } from './quality'
function prop(a: Actor, task: Activity) {
  const parent = task === 'rest' || task === 'read' || task === 'tea'
  const assembly = group(a.rig.body)
  if (parent) {
    box(assembly, wood, 0, 0.48, 0, 0.42, 0.08, 0.38)
    box(assembly, wood, 0, 0.23, 0, 0.26, 0.46, 0.25)
  }
  const hand = group(a.rig.limbs[0].hand)
  if (task === 'read') {
    box(hand, cream, 0.18, 0.08, 0.045, 0.46, 0.32, 0.018)
    for (let i = 0; i < 4; i++) box(hand, 0x60635c, 0.18, 0.18 - i * 0.052, 0.031, 0.36, 0.022, 0.012)
  } else if (task === 'water') {
    cyl(hand, 0x4081b3, 0, -0.1, 0.04, 0.122, 0.23)
    cyl(hand, 0x91d7db, 0, -0.08, 0.23, 0.034, 0.28).rotation.x = 1.08
  } else if (task === 'sweep') {
    cyl(hand, wood, 0, -0.24, 0, 0.021, 1.34)
    box(hand, 0xc79045, 0, -0.94, 0, 0.32, 0.15, 0.085)
  } else if (task === 'tea') cyl(hand, 0xb45a29, 0, 0.05, 0.08, 0.063, 0.124)
  else if (task === 'groceries') {
    box(hand, 0xf7c455, 0, -0.18, 0.02, 0.23, 0.34, 0.2)
    cyl(hand, 0x62ab41, 0.04, 0.02, 0, 0.055, 0.16)
  }
  return { hand, assembly }
}
type Resident = {
  a: Actor
  task?: Activity
  tool?: ReturnType<typeof prop>
  sit: number
  travel: number
  next: number
  target?: ReturnType<typeof routine>
}
export class Residents {
  private pool: Resident[] = []
  density = 0
  force?: Activity
  constructor(private scene: T.Scene) {}
  update(
    day: number,
    minute: number,
    rain: number,
    dt: number,
    time: number,
    crowd: Crowd,
    eye: T.Vector3,
    f: T.Frustum,
    q: Quality,
    layout: (typeof layouts)[number],
  ) {
    let visible = 0,
      active = 0
    const count = this.density || residentLimit(q.preset)
    for (let i = 0; i < Math.max(count, this.pool.length); i++) {
      const n = households[i]
      let v = this.pool[i]
      if (!v) {
        const a = actor(this.scene, n.look)
        v = this.pool[i] = { a, sit: 0, travel: 0, next: -1 }
        a.rig.body.visible = false
      }
      const { a } = v,
        r = a.rig,
        b = r.body,
        p = b.position
      if (minute >= v.next || minute < v.next - 1 || this.force !== undefined) {
        v.target = routine(i, day, minute, rain, this.force)
        v.next = minute + 0.11 + i * 0.013
      }
      const target = i < count ? v.target : undefined
      if (!target && !v.task) {
        b.visible = false
        continue
      }
      const porch = n.anchors[2]
      const door = {
        x: porch.x - (n.home.rotation ? 0.45 : 0),
        z: porch.z - (n.home.rotation ? 0 : 0.45),
        yaw: n.home.rotation,
      }
      const goal = target ?? door
      if (!v.task) p.set(door.x, 0.012, door.z)
      const dx = goal.x - p.x,
        dz = goal.z - p.z,
        dist = Math.hypot(dx, dz)
      const moving = dist > 0.035
      const amount = Math.min(dist, dt * 1.12)
      if (moving && v.sit < 0.08) {
        p.x += (dx * amount) / dist
        p.z += (dz * amount) / dist
        v.travel += amount
      }
      const task = target?.activity ?? 'rest'
      if (task !== v.task) {
        v.tool?.assembly.removeFromParent()
        v.tool?.hand.removeFromParent()
        v.task = task
        v.tool = prop(a, task)
      }
      const seated = !moving && ['tea', 'read', 'rest'].includes(task)
      v.sit = T.MathUtils.damp(v.sit, +seated, 10, dt)
      if (!target && !moving) {
        v.task = undefined
        b.visible = false
        continue
      }
      active++
      // Skip animation only when a solid rear wall separates the entire actor from the camera.
      if (eye.z > -7.9 && p.z < -9 && eye.y < 3.25) {
        const x = eye.x + ((p.x - eye.x) * (eye.z + 8)) / (eye.z - p.z)
        if (x > layout.left + 0.8 && x < layout.right - 0.8) {
          b.visible = false
          continue
        }
      }
      if (!crowd.visible(a, eye, f, q.distance)) continue
      visible++
      turn(r, moving ? Math.atan2(dx, dz) : goal.yaw, dt)
      const clock = time + i
      animate(r, clock, {
        sampleHz: a.lod ? q.animation : 0,
        stride: moving ? 0.78 : 0,
        travel: v.travel,
        sit: v.sit,
        hip: 0.61,
        waiting: task === 'talk',
        dine: task === 'tea' && !moving,
        drink: true,
        carry: !moving && ['sweep', 'water', 'groceries'].includes(task),
      })
      const tool = v.tool!
      tool.assembly.visible = v.sit > 0.08
      tool.hand.visible = a.lod !== 2 && (!moving || task === 'groceries')
      if (!moving && task === 'sweep') tool.hand.rotation.z = 0.34 * Math.sin(clock * 3)
      if (!moving && task === 'water') tool.hand.rotation.x = 0.9 + 0.28 * Math.sin(clock * 2)
      crowd.submit(a)
    }
    return { visible, active }
  }
}
