import { dishes, recipes, items, ingredients, portions, type Item, type Dish } from './kitchen'
import type { State } from './game'
import { marketOpen, trading } from './day'

type Transaction = {
  day: number
  amount: number
  reason: 'market' | 'sale' | 'adjustment'
  food: Dish[]
}
type Stage = 'arriving' | 'waiting' | 'served' | 'seating' | 'eating' | 'leaving'
export type Guest = {
  id: number
  stage: Stage
  elapsed: number
  order: Dish[]
  qualities?: number[]
  total: number
  rating: number
  table: number
}
export type Basket = Partial<Record<Item, number>>
export const guests = ['Rini', 'Dimas', 'Putri', 'Fajar', 'Dewi', 'Joko']
export function business() {
  const prices = {} as Record<Dish, number>
  for (const i of dishes) prices[i] = recipes[i].price
  return {
    prices,
    ledger: [] as Transaction[],
    queue: [] as Guest[],
    next: 1,
    dirty: [false, false],
    carrying: false,
    open: true,
    delay: 0,
    rating: 0,
    sales: 0,
    visits: 0,
  }
}
export function transact(s: State, amount: number, reason: Transaction['reason'], food: Dish[] = []) {
  if (
    !Number.isSafeInteger(amount) ||
    !amount ||
    !Number.isSafeInteger(s.balance + amount) ||
    s.balance + amount < 0
  )
    return false
  s.balance += amount
  s.business.ledger.push({ amount, day: s.day, reason, food })
  return true
}
export function totals(s: State, from = 1) {
  let revenue = 0,
    cost = 0
  for (const row of s.business.ledger) {
    if (row.day < from) continue
    if (row.reason === 'market') cost -= row.amount
    if (row.reason === 'sale') revenue += row.amount
  }
  return { revenue, cost, net: revenue - cost }
}
export function quote(s: State, i: Item) {
  const variation = s.day === 1 ? 0 : ((s.day * 17 + ingredients.indexOf(i) * 23) % 17) - 8
  return Math.round((items[i].price * (100 + variation - Math.min(5, s.business.visits))) / 100)
}
export const total = (s: State, b: Basket) =>
  ingredients.reduce((n, i) => n + quote(s, i) * (b[i] ?? 0), 0)
