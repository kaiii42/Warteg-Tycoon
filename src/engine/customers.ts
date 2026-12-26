import * as T from 'three'
import type { Quality } from './quality'
import { pose } from '../core/business'
import type { State } from '../core/game'
import { green, red } from '../world/art'
import { animate, person } from '../world/rig'
import { seats } from '../world/seats'
import { Plate, serving } from './dishes'

export class Customers {
  private models = new Map<number, ReturnType<Customers['make']>>()
  constructor(private scene: T.Scene) {}
  private make(i: number) {
    const scene = this.scene,
      seat = seats[i]
    const a = person(scene, i % 2 ? green : red, i % 3 ? 0x433754 : 0x3e5783)
    const meal = new Plate(),
      cup = serving('teh')
    meal.root.scale.setScalar(0.786)
    scene.add(meal.root)
    a.limbs[0].hand.add(cup)
    cup.position.set(0, -0.075, 0.022)
    cup.scale.setScalar(0.92)
    return { a, meal, cup, seat, last: -1, phase: '' }
  }
  get visible() {
    let n = 0
    for (const v of this.models.values()) if (v.a.body.visible) n++
    return n
  }
  update(s: State | undefined, eye: T.Vector3, q: Quality) {
    if (s)
      for (let i = 0; i < s.business.dirty.length; i++)
        if (!this.models.has(i) && (s.business.dirty[i] || s.business.queue.some((c) => c.table === i)))
          this.models.set(i, this.make(i))
    this.models.forEach((model, i) => {
      const { a, meal, cup, seat } = model
      const c = s?.business.queue.find((c) => c.table === i)
      const dirty = s?.business.dirty[i]
      const dining = c?.stage === 'eating',
        carry = c?.stage === 'served' || (c?.stage === 'seating' && c.elapsed < 3.16)
      const drink = dining && c.order.includes('teh') && c.elapsed > 4
      const root = meal.root
      if (eye.z > 13.8 || (!c && !dirty)) {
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
        meal.set(
          dirty || !c ? [] : c.order.filter((d) => !drink || d !== 'teh'),
          c?.qualities ?? [],
          dirty,
        )
      }
      a.body.visible = !!c
      if (!c) {
        model.phase = ''
        return
      }
      const phase = c.id + c.stage + drink + carry
      const refresh =
        phase !== model.phase || c.elapsed < model.last || c.elapsed - model.last >= 1 / q.animation
      if (!refresh) {
        a.body.visible = eye.distanceToSquared(a.body.position) <= q.distance ** 2
        return
      }
      const p = pose(c)
      a.body.position.set(p.x, 0, p.z)
      a.body.rotation.y = p.yaw
      a.body.visible = eye.distanceToSquared(a.body.position) <= q.distance ** 2
      if (!a.body.visible) return
      model.last = c.elapsed
      model.phase = phase
      cup.visible = drink
      const lift = animate(a, c.elapsed, {
        stride: p.walk,
        sit: p.sit,
        hip: seat.height + seat.offset,
        carry,
        waiting: c.stage === 'waiting',
        dine: dining,
        drink,
      })
      cup.rotation.x = -lift * 0.7
    })
  }
}
