import { plans } from './district'
import type { State } from './game'
import { current, steps, portions, recipes, dishes, available } from './kitchen'
import { customer, matches, totals } from './business'
import { marketOpen, trading } from './day'
import { tableAt, type Station } from '../world/layout'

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
  if (id.startsWith('table')) mark(s, 'dining')
  if (id === 'rice' || id === 'stove') mark(s, 'kitchen')
  if (id === 'display' || id === 'pantry') mark(s, id)
  if (id === 'market' && marketOpen(s)) mark(s, 'market')
}
export function storyGoals(s: State, chapter = s.estate.chapter) {
  const { business: b, estate: e, kitchen: k } = s
  const goal = (key: string, value: number, target = 1) => ({
    key,
    value,
    target,
    done: value >= target,
  })
  const tier = (n: number) => goal('tier', e.tier, n)
  const satisfied = (n: number) => goal('rating', b.rating, n)
  const sold = (id: 'eilla' | 'annya') => goal(id, Number(b.ledger.some((row) => row.food.includes(id))))
  switch (chapter) {
    case 1:
      return [goal('guest', b.sales)]
    case 2:
      return [
        tier(2),
        satisfied(plans[1].rating),
        goal('profit', s.guide.bestProfit),
        goal('shops', Object.values(e.suppliers).filter((v) => v.visits).length, 2),
        goal('menu', new Set(b.ledger.flatMap((v) => v.food)).size, 3),
      ]
    case 3:
      return [
        tier(3),
        goal('staff', e.staff),
        satisfied(plans[2].rating),
        goal('oven', Number(k.gear.includes('oven'))),
      ]
    case 4:
      return [tier(4), satisfied(plans[3].rating), sold('eilla'), sold('annya')]
    default:
      return [tier(5), goal('profit', s.guide.bestProfit, targets.profit)]
  }
}
export function advanceStory(s: State) {
  if (s.slot === 'sandbox') return
  while (s.estate.chapter < 5 && storyGoals(s).every((g) => g.done)) s.estate.chapter++
}
export function observe(s: State) {
  if (s.estate.chapter === 1 && s.business.sales) advanceStory(s)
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
    s.kitchen.plates === s.business.dirty.length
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
  if (b.dirty.some(Boolean)) return tableAt(b.dirty.indexOf(true))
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
  return (
    !sides.length ||
    sides.some(
      (side) => b.prices.nasi + b.prices[side] <= 1.8 * (recipes.nasi.price + recipes[side].price),
    )
  )
}
