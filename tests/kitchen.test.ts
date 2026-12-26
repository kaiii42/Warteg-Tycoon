import { it, expect } from 'vitest'
import { initial } from '../src/core/game'
import {
  advanceHeat,
  current,
  deposit,
  dishes,
  kitchen,
  perform,
  plate,
  portions,
  putBack,
  recipes,
  startBatch,
  steps,
  validKitchen,
} from '../src/core/kitchen'
import { decode } from '../src/save/store'
it.each(dishes)('prepares, stores and plates %s exactly once', (dish) => {
  const k = kitchen()
  k.tier = 4
  k.gear.push('wok', 'oven')
  if (dish === 'rendang') k.gear.push('stove')
  for (const id of Object.keys(k.stock) as (keyof typeof k.stock)[]) k.stock[id] = 5000
  expect(startBatch(k, dish)).toBe(true)
  expect(startBatch(k, dish)).toBe(false)
  expect(deposit(k)).toBe(false)
  const b = k.batch!
  for (const id of recipes[dish].actions) {
    const op = steps[id]
    expect(current(b)).toBe(id)
    expect(perform(k, 'market', 1)).toBe(false)
    if (op.seconds) {
      perform(k, op.at, 1)
      expect(perform(k, op.at, 1)).toBe(false)
    }
    for (let i = 0; i < op.hits; i++) {
      for (let n = 0; n < 900 && b.elapsed < (op.seconds * (i + 1)) / op.hits; n++)
        advanceHeat(b, 1 / 60)
      expect(perform(k, op.at, 1)).toBe(true)
      expect(validKitchen(k)).toBe(true)
    }
  }
  expect(b.score).toBeGreaterThan(90)
  expect(putBack(k)).toBe(false)
  expect(deposit(k)).toBe(true)
  expect(deposit(k)).toBe(false)
  expect(plate(k, dish)).toBe(true)
  expect(portions(k.plate)).toBe(1)
  expect(k.plates).toBe(3)
  expect(plate(k, dish, true)).toBe(true)
  expect(k.plates).toBe(4)
  expect(portions(k.trays)).toBe(recipes[dish].yieldCount + Number(dish === 'rendang'))
})
it('returns unused ingredients, rejects short stock and penalizes overheating', () => {
  const k = kitchen()
  startBatch(k, 'nasi')
  expect(k.stock.rice).toBe(400)
  expect(putBack(k)).toBe(true)
  expect(putBack(k)).toBe(false)
  expect(k.stock.rice).toBe(800)
  k.stock.rice = 12
  expect(startBatch(k, 'nasi')).toBe(false)
  startBatch(k, 'telur')
  for (let i = 0; i < 3; i++) perform(k, 'prep', 0.4)
  perform(k, 'stove', 1)
  for (let n = 0; n < 900; n++) advanceHeat(k.batch!, 1 / 60)
  perform(k, 'stove', 1)
  perform(k, 'stove', 1)
  expect(k.batch!.score).toBeLessThan(40)
})
it('migrates foundation saves, preserves active recipes and rejects invalid stock', () => {
  const s = initial()
  expect(decode({ ...s, version: 1, kitchen: undefined })).toEqual(s)
  startBatch(s.kitchen, 'ayam')
  expect(decode(JSON.parse(JSON.stringify(s)))).toEqual(s)
  s.kitchen.stock.oil = -2
  expect(() => decode(s)).toThrow()
})
