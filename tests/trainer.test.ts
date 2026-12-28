import { expect, it } from 'vitest'
import { initial } from '../src/core/game'
import { execute, trainer } from '../src/devtools/trainer'
import { nearest } from '../src/world/layout'
import { deposit, startBatch, steps, dishes, recipes } from '../src/core/kitchen'
it('previews each cooking stage facing its station without changing the tier preview', () => {
  for (let tier = 1; tier <= 5; tier++) {
    let i = 0
    for (const dish of dishes)
      for (const op of recipes[dish].actions) {
        const s = trainer().enter()
        expect(execute(s, 'preview', tier)).toBe(true)
        expect(execute(s, 'cookstage', ++i)).toBe(true)
        expect(s.kitchen.batch?.dish).toBe(dish)
        expect(s.estate.tier).toBe(tier)
        const p = s.player
        expect(nearest(p, p.yaw, p.pitch, 1.65, tier)).toBe(steps[op].at)
      }
  }
})
it('starts a fresh developer slot from the title without a career save', () => {
  const t = trainer()
  const dev = t.enter()
  expect(dev.slot).toBe('dev')
  expect(execute(dev, 'add', 500)).toBe(true)
  expect(t.enter(dev)).toBe(dev)
  expect(t.end()).toBeUndefined()
  expect(t.enter()).toEqual(initial('dev'))
})
it('isolates trainer mutations and validates command parameters', () => {
  const t = trainer(),
    s = initial(),
    dev = t.enter(s)
  expect(execute(s, 'add', 1)).toBe(false)
  expect(execute(dev, 'add', NaN)).toBe(false)
  expect(execute(dev, 'stock', -1)).toBe(false)
  expect(execute(dev, 'add', 1000)).toBe(true)
  expect(execute(dev, 'finish', 100)).toBe(false)
  expect(startBatch(dev.kitchen, 'tempe')).toBe(true)
  expect(execute(dev, 'finish', 100)).toBe(true)
  expect(deposit(dev.kitchen)).toBe(true)
  expect(dev.balance).toBe(5001000)
  expect(t.end()).toEqual(initial())
})
