import { Scene, Frustum, InstancedMesh } from 'three'
import { Crowd } from '../src/engine/crowd'
import { Plate } from '../src/engine/dishes'
import { it, expect } from 'vitest'
import { initial, preferences, rp } from '../src/core/game'
import { dishName, dishes, recipes, onDisplay } from '../src/core/kitchen'
import { layouts } from '../src/world/layout'
import { rebuild, washPlate, tickBusiness } from '../src/core/business'
import { placementErrors } from '../src/devtools/validate'
import { foodErrors, drawings, dishLabel } from '../src/ui/food'
import { book } from '../src/ui/kitchen'
import { translationErrors, msg, merchantLines } from '../src/ui/locale'
import { listing, feedback } from '../src/ui/feedback'
import { intro, journal } from '../src/ui/guide'
import { activities, households, routine, residentLimit } from '../src/core/residents'
import { covered } from '../src/engine/environment'
import { model } from '../src/engine/dishes'
import { shops, district } from '../src/core/district'
it('uses a distinct icon and a model per recipe', () => {
  expect(foodErrors()).toEqual([])
  expect(drawings.telur).not.toBe(drawings.ayam)
  for (const id of dishes) {
    expect(dishLabel(id)).toContain(drawings[id])
    expect(book(initial().kitchen)).toContain(dishLabel(id))
    expect(model(id).attributes.position.count).toBeGreaterThan(0)
    expect(recipes[id].key).toBe('food.' + id)
  }
})
it('keeps full-size shelves clear, replenishes from reserve and preserves prepared portions through renovations', () => {
  const s = initial()
  for (const id of dishes) s.kitchen.trays[id] = { count: 2, quality: 93 }
  expect(placementErrors()).toEqual([])
  for (const [i, l] of layouts.entries()) {
    rebuild(s, i + 1)
    expect(onDisplay(s.kitchen)).toHaveLength(4 + i * 2)
    expect(l.slots).toHaveLength(4 + i * 2)
    expect(Object.keys(s.kitchen.trays)).toHaveLength(12)
    expect(covered(l.right - 0.01, -7.99, i + 1)).toBe(true)
    expect(covered(l.left + 0.01, -0.1, i + 1)).toBe(true)
    expect(covered(l.right + 1, -4, i + 1)).toBe(false)
  }
  rebuild(s, 1)
  delete s.kitchen.trays.nasi
  expect(onDisplay(s.kitchen)).toEqual(dishes.slice(1, 5))
  for (const id of shops) expect(covered(district[id].x, 17, 1)).toBe(true)
})
it('defaults to English and keeps the guide, recipes and Rupiah consistent across languages', () => {
  expect(preferences.lang).toBe('en')
  expect(translationErrors()).toEqual([])
  expect(msg('days', 1)).toBe('1 day')
  expect(msg('days', 2)).toBe('2 days')
  expect(dishName('telur')).toBe('Omelette')
  for (const id of shops) expect(merchantLines(id)[0]).not.toBe(district[id].bio)
  expect(journal(initial(), false)).toContain('Rp450.000')
  expect(journal(initial(), false)).toContain('Culinary Empire')
  try {
    preferences.lang = 'id'
    expect(intro(initial(), true)).toContain('Untuk cucuku tersayang')
    expect(dishName('telur')).toBe('Telur Dadar')
    expect(journal(initial(), true)).toContain('Perjalanan Usaha')
    expect(rp(1400000)).toBe('Rp1.400.000')
  } finally {
    preferences.lang = 'en'
  }
})
it('does not fabricate a store destination or a transmission', () => {
  expect(listing('')).toBe('')
  expect(listing('https://example.org')).toBe('')
  expect(feedback()).toContain('Nothing is sent')
  expect(feedback().match(/data-do="star-/g)).toHaveLength(5)
})
it('separates home anchors, changes daily and retreats from rain at every density', () => {
  expect(new Set(households.map((v) => v.look.seed)).size).toBe(20)
  expect(['low', 'medium', 'high'].map(residentLimit)).toEqual([6, 12, 18])
  const seen = new Set()
  for (let m = 360; m < 1230; m += 11) {
    const used = new Set()
    for (let i = 0; i < households.length; i++) {
      const a = routine(i, 1, m, 0)
      if (a) {
        seen.add(a.activity)
        const k = a.x + ',' + a.z
        expect(used.has(k)).toBe(false)
        used.add(k)
      }
      const wet = routine(i, 1, m, 1)
      if (wet) {
        expect(wet.dry).toBe(false)
        expect(covered(wet.x, wet.z, 1)).toBe(true)
      }
      expect(routine(i, 1, 1360, 0)).toBeUndefined()
    }
  }
  expect([...seen].sort()).toEqual([...activities].sort())
})
it('gives the first guided report a limited pause before accepting new orders', () => {
  const s = initial()
  s.business.open = true
  s.business.sales = 1
  s.guide.enabled = true
  s.business.carrying = true
  s.kitchen.plates--
  s.kitchen.trays.nasi = { count: 3, quality: 95 }
  s.kitchen.trays.ayam = { count: 3, quality: 95 }
  expect(washPlate(s)).toBe(true)
  s.guide.done.push('wash')
  tickBusiness(s, 1)
  expect(s.business.queue).toHaveLength(0)
  for (let i = 0; i < 45; i++) tickBusiness(s, 1)
  expect(s.business.queue.length).toBeGreaterThan(0)
})
it('batches seated meals and clears instances after service', () => {
  const scene = new Scene(),
    crowd = new Crowd(scene)
  const plates = [new Plate(), new Plate()]
  crowd.begin()
  for (const meal of plates) {
    meal.set(['nasi', 'telur'])
    crowd.table(meal.root, new Frustum())
  }
  crowd.finish()
  const batches = scene.children.filter((o): o is InstancedMesh => o instanceof InstancedMesh)
  expect(batches.reduce((n, m) => n + m.count, 0)).toBe(10)
  expect(batches.find((m) => m.geometry === model('telur'))?.count).toBe(2)
  crowd.begin()
  crowd.finish()
  expect(batches.every((m) => !m.visible)).toBe(true)
})