export function buy(s: State, b: Basket) {
  if (!marketOpen(s) || !Object.keys(b).every((i) => ingredients.includes(i as Item))) return false
  for (const i of ingredients) {
    const n = b[i] ?? 0
    if (!Number.isInteger(n) || n < 0 || n > 10 || n * items[i].pack + s.kitchen.stock[i] > 50000)
      return false
  }
  if (!transact(s, -total(s, b), 'market')) return false
  for (const i of ingredients) s.kitchen.stock[i] += (b[i] ?? 0) * items[i].pack
  s.business.visits++
  return true
}
export function customer(s: State) {
  return s.business.queue.find(
    (c) => c.stage === 'waiting' || c.stage === 'served' || c.stage === 'arriving',
  )
}
export function matches(s: State) {
  const order = customer(s)?.order
  return (
    !!order &&
    order.length === portions(s.kitchen.plate) &&
    order.every((i) => s.kitchen.plate[i]?.count === 1)
  )
}
export function serve(s: State) {
  const c = customer(s)
  if (!c || c.stage !== 'waiting' || !matches(s)) return false
  const quality = c.order.reduce((sum, i) => sum + s.kitchen.plate[i]!.quality, 0) / c.order.length
  const fair = c.order.reduce((sum, i) => sum + recipes[i].price, 0)
  c.rating = Math.max(
    1,
    Math.round(
      quality -
        Math.max(0, c.total / fair - 1) * 30 -
        Math.max(0, c.elapsed - 20) * 0.38 -
        s.business.dirty.filter(Boolean).length * 5,
    ),
  )
  c.qualities = c.order.map((id) => s.kitchen.plate[id]!.quality)
  c.stage = 'served'
  s.kitchen.plate = {}
  return true
}
export function pay(s: State) {
  const c = customer(s),
    b = s.business
  if (!c || c.stage !== 'served' || !transact(s, c.total, 'sale', c.order)) return false
  c.stage = 'seating'
  c.elapsed = 0
  b.rating = Math.round((b.rating * b.sales + c.rating) / (b.sales + 1))
  b.sales++
  b.delay = 5
  return true
}
export function clearTable(s: State, table: number) {
  const b = s.business
  if (!b.dirty[table] || b.carrying || s.kitchen.batch || portions(s.kitchen.plate)) return false
  b.dirty[table] = false
  b.carrying = true
  return true
}
export function washPlate(s: State) {
  if (!s.business.carrying || s.kitchen.plates >= 4) return false
  s.business.carrying = false
  s.kitchen.plates++
  return true
}
function invite(s: State) {
  const k = s.kitchen,
    b = s.business
  const table = b.dirty.findIndex((dirty, i) => !dirty && !b.queue.some((c) => c.table === i))
  if (table < 0 || (!k.plates && !portions(k.plate))) return
  const ready = (i: Dish) => k.trays[i] || k.plate[i]
  const sides = dishes.filter((i) => i !== 'nasi' && ready(i))
  if (!ready('nasi') || !sides.length) return
  const order: Dish[] = ['nasi', sides[(b.next - 1) % sides.length]]
  const total = order.reduce((n, i) => n + b.prices[i], 0)
  if (total > order.reduce((n, i) => n + recipes[i].price, 0) * 1.8) return
  b.queue.push({ id: b.next++, stage: 'arriving', elapsed: 0, order, total, rating: 0, table })
}
export function tickBusiness(s: State, dt: number) {
  const b = s.business
  b.delay = Math.max(0, b.delay - dt)
  for (const c of [...b.queue]) {
    c.elapsed += dt
    if (c.stage === 'arriving' && c.elapsed >= 4) {
      c.stage = 'waiting'
      c.elapsed = 0
    }
    if (c.stage === 'waiting' && c.elapsed >= 150) {
      c.stage = 'leaving'
      c.elapsed = 4
      b.delay = 5
    }
    if (c.stage === 'seating' && c.elapsed >= 4) {
      c.stage = 'eating'
      c.elapsed = 0
    }
    if (c.stage === 'eating' && c.elapsed >= 8) {
      c.stage = 'leaving'
      c.elapsed = 0
      b.dirty[c.table] = true
    }
    if (c.stage === 'leaving' && c.elapsed >= 8) b.queue.splice(b.queue.indexOf(c), 1)
  }
  const learningCleanup =
    s.guide.enabled &&
    b.sales > 0 &&
    !s.guide.done.includes('wash') &&
    (b.dirty.some(Boolean) ||
      b.carrying ||
      b.queue.some((c) => c.stage === 'eating' || c.stage === 'seating'))
  if (!learningCleanup && !b.delay && trading(s) && b.queue.length < 2 && !customer(s)) {
    invite(s)
    b.delay = 1
  }
}
export { pose } from '../world/route'
export function validBusiness(s: State) {
  const b = s.business
  const int = (v: number, max = 1e9) => Number.isSafeInteger(v) && v >= 0 && v <= max
  const list = (v: Dish[]) => Array.isArray(v) && v.every((i) => dishes.includes(i))
  if (
    !b ||
    !b.prices ||
    !dishes.every((i) => int(b.prices[i], 60000) && b.prices[i] >= 500) ||
    ![b.next, b.visits, b.sales].every((v) => int(v)) ||
    !int(b.rating, 100) ||
    !Number.isFinite(b.delay) ||
    b.delay < 0 ||
    typeof b.carrying !== 'boolean' ||
    typeof b.open !== 'boolean' ||
    !Array.isArray(b.dirty) ||
    b.dirty.length !== 2 ||
    !b.dirty.every((v) => typeof v === 'boolean')
  )
    return false
  if (
    !Array.isArray(b.ledger) ||
    !b.ledger.every(
      (v) =>
        Number.isSafeInteger(v.amount) &&
        int(v.day, s.day) &&
        list(v.food) &&
        (v.reason === 'sale'
          ? v.amount > 0
          : v.reason === 'market'
            ? v.amount < 0
            : v.reason === 'adjustment' && s.slot === 'dev'),
    )
  )
    return false
  if (
    !Array.isArray(b.queue) ||
    b.queue.length > 2 ||
    new Set(b.queue.map((c) => c.table)).size !== b.queue.length ||
    new Set(b.queue.map((c) => c.id)).size !== b.queue.length ||
    b.queue.filter((c) => ['arriving', 'served', 'waiting'].includes(c.stage)).length > 1 ||
    !b.queue.every(
      (c) =>
        int(c.id) &&
        int(c.table, 1) &&
        (!b.dirty[c.table] || c.stage === 'leaving') &&
        list(c.order) &&
        c.order.length === 2 &&
        (c.qualities === undefined ||
          (Array.isArray(c.qualities) &&
            c.qualities.length === 2 &&
            c.qualities.every((q) => int(q, 100) && q > 0))) &&
        c.order[0] === 'nasi' &&
        c.order[1] !== 'nasi' &&
        int(c.total, 120000) &&
        c.total > 0 &&
        int(c.rating, 100) &&
        Number.isFinite(c.elapsed) &&
        c.elapsed >= 0 &&
        ['arriving', 'waiting', 'served', 'seating', 'eating', 'leaving'].includes(c.stage),
    )
  )
    return false
  const plates =
    s.kitchen.plates +
    Number(!!portions(s.kitchen.plate)) +
    Number(b.carrying) +
    b.dirty.filter(Boolean).length +
    b.queue.filter((c) => ['served', 'seating', 'eating'].includes(c.stage)).length
  return plates === 4 && (!b.carrying || (!s.kitchen.batch && !portions(s.kitchen.plate)))
}
