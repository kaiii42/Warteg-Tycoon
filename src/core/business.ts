import { approachTime, leaveTime } from '../world/route'
import { guestLooks } from './appearance'
import { dishes, recipes, items, ingredients, portions, type Item, type Dish } from './kitchen'
import type { State } from './game'
import { trading, trafficDelay } from './day'
import { count, meal, profiles, types, maxOrder, type Profile } from './orders'
import {
  isOpen,
  requiredTier,
  branchCost,
  plans,
  upgrades,
  equipment,
  gear,
  type Gear,
  type Shop,
} from './district'

export const expenses = [
  'ingredients',
  'equipment',
  'employees',
  'renovation',
  'operations',
  'legacy',
] as const
type Transaction = {
  category?: (typeof expenses)[number]
  satisfaction?: number
  day: number
  amount: number
  reason: 'market' | 'sale' | 'adjustment'
  receipt?: string
  food: Dish[]
}
type Stage = 'arriving' | 'waiting' | 'served' | 'seating' | 'eating' | 'leaving'
export type Guest = {
  profile?: Profile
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
export const guests = guestLooks.map((a) => a.id)
export function business() {
  const prices = {} as Record<Dish, number>
  for (const i of dishes) prices[i] = recipes[i].price
  return {
    prices,
    openingRating: 0,
    waste: 0,
    arrears: 0,
    ledger: [] as Transaction[],
    queue: [] as Guest[],
    next: 1,
    dirty: [false, false, false, false],
    carrying: false,
    open: true,
    delay: 0,
    rating: 0,
    sales: 0,
    visits: 0,
  }
}
export function transact(
  s: State,
  amount: number,
  reason: Transaction['reason'],
  food: Dish[] = [],
  category: Transaction['category'] = 'ingredients',
) {
  if (
    !Number.isSafeInteger(amount) ||
    !amount ||
    !Number.isSafeInteger(s.balance + amount) ||
    s.balance + amount < 0
  )
    return false
  s.balance += amount
  s.business.ledger.push({
    amount,
    day: s.day,
    reason,
    food,
    ...(reason === 'market' ? { category } : {}),
  })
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
export function dailyReport(s: State) {
  const rows = s.business.ledger.filter((v) => v.day === s.day)
  const cost = (category: Transaction['category']) =>
    0 -
    rows.reduce(
      (n, v) => n + (v.reason === 'market' && (v.category ?? 'legacy') === category ? v.amount : 0),
      0,
    )
  const ratings = rows.flatMap((v) => (v.satisfaction === undefined ? [] : [v.satisfaction]))
  const sold = rows.filter((v) => v.reason === 'sale').flatMap((v) => v.food)
  const ordered = dishes
    .map((id) => ({ id, n: count(sold, id) }))
    .filter((v) => v.n)
    .sort((a, b) => b.n - a.n)
  return {
    ...totals(s, s.day),
    costs: expenses.map(cost),
    customers: ratings.length,
    satisfaction: ratings.length
      ? Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length)
      : undefined,
    best: ordered[0],
    least: ordered.at(-1),
    change: s.business.rating - s.business.openingRating,
  }
}
export function quote(s: State, i: Item, id: Shop = 'market') {
  // The original market's price cycle uses the legacy ingredient order starting at rice.
  const index = ingredients.indexOf(i)
  const base = ingredients.indexOf('rice')
  const offset = id === 'market' && index >= base ? index - base : index
  const variation = s.day === 1 ? 0 : ((s.day * (id === 'market' ? 17 : 19) + offset * 23) % 17) - 8
  const shop = s.estate.suppliers[id]
  return Math.round(
    (items[i].price * (100 + variation - (id === 'market' ? 0 : 6) - Math.min(5, shop.visits))) / 100,
  )
}
export const total = (s: State, b: Basket, id: Shop = 'market') =>
  ingredients.reduce((n, i) => n + quote(s, i, id) * (b[i] ?? 0), 0)
export function roomFor(s: State, i: Item, id: Shop) {
  const k = s.kitchen,
    cold = items[i].days <= 7
  const capacity =
    plans[s.estate.tier - 1].storage +
    (k.gear.includes('shelves') ? 5000 : 0) +
    (cold && k.gear.includes('fridge') ? 10000 : 0) +
    (cold && k.gear.includes('freezer') ? 15000 : 0)
  return Math.max(
    0,
    Math.min(
      10,
      s.estate.suppliers[id].stock[i] ?? 0,
      Math.floor((capacity - k.stock[i]) / items[i].pack),
    ),
  )
}
export function buy(s: State, b: Basket, id: Shop = 'market') {
  if (!isOpen(s.minutes, id) || !Object.keys(b).every((i) => ingredients.includes(i as Item)))
    return false
  const a = s.estate.suppliers[id],
    k = s.kitchen
  for (const i of ingredients) {
    const n = b[i] ?? 0
    if (!Number.isInteger(n) || n < 0 || n > roomFor(s, i, id)) return false
  }
  if (!transact(s, -total(s, b, id), 'market')) return false
  for (const i of ingredients)
    if (b[i]) {
      a.stock[i]! -= b[i]!
      if (!k.stock[i]) delete k.age[i]
      k.stock[i] += b[i]! * items[i].pack
    }
  s.business.ledger.at(-1)!.receipt = ingredients
    .filter((i) => b[i])
    .map((i) => items[i].id + ' ×' + b[i])
    .join(', ')
  a.visits++
  s.business.visits++
  return true
}
export function safeSite(s: State) {
  const b = s.business
  return (
    !b.open &&
    !b.queue.length &&
    !b.carrying &&
    !b.dirty.some(Boolean) &&
    !s.kitchen.batch &&
    !portions(s.kitchen.plate)
  )
}
export function rebuild(s: State, tier: number) {
  const p = plans[tier - 1]
  s.kitchen.tier = s.estate.tier = tier
  if (tier < 5) {
    s.estate.branch = false
    s.estate.dispatchDay = 0
  }
  s.estate.limit = 0
  s.estate.staff = Math.min(s.estate.staff, tier - 1)
  s.kitchen.plates = p.capacity
  s.business.dirty = Array<boolean>(p.capacity).fill(false)
  for (const plan of plans.slice(0, tier))
    for (const id of plan.kit) if (!s.kitchen.gear.includes(id)) s.kitchen.gear.push(id)
}
export function eligible(s: State) {
  const plan = plans[s.estate.tier]
  return (
    !!plan &&
    safeSite(s) &&
    s.balance >= plan.cost &&
    s.business.sales >= plan.sales &&
    s.business.rating >= plan.rating
  )
}
export function renovate(s: State, tier: number) {
  if (
    !isOpen(s.minutes, 'builder') ||
    tier !== s.estate.tier + 1 ||
    !eligible(s) ||
    !transact(s, -plans[tier - 1].cost, 'market', [], 'renovation')
  )
    return false
  rebuild(s, tier)
  s.estate.suppliers.builder.visits++
  return true
}
export function improve(s: State, id: Shop, key: Gear) {
  if (
    !isOpen(s.minutes, id) ||
    !gear.includes(key) ||
    s.estate.tier < requiredTier(key) ||
    s.kitchen.gear.includes(key) ||
    s.kitchen.batch ||
    id !== (equipment.includes(key) ? 'tools' : 'builder') ||
    !transact(s, -upgrades[key][1], 'market', [], equipment.includes(key) ? 'equipment' : 'renovation')
  )
    return false
  s.kitchen.gear.push(key)
  s.estate.suppliers[id].visits++
  return true
}
export const wage = 25000
export function hire(s: State) {
  if (s.estate.staff >= s.estate.tier - 1 || !transact(s, -wage, 'market', [], 'employees')) return false
  s.estate.staff++
  return true
}
export function openBranch(s: State) {
  const e = s.estate
  if (e.tier !== 5 || e.staff !== 4 || e.branch || !transact(s, -branchCost, 'market', [], 'operations'))
    return false
  e.branch = true
  return true
}
// The second outlet takes one wholesale delivery a day. Never sell food promised at the till.
export function dispatch(s: State, id: Dish) {
  const e = s.estate,
    tray = s.kitchen.trays[id]
  if (
    !e.branch ||
    e.dispatchDay === s.day ||
    customer(s) ||
    !dishes.includes(id) ||
    !tray ||
    tray.count < 4 ||
    tray.quality < 60
  )
    return false
  if (!transact(s, recipes[id].price * 3, 'sale', [id, id, id, id])) return false
  tray.count -= 4
  if (!tray.count) delete s.kitchen.trays[id]
  e.dispatchDay = s.day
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
    order.every((i) => s.kitchen.plate[i]?.count === count(order, i))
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
  b.ledger.at(-1)!.satisfaction = c.rating
  c.stage = 'seating'
  c.elapsed = 0
  b.rating = Math.round((b.rating * b.sales + c.rating) / (b.sales + 1))
  b.sales++
  b.delay = trafficDelay(s, c.profile)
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
  if (!s.business.carrying || s.kitchen.plates >= s.business.dirty.length) return false
  s.business.carrying = false
  // Leave time for the first report, then resume arrivals even if the guide is ignored.
  if (s.guide.enabled && s.business.sales === 1 && !s.guide.done.includes('wash'))
    s.business.delay = Math.max(35, s.business.delay)
  s.kitchen.plates++
  return true
}
function invite(s: State) {
  const k = s.kitchen,
    b = s.business
  const cap = s.estate.limit || b.dirty.length
  let table = -1
  for (let n = 0; n < cap; n++) {
    const i = (b.sales + n) % cap
    if (!b.dirty[i] && !b.queue.some((c) => c.table === i)) {
      table = i
      break
    }
  }
  if (table < 0 || (!k.plates && !portions(k.plate))) return
  const tutorial = s.guide.enabled && !b.sales
  const ready = (id: Dish) => k.trays[id] || k.plate[id]
  const sides = dishes.filter((id) => id !== 'nasi' && ready(id))
  let profile: Profile = types[(b.next - 1) % types.length],
    order: Dish[]
  if (ready('nasi') && !sides.length) return
  if (tutorial) {
    const side = sides.find(
      (i) => b.prices.nasi + b.prices[i] <= 1.8 * (recipes.nasi.price + recipes[i].price),
    )
    if (!ready('nasi') || !side) return
    order = ['nasi', side]
    profile = 'pekerja'
  } else {
    order = meal(s, profile)
    for (const alt of types)
      if (!order.length) {
        profile = alt
        order = meal(s, alt)
      }
  }
  if (!order.length) return
  const total = order.reduce((n, i) => n + b.prices[i], 0)
  if (total > profiles[profile].budget) profile = 'istimewa'
  b.queue.push({ id: b.next++, stage: 'arriving', elapsed: 0, order, profile, total, rating: 0, table })
}
export function tickBusiness(s: State, dt: number) {
  const b = s.business
  b.delay = Math.max(0, b.delay - dt)
  for (let index = b.queue.length - 1; index >= 0; index--) {
    const c = b.queue[index]
    c.elapsed += dt
    if (
      c.stage === 'served' &&
      s.estate.staff >= 3 &&
      (!s.guide.enabled || s.guide.done.includes('pay'))
    )
      pay(s)
    if (c.stage === 'arriving' && c.elapsed >= 4) {
      c.stage = 'waiting'
      c.elapsed = 0
    }
    if (c.stage === 'waiting' && c.elapsed >= profiles[c.profile ?? 'hemat'].patience) {
      c.stage = 'leaving'
      c.elapsed = 4
      b.delay = 5
    }
    if (c.stage === 'seating' && c.elapsed >= approachTime(c.table)) {
      c.stage = 'eating'
      c.elapsed = 0
    }
    if (c.stage === 'eating' && c.elapsed >= 8) {
      c.stage = 'leaving'
      c.elapsed = 0
      b.dirty[c.table] = true
    }
    if (c.stage === 'leaving' && c.elapsed >= (c.rating ? leaveTime(c.table) : 8))
      b.queue.splice(index, 1)
  }
  const learningCleanup =
    s.guide.enabled &&
    b.sales > 0 &&
    !s.guide.done.includes('wash') &&
    (b.dirty.some(Boolean) ||
      b.carrying ||
      b.queue.some((c) => c.stage === 'eating' || c.stage === 'seating'))
  if (s.estate.staff && !learningCleanup) {
    const i = b.dirty.findIndex((dirty, i) => dirty && !b.queue.some((c) => c.table === i))
    if (i >= 0) {
      b.dirty[i] = false
      s.kitchen.plates++
    }
  }
  if (
    !learningCleanup &&
    !b.delay &&
    trading(s) &&
    b.queue.length < (s.estate.limit || b.dirty.length) &&
    !customer(s)
  ) {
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
    !int(b.waste) ||
    !int(b.arrears, Number.MAX_SAFE_INTEGER) ||
    !int(b.openingRating, 100) ||
    !b.prices ||
    !dishes.every((i) => int(b.prices[i], 60000) && b.prices[i] >= 500) ||
    ![b.next, b.visits, b.sales].every((v) => int(v)) ||
    !int(b.rating, 100) ||
    !Number.isFinite(b.delay) ||
    b.delay < 0 ||
    typeof b.carrying !== 'boolean' ||
    typeof b.open !== 'boolean' ||
    !Array.isArray(b.dirty) ||
    b.dirty.length !== plans[s.estate.tier - 1].capacity ||
    !b.dirty.every((v) => typeof v === 'boolean')
  )
    return false
  if (
    !Array.isArray(b.ledger) ||
    !b.ledger.every(
      (v) =>
        Number.isSafeInteger(v.amount) &&
        int(v.day, s.day) &&
        (v.category === undefined || expenses.includes(v.category)) &&
        (v.satisfaction === undefined || int(v.satisfaction, 100)) &&
        list(v.food) &&
        (v.receipt === undefined ||
          (typeof v.receipt === 'string' &&
            /^[A-Za-z0-9 ,×]+$/.test(v.receipt) &&
            v.receipt.length <= 800)) &&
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
    b.queue.length > b.dirty.length ||
    new Set(b.queue.map((c) => c.table)).size !== b.queue.length ||
    new Set(b.queue.map((c) => c.id)).size !== b.queue.length ||
    b.queue.filter((c) => ['arriving', 'served', 'waiting'].includes(c.stage)).length > 1 ||
    !b.queue.every(
      (c) =>
        int(c.id) &&
        c.id > 0 &&
        int(c.table, b.dirty.length - 1) &&
        (!b.dirty[c.table] || c.stage === 'leaving') &&
        list(c.order) &&
        c.order.length >= 1 &&
        c.order.length <= maxOrder &&
        !!c.profile &&
        types.includes(c.profile) &&
        (c.qualities === undefined ||
          (Array.isArray(c.qualities) &&
            c.qualities.length === c.order.length &&
            c.qualities.every((q) => int(q, 100) && q > 0))) &&
        int(c.total, 60000 * maxOrder) &&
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
  return plates === b.dirty.length && (!b.carrying || (!s.kitchen.batch && !portions(s.kitchen.plate)))
}
