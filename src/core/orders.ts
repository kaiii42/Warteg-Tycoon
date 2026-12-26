import { intensity } from './weather'
import type { State } from './game'
import { dishes, recipes, type Dish } from './kitchen'

export const maxOrder = 7
export const category: Record<Dish, string> = {
  nasi: 'rice',
  eilla: 'main',
  ayam: 'side',
  telur: 'side',
  tempe: 'side',
  ikan: 'side',
  rendang: 'side',
  kangkung: 'veg',
  sambal: 'chili',
  teh: 'drink',
  jeruk: 'drink',
  annya: 'dessert',
}
export const icons: Record<string, string> = {
  rice: '🍚',
  main: '🍳',
  side: '🍗',
  veg: '🥬',
  chili: '🌶',
  drink: '🥤',
  dessert: '🍪',
}
function profile(
  hunger: number,
  budget: number,
  preferred: string[],
  favorite: Dish,
  dislike: Dish,
  portion: number,
  drink: number,
  dessert: number,
  patience: number,
  spending: number,
  variety: number,
) {
  return {
    hunger,
    budget,
    preferred,
    favorite,
    dislike,
    portion,
    drink,
    dessert,
    patience,
    spending,
    variety,
  }
}
export const profiles = {
  hemat: profile(2, 20000, ['rice', 'side'], 'tempe', 'rendang', 1, 0.12, 0, 150, 0.4, 0.3),
  pelajar: profile(3, 26000, ['rice', 'side', 'drink'], 'telur', 'sambal', 1, 0.9, 0.3, 160, 0.6, 0.6),
  pekerja: profile(5, 45000, ['rice', 'side', 'veg'], 'ayam', 'annya', 1, 0.8, 0.05, 170, 0.85, 0.8),
  lapar: profile(7, 85000, ['rice', 'side', 'veg', 'chili'], 'ikan', 'jeruk', 2, 0.85, 0.4, 210, 1, 0.6),
  istimewa: profile(
    5,
    95000,
    ['main', 'side', 'dessert'],
    'rendang',
    'tempe',
    1,
    0.95,
    0.85,
    180,
    1.4,
    0.95,
  ),
  santai: profile(2, 26000, ['dessert', 'drink', 'main'], 'annya', 'sambal', 1, 0.98, 1, 140, 0.9, 0.7),
  ringan: profile(1, 27000, ['main', 'dessert', 'drink'], 'eilla', 'sambal', 1, 0.4, 0.7, 130, 1, 0.9),
}
export type Profile = keyof typeof profiles
export const types = Object.keys(profiles) as Profile[]
export const count = (a: Dish[], i: Dish) => a.filter((v) => v === i).length
export function popularity(s: State) {
  const sales = {} as Record<Dish, number>
  for (const d of dishes) sales[d] = 0
  for (const v of s.business.ledger) for (const d of v.food) sales[d]++
  return sales
}
export const demand = {
  iced: 0.23,
  warm: 0.28,
  favorite: 2.6,
  preferred: 1.7,
  disliked: 0.09,
  repeat: 0.42,
  afternoon: 1.65,
}
export function weights(s: State, type: Profile) {
  const p = profiles[type],
    b = s.business,
    k = s.kitchen
  const recent = b.ledger.slice(-3).flatMap((v) => v.food)
  const sold = popularity(s),
    rain = intensity(s.weather, 1)
  return dishes.map((id) => {
    const price = b.prices[id],
      base = recipes[id].price,
      kind = category[id]
    const amount = (k.trays[id]?.count ?? 0) + (k.plate[id]?.count ?? 0)
    const quality = (k.trays[id] ?? k.plate[id])?.quality ?? 0
    const affinity =
      id === p.dislike
        ? demand.disliked
        : id === p.favorite
          ? demand.favorite
          : p.preferred.includes(kind)
            ? demand.preferred
            : 1
    const snack = kind === 'drink' || kind === 'dessert'
    const weight =
      !amount || price > base * 1.8 || price > p.budget
        ? 0
        : affinity *
          (kind === 'drink' ? 1 + demand.iced * (1 - rain) : 1 + demand.warm * rain) *
          (snack && s.minutes >= 840 ? demand.afternoon : 1) *
          (kind === 'drink' ? p.drink : kind === 'dessert' ? p.dessert : 1) *
          (1 + Math.min(0.45, sold[id] * 0.03)) *
          (0.3 + (quality / 100) * p.spending) *
          (1 + Math.min(amount, 6) * 0.04) *
          (1 + (b.rating / 180) * (base / 15000)) *
          (base / price) ** (1 / p.spending) *
          (recent.includes(id) ? demand.repeat : 1)
    return { id, kind, price, amount, weight }
  })
}
// Stable for one arrival, including across reloads. No simulation randomness per frame.
export function meal(s: State, type: Profile) {
  const p = profiles[type],
    menu = weights(s, type),
    order: Dish[] = []
  let seed = (s.business.next * 3571 + s.day * 1033) % 2147483647,
    spent = 0
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const add = (allowed: string[]) => {
    const options = menu.filter(
      (m) =>
        m.weight > 0 &&
        allowed.includes(m.kind) &&
        m.price + spent <= p.budget &&
        count(order, m.id) < Math.min(p.portion, m.amount),
    )
    const scores = options.map((m) => m.weight * (order.includes(m.id) ? 1 - p.variety : 1))
    let r = roll() * scores.reduce((a, b) => a + b, 0)
    const pick = options.find((_, i) => (r -= scores[i]) < 0)
    if (!pick) return false
    order.push(pick.id)
    spent += pick.price
    return true
  }
  const limit = Math.min(maxOrder, p.hunger + Number(s.estate.tier >= 3 && p.hunger >= 3))
  const start =
    type === 'santai' ? ['dessert', 'main'] : type === 'ringan' ? p.preferred : ['rice', 'main']
  if (!add(start) && !add(['side', 'veg', 'main', 'dessert', 'drink'])) return []
  const snack = category[order[0]] === 'dessert'
  if (!snack && order[0] === 'nasi' && limit >= 2 && !add(['side', 'veg'])) return []
  if (order.length < limit && roll() < p.drink) add(['drink'])
  if (!snack && order.length < limit && roll() < p.dessert) add(['dessert'])
  while (!snack && order.length < limit && add(['side', 'veg', 'chili'])) {
    /* capacity and stock bounded */
  }
  return order
}
