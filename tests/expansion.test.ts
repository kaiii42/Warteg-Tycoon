import { it, expect } from 'vitest'
import { initial } from '../src/core/game'
import { shops, district, plans, gear } from '../src/core/district'
import { newDay } from '../src/core/day'
import { advanceStory } from '../src/core/guide'
import {
  openBranch,
  dispatch,
  buy,
  improve,
  renovate,
  hire,
  pay,
  serve,
  customer,
  tickBusiness,
  pose,
  validBusiness,
} from '../src/core/business'
import { dishes, plate, startBatch, recipes, ingredients, type Dish } from '../src/core/kitchen'
import { types, meal, count, profiles, popularity } from '../src/core/orders'
import { crossDoor, clear, walk, nearest, threshold, tableAt, fixtures } from '../src/world/layout'
import { seats } from '../src/world/seats'
import { decode } from '../src/save/store'
import { execute } from '../src/devtools/trainer'
import { servicePanel, businessAction } from '../src/ui/shop'
import { intro, journal, waypoint } from '../src/ui/guide'
import { mapPanel } from '../src/ui/map'
it('leaves the original stall footprint walkable and keeps all supplies obtainable', () => {
  expect(clear(-9.823, 1.671)).toBe(true)
  expect(shops.flatMap((id) => district[id].goods)).toEqual(expect.arrayContaining(ingredients))
  expect(fixtures.market[2]).toBeGreaterThan(3)
  expect(fixtures.market[1]).toBeGreaterThan(threshold)
})
it.each(shops)('walks to %s, sees a merchant, preserves a held plate and leaves after hours', (id) => {
  const s = initial(),
    p = s.player,
    x = district[id].x
  s.estate.pin = id
  Object.assign(p, { x, z: 12.9, yaw: Math.PI })
  expect(mapPanel(s)).toContain(district[id].title)
  expect(waypoint(s)?.label).toBe(district[id].title)
  s.kitchen.trays.tempe = { count: 1, quality: 98 }
  plate(s.kitchen, 'tempe')
  expect(nearest(p, p.yaw)).toBe('door-' + id)
  for (let i = 0; i < 100; i++) walk(p, 0, 0.05, 1, 1380)
  expect(p.z).toBeLessThan(threshold)
  for (let i = 0; i < 100; i++) walk(p, 0, 0.05)
  expect(p.z).toBeLessThan(threshold)
  const legacy = { x, z: threshold + 0.01 }
  walk(legacy, 0, 0.045, 1, 1380)
  expect(legacy.z).toBeGreaterThan(threshold + 0.01)
  expect(crossDoor(p, id, 1380)).toBe(false)
  expect(crossDoor(p, id, 600)).toBe(true)
  for (let j = 0; j < 50; j++) walk(p, 0, 0.05)
  expect(p.z).toBeGreaterThan(17)
  expect(nearest(p, p.yaw)).toBe(id)
  expect(servicePanel(s, id)).toContain(district[id].merchant)
  expect(decode(s)).toEqual(s)
  expect(clear(x + 1.65, threshold)).toBe(false)
  for (let i = 0; i < 100; i++) walk(p, 0, -0.05, 1, 1380)
  expect(crossDoor(p, id, 1380)).toBe(true)
  expect(p.z).toBeLessThan(14)
  expect(s.kitchen.plate.tempe?.count).toBe(1)
})
it('restocks exactly once each morning and refuses replayed checkouts, invalid sellers and overselling', () => {
  const s = initial(),
    supplier = s.estate.suppliers.meat
  expect(buy(s, { rice: 1 }, 'meat')).toBe(false)
  supplier.stock.egg = 2
  expect(buy(s, { egg: 3 }, 'meat')).toBe(false)
  servicePanel(s, 'meat')
  businessAction(s, 'meat', 'more-egg')
  businessAction(s, 'meat', 'more-egg')
  expect(businessAction(s, 'meat', 'buy')).toBeTruthy()
  const paid = s.balance
  expect(businessAction(s, 'meat', 'buy')).toBe(false)
  expect(buy(s, { egg: 1 }, 'meat')).toBe(false)
  expect(s.balance).toBe(paid)
  expect(supplier.stock.egg).toBe(0)
  expect(decode(s).business.ledger[0].receipt).toContain('Telur')
  newDay(s)
  expect(supplier.stock.egg).toBe(20)
  expect(supplier.visits).toBe(1)
})
it('generates affordable orders of one to seven portions, including repeat sides, desserts and mains without rice', () => {
  const s = initial()
  for (const d of dishes) s.kitchen.trays[d] = { count: 2, quality: 95 }
  const sizes = new Set<number>(),
    requested = new Set<Dish>()
  let repeated = false,
    standalone = false
  for (let next = 1; next <= 65; next++) {
    s.business.next = next
    for (const type of types) {
      const order = meal(s, type)
      sizes.add(order.length)
      expect(order.reduce((n, d) => n + s.business.prices[d], 0)).toBeLessThanOrEqual(
        profiles[type].budget,
      )
      for (const d of order) {
        requested.add(d)
        const n = count(order, d)
        expect(n).toBeLessThanOrEqual(2)
        if (n > 1) repeated = true
      }
      if (order.includes('eilla') && !order.includes('nasi')) standalone = true
    }
  }
  expect(sizes).toEqual(new Set([1, 2, 3, 4, 5, 6, 7]))
  expect(repeated && standalone).toBe(true)
  expect([...requested]).toEqual(expect.arrayContaining(['teh', 'jeruk', 'eilla', 'annya', 'kangkung']))
  s.kitchen.trays = { eilla: { count: 1, quality: 95 } }
  expect(meal(s, 'hemat')).toEqual(['eilla'])
  s.business.prices.eilla = 25000
  expect(meal(s, 'hemat')).toEqual([])
  expect(meal(s, 'lapar')).toEqual(['eilla'])
})
it.each([1, 2, 3, 4, 5, 6])('assembles dev order %i from real stock and locks a single payment', (n) => {
  const s = initial('dev')
  expect(execute(s, 'force', n)).toBe(true)
  const c = customer(s)!,
    balance = s.balance
  for (const d of c.order) {
    expect(serve(s)).toBe(false)
    expect(plate(s.kitchen, d)).toBe(true)
  }
  expect(decode(s)).toEqual(s)
  expect(serve(s)).toBe(true)
  expect(pay(s)).toBe(true)
  expect(pay(s)).toBe(false)
  expect(s.balance).toBe(balance + c.total)
  expect(popularity(s)[c.order[0]]).toBe(count(c.order, c.order[0]))
  expect(decode(s)).toEqual(s)
  expect(Object.keys(s.kitchen.trays)).toHaveLength(0)
})
it('blocks unsafe renovations, expands collision boundaries, seats customers and saves every tier', () => {
  const s = initial()
  expect(s.estate.tier).toBe(1)
  expect(s.business.dirty).toHaveLength(4)
  expect(renovate(s, 2)).toBe(false)
  s.business.sales = 180
  s.business.rating = 92
  s.business.open = false
  s.balance = 100
  expect(renovate(s, 2)).toBe(false)
  expect(s.balance).toBe(100)
  s.balance = 25000000
  for (let tier = 2; tier <= 5; tier++) {
    const plan = plans[tier - 1],
      before = s.balance
    const x = 5.75 + 3 * plans[tier - 2].bays
    expect(clear(x, -1, 0.29, 0, tier - 1)).toBe(false)
    expect(renovate(s, tier)).toBe(true)
    expect(s.balance).toBe(before - plan.cost)
    expect(renovate(s, tier)).toBe(false)
    expect(clear(x, -1, 0.29, 0, tier)).toBe(true)
    expect(s.kitchen.plates).toBe(plan.capacity)
    expect(s.kitchen.gear).toEqual(expect.arrayContaining(plan.kit))
    for (let i = 0; i < plan.capacity; i++) {
      const seat = seats[i]
      expect(
        nearest({ x: seat.entry.x - 0.33, z: fixtures[tableAt(i)][1] }, -Math.PI / 2, -0.14, 1.65, tier),
      ).toBe(tableAt(i))
      const position = pose({
        id: i,
        stage: 'eating',
        order: ['teh'],
        rating: 80,
        total: 4000,
        table: i,
        elapsed: 1,
      })
      expect(position.x).toBe(seat.x)
      expect(position.z).toBe(seat.z)
    }
    expect(decode(s)).toEqual(s)
  }
  expect(s.kitchen.gear.sort()).toEqual(plans.flatMap((p) => p.kit).sort())
  for (const key of gear.filter((k) => !s.kitchen.gear.includes(k)))
    expect(improve(s, 'tools', key)).toBe(true)
})
it('locks signature recipes until equipment is installed and carries chapter milestones through skipped guidance', () => {
  const s = initial()
  expect(intro(s, true)).toContain('My dear grandchild')
  expect(journal(s, false)).toContain('Grandfather’s Legacy')
  expect(journal(initial('sandbox'), true)).not.toContain('Grandpa’s letter')
  for (const i of ingredients) s.kitchen.stock[i] = 4000
  expect(startBatch(s.kitchen, 'eilla')).toBe(false)
  expect(startBatch(s.kitchen, 'annya')).toBe(false)
  expect(improve(s, 'builder', 'oven')).toBe(false)
  expect(improve(s, 'tools', 'oven')).toBe(false)
  expect(improve(s, 'builder', 'sign')).toBe(true)
  s.business.open = false
  s.balance = 24000000
  s.business.sales = 1
  s.business.rating = 87
  advanceStory(s)
  expect(s.estate.chapter).toBe(2)
  s.business.sales = 175
  s.guide.bestProfit = 150000
  s.business.ledger.push({ day: 1, reason: 'sale', food: ['nasi', 'ayam', 'teh'], amount: 21000 })
  expect(renovate(s, 2)).toBe(true)
  expect(startBatch(structuredClone(s.kitchen), 'eilla')).toBe(false)
  expect(improve(s, 'tools', 'wok')).toBe(true)
  expect(startBatch(structuredClone(s.kitchen), 'eilla')).toBe(true)
  advanceStory(s)
  expect(s.estate.chapter).toBe(3)
  expect(hire(s)).toBe(true)
  expect(renovate(s, 3)).toBe(true)
  expect(improve(s, 'tools', 'oven')).toBe(true)
  expect(improve(s, 'tools', 'oven')).toBe(false)
  expect(startBatch(structuredClone(s.kitchen), 'annya')).toBe(true)
  advanceStory(s)
  expect(s.estate.chapter).toBe(4)
  expect(renovate(s, 4)).toBe(true)
  s.business.ledger.push({ day: 1, reason: 'sale', food: ['eilla', 'annya'], amount: 28000 })
  advanceStory(s)
  expect(decode(s).estate.chapter).toBe(5)
})
it('verifies a cashier payment and limits branch shipments to one daily stock transfer', () => {
  const s = initial('dev')
  expect(openBranch(s)).toBe(false)
  expect(execute(s, 'tier', 5)).toBe(true)
  for (let i = 0; i < 4; i++) expect(hire(s)).toBe(true)
  expect(openBranch(s)).toBe(true)
  expect(openBranch(s)).toBe(false)
  expect(execute(s, 'force', 1)).toBe(true)
  s.kitchen.trays.annya = { quality: 91, count: 9 }
  expect(dispatch(s, 'annya')).toBe(false)
  plate(s.kitchen, 'teh')
  const balance = s.balance
  expect(businessAction(s, 'till', 'serve')).toBeTruthy()
  expect(s.balance).toBe(balance + 4000)
  expect(pay(s)).toBe(false)
  expect(dispatch(s, 'annya')).toBe(true)
  expect(dispatch(s, 'annya')).toBe(false)
  expect(s.kitchen.trays.annya?.count).toBe(5)
  expect(s.balance).toBe(balance + 4000 + recipes.annya.price * 3)
  expect(newDay(s)).toBe(false)
  s.business.open = false
  for (let i = 0; i < 24; i++) tickBusiness(s, 1)
  expect(newDay(s)).toBe(true)
  expect(dispatch(s, 'annya')).toBe(true)
  expect(decode(s)).toEqual(s)
})
it('migrates a schema four service in progress and rejects corrupted expansions', () => {
  const s = initial()
  for (const id of ['nasi', 'ayam'] as const) s.kitchen.trays[id] = { count: 1, quality: 90 }
  tickBusiness(s, 1)
  const old = JSON.parse(JSON.stringify(s))
  old.version = 4
  delete old.estate
  delete old.kitchen.gear
  delete old.kitchen.stock.flour
  delete old.business.prices.annya
  delete old.business.queue[0].profile
  old.business.dirty = [false, false]
  Object.assign(old.player, { x: 6.246, z: 2.422 })
  const restored = decode(old)
  expect(clear(restored.player.x, restored.player.z)).toBe(true)
  expect(restored.balance).toBe(s.balance)
  expect(restored.business.queue[0].order).toEqual(['nasi', 'ayam'])
  expect(restored.business.prices.annya).toBe(recipes.annya.price)
  expect(validBusiness(restored)).toBe(true)
  expect(() => decode({ ...s, estate: { ...s.estate, tier: 5 } })).toThrow()
  s.estate.suppliers.market.stock.rice = -1
  expect(() => decode(s)).toThrow()
})
