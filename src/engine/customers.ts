import * as T from 'three'
import type { Quality } from './quality'
import { pose } from '../core/business'
import type { State } from '../core/game'
import { guestLooks } from '../core/appearance'
import { actor, type Crowd } from './crowd'
import { approachTime } from '../world/route'
import { animate } from '../world/rig'
import { seats } from '../world/seats'
import { Plate, serving } from './dishes'

export class Customers {
  private leaving: { model: ReturnType<typeof actor>; distance: number }[] = []
  private session?: State
  private models = new Map<number, ReturnType<Customers['make']>>()
  constructor(private scene: T.Scene) {}
  private make(i: number, identity: number) {
    const scene = this.scene,
      seat = seats[i]
    const model = actor(scene, guestLooks[identity]),
      a = model.rig
    const meal = new Plate(),
      cup = serving('teh')
    meal.root.scale.setScalar(0.786)
    scene.add(meal.root)
    a.limbs[0].hand.add(cup)
    cup.position.set(0, -0.075, 0.022)
    cup.scale.setScalar(0.92)
    return { model, identity, leaving: false, a, meal, cup, seat, last: -1, phase: '', plated: '' }
  }
  get visible() {
    let n = 0
    for (const v of this.models.values()) if (v.a.body.visible) n++
    return n
  }
  update(
    s: State | undefined,
    eye: T.Vector3,
    q: Quality,
    crowd: Crowd,
    frustum: T.Frustum,
    offset: number,
    dt: number,
  ) {
    if (s !== this.session) {
      for (const a of this.leaving) a.model.rig.body.removeFromParent()
      this.leaving = []
      this.models.forEach((v) => {
        v.leaving = false
        v.phase = v.plated = ''
      })
      this.session = s
    }
    // Release the seat immediately. Walk former guests behind the shops before retiring their visual.
    for (let i = this.leaving.length - 1; i >= 0; i--) {
      const row = this.leaving[i],
        a = row.model,
        rig = a.rig,
        d = (row.distance += dt * 1.54)
      const p = rig.body.position
      p.x = 3.26 + Math.max(0, Math.min(15, d - 3.74))
      p.z = 7.982 + Math.min(3.74, d) + Math.max(0, d - 18.74)
      const target = d < 3.74 || d >= 18.74 ? 0 : Math.PI / 2
      rig.body.rotation.y += (target - rig.body.rotation.y) * (1 - Math.exp(-dt * 11))
      if (p.z > 28 && (!frustum.containsPoint(p) || eye.distanceToSquared(p) > 34 ** 2)) {
        rig.body.removeFromParent()
        this.leaving.splice(i, 1)
        continue
      }
      if (crowd.visible(a, eye, frustum, q.distance)) {
        animate(rig, d / 1.54, { travel: d, stride: 0.88 })
        crowd.submit(a)
      }
    }
    if (s)
      for (const [i, v] of this.models) {
        if (v.leaving && !s.business.queue.some((c) => c.table === i)) {
          const extra = actor(this.scene, v.model.look)
          this.leaving.push({ model: extra, distance: 0 })
          v.leaving = false
        }
      }
    if (s)
      for (let i = 0; i < s.business.dirty.length; i++) {
        const c = s.business.queue.find((c) => c.table === i),
          old = this.models.get(i)
        if (!c && !s.business.dirty[i]) continue
        const identity = c ? (c.id - 1) % guestLooks.length : (old?.identity ?? 0)
        if (old?.identity !== identity) {
          old?.a.body.removeFromParent()
          old?.meal.root.removeFromParent()
          this.models.set(i, this.make(i, identity))
        }
      }
    this.models.forEach((model, i) => {
      const { a, meal, cup, seat } = model
      const c = s?.business.queue.find((c) => c.table === i)
      const dirty = s?.business.dirty[i]
      model.leaving = c?.stage === 'leaving'
      const dining = c?.stage === 'eating',
        carry =
          c?.stage === 'served' || (c?.stage === 'seating' && c.elapsed < approachTime(c.table) - 0.84)
      const drink = dining && c.order.includes('teh') && c.elapsed > 5.33
      const phase = String(c?.id) + c?.stage + drink + carry
      const root = meal.root
      if (!c && !dirty) {
        a.body.visible = root.visible = false
        model.phase = ''
        return
      }
      root.visible = !!(dirty || dining || carry || c?.stage === 'seating')
      if (root.visible) {
        const target = carry ? a.mount : a.body.parent!
        if (root.parent !== target) target.add(root)
        if (carry) root.position.set(0, 0, 0)
        else root.position.copy(seat.plate)
        const key = dirty ? 'dirty' : phase
        if (model.plated !== key) {
          model.plated = key
          meal.set(
            dirty || !c ? [] : c.order.filter((d) => !drink || d !== 'teh'),
            c?.qualities ?? [],
            dirty,
          )
        }
        if (!carry) crowd.table(root, frustum)
      }
      a.body.visible = !!c
      if (!c) {
        model.phase = 'dirty'
        return
      }
      const p = pose(c, offset)
      a.body.position.set(p.x, 0, p.z)
      a.body.rotation.y = p.yaw
      if (!crowd.visible(model.model, eye, frustum, q.distance)) return
      const t = c.elapsed + offset
      if (
        model.model.lod < 2 ||
        model.phase !== phase ||
        t < model.last ||
        t - model.last >= 1 / q.animation
      ) {
        model.phase = phase
        model.last = t
        cup.visible = drink
        const lift = animate(a, t, {
          sampleHz: model.model.lod ? q.animation : 0,
          travel: p.travel,
          stride: p.walk,
          sit: p.sit,
          hip: seat.height + seat.offset,
          carry,
          waiting: c.stage === 'waiting',
          dine: dining,
          drink,
          blend: Math.max(0, Math.min(1, t * 3, (8 - t) * 3)),
        })
        cup.rotation.x = -lift * 0.7
      }
      crowd.submit(model.model)
    })
  }
}
