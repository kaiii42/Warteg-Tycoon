import type { State } from './game'
import { supplies, shops, isOpen } from './district'
import { ingredients, items, dishes } from './kitchen'
import { transact } from './business'
import { advanceWeather, changeWeather, climate, forecast, intensity } from './weather'
import type { Profile } from './orders'
export const weather = forecast
export const hours = { open: 480, last: 1200, cutoff: 1260, close: 1320 }
export const marketOpen = (s: State) => isOpen(s.minutes, 'market')
export const trading = (s: State) =>
  s.business.open && s.minutes >= hours.open && s.minutes < hours.cutoff
export function phase(s: State) {
  const m = s.minutes
  if (!trading(s))
    return s.business.queue.length ? 'closing' : m < hours.open && m >= 360 ? 'prep' : 'closed'
  return m >= hours.last ? 'last' : (m >= 660 && m < 840) || (m >= 1020 && m < 1200) ? 'rush' : 'open'
}
export function trafficDelay(s: State, profile?: Profile) {
  const b = s.business,
    period = phase(s)
  const menu = dishes.filter((i) => s.kitchen.trays[i]).length
  const factor =
    (period === 'rush' ? 0.62 : period === 'last' ? 1.6 : 1) *
    (1 + intensity(s.weather, 1) * 0.28) *
    (profile === 'pekerja' && period === 'rush' ? 0.91 : 1)
  return Math.max(
    1,
    ((7 - s.estate.staff) * factor) / (1 + b.rating / 250 + menu * 0.045 + (b.dirty.length - 4) * 0.013),
  )
}
export const payroll = (s: State) => s.estate.staff * 7500 + s.business.arrears
export function dawn(s: State) {
  const b = s.business,
    k = s.kitchen
  const owed = payroll(s),
    paid = Math.min(s.balance, owed)
  if (paid) transact(s, -paid, 'market', [], 'employees')
  b.arrears = owed - paid
  b.waste = 0
  b.openingRating = b.rating
  s.day++
  s.weather = climate(forecast(s.day))
  const next = supplies()
  for (const id of shops) s.estate.suppliers[id].stock = next[id].stock
  const cold = k.gear.includes('fridge'),
    ice = k.gear.includes('freezer')
  for (const i of ingredients) {
    if (!k.stock[i] || items[i].days > 100) continue
    const age = (k.age[i] ?? 0) + 1
    if (age >= items[i].days * (ice ? 3 : cold ? 2 : 1)) {
      k.stock[i] = 0
      delete k.age[i]
    } else k.age[i] = age
  }
  for (const d of dishes) {
    const f = k.trays[d]
    if (!f) continue
    f.quality -= cold ? 5 : 15
    if (f.quality <= 0) {
      if (b.queue.some((c) => c.order.includes(d))) f.quality = 1
      else {
        b.waste += f.count
        delete k.trays[d]
      }
    }
  }
}
export const canSleep = (s: State) => !s.kitchen.batch && !s.business.queue.length
export function newDay(s: State) {
  if (!canSleep(s)) return false
  if (s.minutes >= 360) dawn(s)
  s.minutes = 360
  return true
}
export function advanceTime(s: State, seconds: number) {
  const step = seconds * s.timeScale
  if (!step) return
  const before = s.minutes
  s.minutes += step
  advanceWeather(s.weather, s.day, s.minutes, step)
  if (s.minutes >= 1440) {
    s.minutes -= 1440
    const w = s.weather
    dawn(s)
    if (w.rate) changeWeather(w, s.weather.kind)
    s.weather = w
    return 'dawn'
  }
  if (!s.business.open) return
  for (const k of ['last', 'cutoff', 'close'] as const)
    if (before < hours[k] && s.minutes >= hours[k]) return k
}
