import { expect, it } from 'vitest'
import { initial } from '../src/core/game'
import { execute, trainer } from '../src/devtools/trainer'
import { deposit, startBatch } from '../src/core/kitchen'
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
