import { it, expect } from 'vitest'
import * as T from 'three'
import { trainer } from '../src/devtools/trainer'
import { buy, improve } from '../src/core/business'
import { validateWorld } from '../src/devtools/validate'
import { initial } from '../src/core/game'
import { dawn, phase, trading, trafficDelay, advanceTime, newDay } from '../src/core/day'
import { climate, changeWeather, intensity } from '../src/core/weather'
import { decode } from '../src/save/store'
import { execute } from '../src/devtools/trainer'
import { plans } from '../src/core/district'
import { tickBusiness, customer, dailyReport, serve, pay } from '../src/core/business'
import { plate } from '../src/core/kitchen'
import { actor, Crowd, level } from '../src/engine/crowd'
import { covered, daylight } from '../src/engine/environment'
import { appearance, guestLooks, jobs } from '../src/core/appearance'
import { animate } from '../src/world/rig'
import { schedule } from '../src/core/neighbors'
it('checks the street network, doors, resident spawns, shop access and each seat route', () => {
  const errors = validateWorld()
  expect([...new Set(errors)].slice(0, 12)).toEqual([])
  expect(plans.map((p) => p.capacity)).toEqual([4, 8, 16, 28, 36])
  expect(plans.map((p) => p.area)).toEqual([48, 104, 152, 224, 272])
})
it('keeps identity and conservative bounds beyond the former nine metre cutoff', () => {
  const scene = new T.Scene(),
    crowd = new Crowd(scene),
    eye = new T.Vector3(0, 1, 0)
  const camera = new T.PerspectiveCamera(70, 1, 0.03, 90)
  const frustum = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix)
  const person = actor(scene, guestLooks[0])
  for (const d of [5, 9, 12, 24, 40, 63]) {
    person.rig.body.position.set(0, 0, -d)
    expect(crowd.visible(person, eye, frustum, 8)).toBe(true)
    expect(person.look).toEqual(appearance(person.look.id, person.look.job))
  }
  expect(level(8.1, 8, 0)).toBe(0)
  expect(level(7.9, 8, 1)).toBe(1)
  expect(new Set(jobs.map((j, i) => appearance('NPC ' + i, j).seed)).size).toBe(jobs.length)
})
it.each([30, 60, 100, 120, 144])('keeps walking and seated motion continuous at %i Hz', (fps) => {
  const a = actor(new T.Scene(), guestLooks[0])
  const s = initial()
  let old = 0
  for (let j = 0; j < fps * 3; j++) {
    const time = j / fps,
      p = schedule(0, 520 + time * 0.8)!
    advanceTime(s, 1 / fps)
    const lift = animate(a.rig, time, { sit: 1, travel: p.travel, dine: true, drink: time > 2 })
    expect(Math.abs(lift - old)).toBeLessThan(1.25 / fps)
    old = lift
  }
  expect(s.minutes).toBeCloseTo(482.4)
})
it('changes weather gradually, protects interiors and restores a transition', () => {
  const s = initial()
  changeWeather(s.weather, 'storm')
  advanceTime(s, 15)
  const rain = intensity(s.weather, 1)
  expect(rain).toBeGreaterThan(0)
  expect(rain).toBeLessThan(1)
  expect(decode(structuredClone(s)).weather).toEqual(s.weather)
  expect(covered(3, -3, 1)).toBe(true)
  expect(covered(13, 17, 1)).toBe(true)
  expect(covered(28, -3, 5)).toBe(true)
  expect(covered(0, 6, 5)).toBe(false)
  expect(daylight(390).light).toBeGreaterThan(daylight(350).light)
  expect(daylight(1060).light).toBeGreaterThan(daylight(1110).light)
  expect(() => decode({ ...s, weather: { ...climate(), progress: 2 } })).toThrow()
})
it('settles the last payment once and blocks sleep until the table is vacated', () => {
  const s = initial('dev')
  const normal = trafficDelay(s)
  s.minutes = 690
  expect(trafficDelay(s)).toBeLessThan(normal)
  s.minutes = 1200
  expect(phase(s)).toBe('last')
  expect(execute(s, 'force', 1)).toBe(true)
  s.minutes = 1260
  expect(trading(s)).toBe(false)
  expect(newDay(s)).toBe(false)
  plate(s.kitchen, 'teh')
  expect(serve(s)).toBe(true)
  s.minutes = 1320
  expect(phase(s)).toBe('closing')
  expect(pay(s)).toBe(true)
  expect(pay(s)).toBe(false)
  expect(dailyReport(s).customers).toBe(1)
  expect(dailyReport(s).revenue).toBe(4000)
  for (let i = 0; i < 25; i++) tickBusiness(s, 1)
  expect(customer(s)).toBeUndefined()
  expect(newDay(s)).toBe(true)
  expect(s.minutes).toBe(360)
  expect(decode(s).day).toBe(2)
})
it('migrates occupied v5 layouts with equipment, balance and plate totals intact', () => {
  const s = initial('dev')
  execute(s, 'diner', 2)
  s.slot = 'career'
  s.version = 5
  s.kitchen.gear = ['oven']
  const old = JSON.parse(JSON.stringify(s))
  delete old.kitchen.tier
  const restored = decode(old)
  expect(restored.estate.tier).toBe(3)
  expect(restored.kitchen.gear).toContain('oven')
  expect(restored.business.queue).toEqual(s.business.queue)
  expect(restored.balance).toBe(s.balance)
  expect(restored.kitchen.plates).toBe(15)
})
it('restocks, ages perishable stock and accounts for actual payroll', () => {
  const s = initial('dev')
  execute(s, 'tier', 2)
  s.estate.staff = 1
  const initialCash = s.balance
  dawn(s)
  dawn(s)
  expect(s.balance).toBe(initialCash - 15000)
  expect(s.kitchen.stock.chicken).toBe(0)
  expect(decode(s).business.ledger.at(-1)?.category).toBe('employees')
})
it('keeps trainer weather, clock, equipment and previews isolated from careers', () => {
  const t = trainer()
  const career = initial()
  const s = t.enter(career)
  expect(execute(career, 'sky-storm', 1)).toBe(false)
  expect(execute(s, 'sky-storm', 1)).toBe(true)
  expect(execute(s, 'rain', 72)).toBe(true)
  expect(execute(s, 'wind', 12)).toBe(true)
  expect(execute(s, 'freeze', 1)).toBe(true)
  expect(execute(s, 'minute', 12)).toBe(true)
  advanceTime(s, 1)
  expect(s.minutes).toBe(492)
  expect(intensity(s.weather, 1)).toBe(0.72)
  expect(execute(s, 'preview', 5)).toBe(true)
  expect(execute(s, 'kit', 1)).toBe(true)
  expect(decode(s).kitchen.gear).toContain('oven')
  expect(execute(s, 'reset', 1)).toBe(true)
  expect(decode(s).estate.tier).toBe(1)
  expect(t.end()).toEqual(initial())
})
it('categorizes actual expenses without double charging equipment or changing receipts', () => {
  const s = initial('dev')
  expect(execute(s, 'tier', 2)).toBe(true)
  const cash = s.balance
  expect(improve(s, 'tools', 'wok')).toBe(true)
  expect(improve(s, 'tools', 'wok')).toBe(false)
  expect(buy(s, { rice: 1 })).toBe(true)
  const report = dailyReport(decode(s))
  expect(report.costs.slice(0, 2)).toEqual([15000, 68000])
  expect(s.balance).toBe(cash + report.net)
})
it('carries active orders through midnight and validates all seven forecasts', () => {
  const s = initial('dev')
  expect(execute(s, 'force', 1)).toBe(true)
  s.minutes = 1439.99
  advanceTime(s, 0.1)
  expect(s.day).toBe(2)
  expect(decode(s).business.queue).toHaveLength(1)
  for (const sky of ['sun', 'cloud', 'overcast', 'shower', 'rain', 'storm', 'fog']) {
    expect(execute(s, 'sky-' + sky, 1)).toBe(true)
    expect(decode(s).weather.kind).toBe(sky)
  }
})
