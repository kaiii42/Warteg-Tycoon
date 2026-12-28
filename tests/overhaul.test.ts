import { describe, it, expect } from 'vitest'
import * as T from 'three'
import { animate, person } from '../src/world/rig'
import { seats } from '../src/world/seats'
import { pose } from '../src/world/route'
import { nearest } from '../src/world/layout'
import { initial } from '../src/core/game'
import { type Guest, validBusiness } from '../src/core/business'
import { contents, Plate, model, zones } from '../src/engine/dishes'
import { dishes, plate, startBatch, portions } from '../src/core/kitchen'
import { execute } from '../src/devtools/trainer'
import { decode } from '../src/save/store'
import { chapter, inspect, mark, observe, nextTask } from '../src/core/guide'
import { bindings, bind, key, lookup, defaults } from '../src/core/bindings'
import { promptText, hint } from '../src/ui/guide'
import { objective } from '../src/ui/shop'

describe('articulated character', () => {
  it('keeps torso scale and seated feet stable through eating and return to idle', () => {
    const r = person(new T.Group())
    const scale = r.tunic.scale.clone()
    expect(scale.z).toBeLessThan(0.19)
    const initialKnee = r.limbs[0].knee.position.clone()
    for (let i = 0; i < 120; i++)
      animate(r, i / 10, { sit: 1, hip: seats[0].height + seats[0].offset, dine: true, drink: i > 60 })
    r.body.updateMatrixWorld()
    expect(r.pelvis.position.y).toBeCloseTo(0.622)
    for (const l of r.limbs) {
      const foot = l.foot.getWorldPosition(new T.Vector3())
      expect(foot.y).toBeCloseTo(0.08)
      expect(foot.z).toBeGreaterThan(0.32)
      expect(l.knee.rotation.x).toBeGreaterThan(1)
    }
    expect(r.limbs[0].knee.position).toEqual(initialKnee)
    animate(r, 0)
    expect(r.tunic.scale).toEqual(scale)
    expect(r.pelvis.position.y).toBeCloseTo(0.845)
    expect(r.limbs[0].knee.rotation.x).toBe(0)
    expect(r.spoon.visible).toBe(false)
  })
  it('enters and exits each seat continuously, facing its own table', () => {
    for (const table of [0, 1]) {
      const c: Guest = {
        table,
        id: 1,
        stage: 'seating',
        elapsed: 0,
        rating: 99,
        order: ['nasi', 'ayam'],
        total: 17000,
      }
      let prev = pose(c)
      for (const stage of ['seating', 'eating', 'leaving'] as const) {
        c.stage = stage
        for (let i = 0; i <= (stage === 'seating' ? 80 : 160); i++) {
          c.elapsed = i / 20
          const p = pose(c)
          expect(Math.hypot(p.x - prev.x, p.z - prev.z)).toBeLessThan(0.19)
          if (stage === 'eating') {
            expect(p.sit).toBe(1)
            expect(p.yaw).toBe(Math.PI)
            expect(p.z).toBeCloseTo(seats[table].z)
          }
          prev = p
        }
      }
    }
  })
})
describe('portion rendering', () => {
  it('keeps one visual per portion, shares geometry and removes stale servings', () => {
    const k = initial().kitchen,
      meal = new Plate()
    k.trays.nasi = { count: 3, quality: 90 }
    k.trays.ayam = { count: 1, quality: 91 }
    plate(k, 'nasi')
    plate(k, 'ayam')
    function visible() {
      meal.set(contents(k.plate))
      const names: string[] = []
      meal.root.traverseVisible((o) => {
        if (o.name) names.push(o.name)
      })
      return names
    }
    expect(visible()).toEqual(['nasi', 'ayam'])
    expect(visible()).toEqual(['nasi', 'ayam'])
    expect(k.trays.ayam).toBeUndefined()
    expect(plate(k, 'ayam')).toBe(false)
    plate(k, 'nasi')
    expect(visible()).toEqual(['nasi', 'nasi', 'ayam'])
    plate(k, 'ayam', true)
    expect(visible()).toEqual(['nasi', 'nasi'])
    plate(k, 'nasi', true)
    plate(k, 'nasi', true)
    expect(visible()).toEqual([])
    expect(k.plates).toBe(4)
    expect(portions(k.trays)).toBe(4)
    for (const d of dishes) {
      const geo = model(d)
      expect(model(d)).toBe(geo)
      geo.computeBoundingBox()
      expect(geo.boundingBox!.min.y).toBeGreaterThan(-0.005)
      expect(geo.boundingBox!.max.x).toBeLessThan(0.112)
    }
  })
  it('keeps centers separate and inside the rim across all supported plate loads', () => {
    for (let n = 1; n <= 8; n++) {
      const layout = zones(n)
      for (const p of layout) {
        expect(Math.hypot(p.x, p.z) + 0.11 * p.size).toBeLessThan(0.278)
        for (const q of layout)
          if (p !== q) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(0.209 * p.size)
      }
    }
  })
  it('refuses a batch that would strand ingredients when its tray is full', () => {
    const k = initial().kitchen
    k.trays.nasi = { count: 21, quality: 75 }
    expect(startBatch(k, 'nasi')).toBe(false)
    expect(k.stock.rice).toBe(800)
  })
})
describe('context and guidance', () => {
  it('keeps an unrelated cleanup objective separate from the display prompt', () => {
    const s = initial()
    s.business.dirty[0] = true
    s.kitchen.plates--
    const p = { x: -0.45, z: -2 }
    expect(nearest(p, Math.PI)).toBe('display')
    expect(nearest(p, Math.PI, 0.86)).toBeUndefined()
    expect(nearest(p, Math.PI / 2)).toBeUndefined()
    expect(nearest(p, 0)).toBe('mortar')
    expect(nearest(p, Math.PI, -0.2, 0.4)).toBeUndefined()
    expect(objective(s)).toContain('Table')
    expect(promptText(s, 'display')).toBe('Display case')
    expect(nearest({ x: 1.2, z: -1.65 }, Math.PI)).toBe('till')
  })
  it('tracks events out of order and migrates old saves without replaying the introduction', () => {
    const s = initial()
    const old = decode({ ...s, version: 3, guide: undefined })
    expect(old.guide.enabled).toBe(false)
    old.guide.enabled = true
    inspect(old, 'rice')
    inspect(old, 'table1')
    mark(old, 'look', 'move')
    expect(nextTask(old)).toBe('display')
    inspect(old, 'display')
    inspect(old, 'pantry')
    expect(chapter(old)).toBe(2)
    old.player.z = 2
    observe(old)
    expect(old.guide.done).toContain('outside')
    expect(decode(JSON.parse(JSON.stringify(old)))).toEqual(old)
    expect(() => decode({ ...s, guide: { ...s.guide, done: ['invalid'] } })).toThrow()
  })
  it('updates guidance and input together on key swaps', () => {
    const s = initial()
    s.guide.enabled = true
    try {
      expect(bind('forward', 'KeyE')).toBe(true)
      expect(key('use')).toBe('W')
      expect(lookup('KeyW')).toBe('use')
      expect(hint(s, false)).toContain('E A S D')
      expect(hint(s, true)).toContain('Joystick')
      expect(bind('use', 'Escape')).toBe(false)
    } finally {
      Object.assign(bindings, defaults)
    }
  })
  it('supports isolated trainer previews and rejects duplicate reservations', () => {
    const s = initial('dev')
    expect(execute(s, 'trays', 4)).toBe(true)
    expect(execute(s, 'meal', 1)).toBe(true)
    expect(contents(s.kitchen.plate)).toEqual(['nasi', 'ayam'])
    expect(execute(s, 'diner', 1)).toBe(true)
    expect(execute(s, 'diner', 2)).toBe(true)
    // One of the four settings is already in the player's hands.
    expect(execute(s, 'diner', 1)).toBe(true)
    expect(execute(s, 'diner', 1)).toBe(false)
    expect(validBusiness(s)).toBe(true)
    s.business.queue[1].table = 0
    expect(validBusiness(s)).toBe(false)
  })
})
