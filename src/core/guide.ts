import type { State } from './game'
import { current, steps, portions, recipes, dishes, available } from './kitchen'
import { customer, matches, totals } from './business'
import { marketOpen, trading } from './day'
import type { Station } from '../world/layout'

export const missions = [
  ['move', 'look', 'use'],
  ['dining', 'kitchen', 'display', 'pantry'],
  ['inventory', 'book'],
  ['outside', 'market', 'buy', 'return'],
  ['rice', 'side'],
  ['checks', 'prices', 'open'],
  ['order', 'plate', 'serve', 'pay'],
  ['clear', 'wash'],
  ['report'],
  ['closed', 'review', 'saved', 'tomorrow'],
] as const
export type Task = (typeof missions)[number][number]
const tasks: readonly Task[] = missions.flat()
export function guide() {
  return { enabled: false, done: [] as Task[], firstDay: 1, bestProfit: 0 }
}
export function validGuide(g: ReturnType<typeof guide>) {
  return (
    !!g &&
    typeof g.enabled === 'boolean' &&
    Array.isArray(g.done) &&
    new Set(g.done).size === g.done.length &&
    g.done.every((id) => tasks.includes(id)) &&
    Number.isSafeInteger(g.firstDay) &&
    g.firstDay > 0 &&
    Number.isSafeInteger(g.bestProfit) &&
    g.bestProfit >= 0
  )
}
export function mark(s: State, ...ids: Task[]) {
  if (s.slot === 'sandbox') return
  for (const id of ids) if (!s.guide.done.includes(id)) s.guide.done.push(id)
}
export function nextTask(s: State) {
  return tasks.find((k) => !s.guide.done.includes(k))
}
export function chapter(s: State) {
  const task = nextTask(s)
  return task ? missions.findIndex((row) => (row as readonly Task[]).includes(task)) : missions.length
}
export function inspect(s: State, id: Station) {
  mark(s, 'use')
  if (id === 'table1' || id === 'table2') mark(s, 'dining')
  if (id === 'rice' || id === 'stove') mark(s, 'kitchen')
  if (id === 'display' || id === 'pantry') mark(s, id)
  if (id === 'market' && marketOpen(s)) mark(s, 'market')
}
export function observe(s: State) {
  if (!s.guide.enabled || !nextTask(s)) return
  const { player: p, business: b, kitchen: k } = s
  if (p.z > 0.32) mark(s, 'outside')
  if (b.visits && s.guide.done.includes('outside') && p.z < -0.3 && Math.abs(p.x) < 5) mark(s, 'return')
  if (b.visits) mark(s, 'buy')
  if (k.trays.nasi || k.plate.nasi) mark(s, 'rice')
  if (dishes.some((d) => d !== 'nasi' && (k.trays[d] || k.plate[d]))) mark(s, 'side')
  if (customer(s)?.stage === 'waiting') mark(s, 'order')
  if (matches(s)) mark(s, 'plate')
  if (customer(s)?.stage === 'served') mark(s, 'serve')
  if (b.sales) mark(s, 'order', 'plate', 'serve', 'pay', 'open', 'rice', 'side')
  if (!b.open && b.sales && s.guide.done.includes('report')) mark(s, 'closed')
}
export function finishDay(s: State) {
  s.guide.bestProfit = Math.max(s.guide.bestProfit, totals(s, s.day).net)
  if (
    s.guide.done.includes('review') &&
    s.guide.done.includes('closed') &&
    !s.business.open &&
    !s.business.dirty.some(Boolean) &&
    !s.business.carrying &&
    s.kitchen.plates === 4
  )
    mark(s, 'tomorrow')
}
export const targets = { guests: 10, rating: 85, profit: 100000 }
export function destination(s: State): Station | undefined {
  const { business: b, kitchen: k } = s,
    c = customer(s),
    task = nextTask(s)
  if (b.carrying) return 'sink'
  if (k.batch) return steps[current(k.batch)]?.at ?? 'display'
  if (matches(s) || c?.stage === 'served') return 'till'
  if (c && c.stage === 'waiting') return 'display'
  if (portions(k.plate)) return 'display'
  if (b.dirty.some(Boolean)) return b.dirty[0] ? 'table1' : 'table2'
  if (!s.guide.enabled || !task) return
  switch (task) {
    case 'use':
    case 'kitchen':
      return 'rice'
    case 'dining':
      return 'table1'
    case 'pantry':
      return 'pantry'
    case 'display':
      return 'display'
    case 'market':
    case 'buy':
      return marketOpen(s) ? 'market' : undefined
    case 'rice':
    case 'side':
      return (
        task === 'rice' ? available(k, 'nasi') : dishes.some((i) => i !== 'nasi' && available(k, i))
      )
        ? 'pantry'
        : 'market'
    case 'order':
    case 'plate':
    case 'serve':
    case 'pay':
      if (!trading(s)) return
      if (!k.trays.nasi || !dishes.some((i) => i !== 'nasi' && k.trays[i])) return 'pantry'
      return 'display'
  }
}
export function viableMenu(s: State) {
  const b = s.business,
    k = s.kitchen
  const sides = dishes.filter((i) => i !== 'nasi' && (k.trays[i] || k.plate[i]))
  const side = sides[(b.next - 1) % sides.length]
  return !side || b.prices.nasi + b.prices[side] <= 1.8 * (recipes.nasi.price + recipes[side].price)
}
