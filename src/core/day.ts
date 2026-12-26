import type { State } from './game'
import { shops, supplies, isOpen } from './district'
import { dishes } from './kitchen'
export function dawn(s: State) {
  s.day++
  const next = supplies()
  for (const id of shops) s.estate.suppliers[id].stock = next[id].stock
  for (const d of dishes) {
    const f = s.kitchen.trays[d]
    if (f) f.quality = Math.max(1, f.quality - (s.kitchen.gear.includes('fridge') ? 5 : 15))
  }
}
export const marketOpen = (s: State) => isOpen(s.minutes, 'market')
export const trading = (s: State) => s.business.open && s.minutes >= 360 && s.minutes < 1260
export const weather = (day: number) => ['sun', 'cloud', 'rain', 'sun', 'storm', 'shower'][(day - 1) % 6]
export function newDay(s: State) {
  s.minutes = 480
  dawn(s)
  s.business.queue = s.business.queue.filter((c) => c.stage !== 'waiting' && c.stage !== 'arriving')
}
