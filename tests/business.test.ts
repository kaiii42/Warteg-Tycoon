import { expect, it } from 'vitest'
import { initial } from '../src/core/game'
import { newDay, marketOpen, weather } from '../src/core/day'
import {
  buy,
  clearTable,
  customer,
  pay,
  serve,
  tickBusiness,
  totals,
  validBusiness,
  washPlate,
} from '../src/core/business'
import { plate } from '../src/core/kitchen'
import { decode } from '../src/save/store'
it('charges for whole packs once and refuses invalid baskets atomically', () => {
  const s = initial()
  for (const b of [{}, { egg: -1 }, { egg: 0.1 }, { egg: NaN }, { oil: 11 }, { egg: 1, fake: 1 }])
    expect(buy(s, b)).toBe(false)
  expect(buy(s, { chicken: 1, rice: 1 })).toBe(true)
  expect(s.balance).toBe(4966000)
  expect(s.kitchen.stock.rice).toBe(1800)
  s.balance = 3000
  expect(buy(s, { rice: 1 })).toBe(false)
  expect(totals(s).cost).toBe(34000)
})
it('uses opening hours and changes weather without losing daily accounts', () => {
  const s = initial()
  buy(s, { egg: 1 })
  s.minutes = 1200
  expect(marketOpen(s)).toBe(false)
  expect(buy(s, { rice: 1 })).toBe(false)
  newDay(s)
  expect(marketOpen(s)).toBe(true)
  expect(weather(s.day)).toBe('cloud')
  expect(totals(s, 2).net).toBe(0)
  expect(totals(s).net).toBe(-12000)
})
function stocked() {
  const s = initial()
  s.kitchen.trays = { nasi: { quality: 99, count: 4 }, ayam: { quality: 85, count: 4 } }
  for (let i = 0; i < 6; i++) tickBusiness(s, 1)
  return s
}
it('locks the quoted price, checks plate contents, takes one payment, cleans and returns the plate', () => {
  const s = stocked(),
    k = s.kitchen
  expect(customer(s)?.stage).toBe('waiting')
  s.business.prices.nasi = 8000
  plate(k, 'nasi')
  expect(serve(s)).toBe(false)
  expect(pay(s)).toBe(false)
  plate(k, 'ayam')
  expect(serve(s)).toBe(true)
  expect(serve(s)).toBe(false)
  expect(decode(s)).toEqual(s)
  expect(pay(s)).toBe(true)
  expect(pay(s)).toBe(false)
  expect(totals(s)).toEqual({ revenue: 17000, cost: 0, net: 17000 })
  for (let i = 0; i < 14; i++) tickBusiness(s, 1)
  expect(customer(s)?.total).toBe(20000)
  expect(washPlate(s)).toBe(false)
  expect(clearTable(s, 0)).toBe(true)
  expect(clearTable(s, 0)).toBe(false)
  expect(washPlate(s)).toBe(true)
  expect(washPlate(s)).toBe(false)
  expect(k.plates).toBe(4)
  expect(validBusiness(s)).toBe(true)
})
it('orders only available dishes, times out without charging or duplicating food', () => {
  const s = stocked()
  s.business.open = false
  for (let i = 0; i < 180; i++) tickBusiness(s, 1)
  expect(s.business.queue).toEqual([])
  expect(s.balance).toBe(5000000)
  expect(s.kitchen.trays.ayam?.count).toBe(4)
  s.kitchen.plates = 3
  expect(() => decode(s)).toThrow()
})
