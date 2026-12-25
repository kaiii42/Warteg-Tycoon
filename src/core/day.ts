import type { State } from './game'
export const marketOpen = (s: State) => s.minutes >= 360 && s.minutes < 1140
export const trading = (s: State) => s.business.open && s.minutes >= 360 && s.minutes < 1260
export const weather = (day: number) => ['sun', 'cloud', 'rain', 'sun', 'storm', 'shower'][(day - 1) % 6]
export function newDay(s: State) {
  s.minutes = 480
  s.day++
  s.business.queue = s.business.queue.filter((c) => c.stage !== 'waiting' && c.stage !== 'arriving')
}
