import { t } from './game'
import { plans, requiredTier, type Gear } from './district'
import type { Station } from '../world/layout'

const ingredient = (
  id: string,
  en: string,
  unit: string,
  pack: number,
  price: number,
  stock: number,
  days: number,
  color: number,
) => ({ id, en, unit, pack, price, stock, days, color })
export const items = {
  shallot: ingredient('Bawang merah', 'Shallots', 'g', 100, 4500, 0, 15, 0xde7586),
  soy: ingredient('Kecap manis', 'Sweet soy', 'ml', 250, 9800, 0, 90, 0x482214),
  greens: ingredient('Kangkung', 'Water spinach', 'g', 300, 4500, 0, 3, 0x53ad3a),
  tomato: ingredient('Tomat', 'Tomato', 'g', 200, 4900, 0, 5, 0xeb3e22),
  basil: ingredient('Kemangi', 'Basil', 'g', 50, 2500, 0, 2, 0x6ead3a),
  orange: ingredient('Jeruk', 'Orange', 'pcs', 6, 12000, 0, 7, 0xffa117),
  beef: ingredient('Daging sapi', 'Beef', 'g', 400, 48000, 0, 2, 0xb63625),
  fish: ingredient('Ikan', 'Fish', 'g', 500, 16000, 0, 2, 0x86adc6),
  shrimp: ingredient('Udang', 'Shrimp', 'g', 250, 17000, 0, 2, 0xf29b75),
  squid: ingredient('Cumi', 'Squid', 'g', 250, 14000, 0, 2, 0xc686a5),
  flour: ingredient('Tepung', 'Flour', 'g', 500, 8000, 0, 90, 0xffefd5),
  butter: ingredient('Mentega', 'Butter', 'g', 200, 14500, 0, 7, 0xffd257),
  chips: ingredient('Cokelat butir', 'Chocolate chips', 'g', 100, 12000, 0, 45, 0x562c21),
  lpg: ingredient('LPG', 'LPG', 'x', 40, 18000, 40, 999, 0x4a9753),
  rice: ingredient('Beras', 'Rice', 'g', 1000, 15000, 800, 60, 0xfffbe2),
  chicken: ingredient('Ayam', 'Chicken', 'g', 500, 19000, 400, 2, 0xe89572),
  egg: ingredient('Telur', 'Egg', 'pcs', 6, 12000, 4, 12, 0xffdda1),
  tempe: ingredient('Tempe', 'Tempeh', 'g', 400, 6800, 400, 3, 0xe2c17c),
  oil: ingredient('Minyak', 'Oil', 'ml', 500, 9000, 500, 80, 0xffc637),
  salt: ingredient('Garam', 'Salt', 'g', 100, 1800, 100, 120, 0xffffff),
  garlic: ingredient('Bawang putih', 'Garlic', 'g', 100, 4800, 80, 15, 0xefddc3),
  chili: ingredient('Cabai', 'Chilies', 'g', 100, 5700, 100, 4, 0xe6331c),
  paste: ingredient('Terasi', 'Shrimp paste', 'g', 50, 3600, 40, 30, 0x9d4e35),
  tea: ingredient('Teh', 'Tea', 'g', 50, 5600, 50, 60, 0x794221),
  sugar: ingredient('Gula', 'Sugar', 'g', 500, 8500, 100, 90, 0xf7e9cc),
  ice: ingredient('Es batu', 'Ice', 'g', 500, 2000, 500, 5, 0xb7f5ff),
  water: ingredient('Air', 'Water', 'ml', 2000, 3000, 2000, 10, 0x61cde5),
}
export type Item = keyof typeof items
export const ingredients = Object.keys(items) as Item[]
export const itemName = (i: Item) => t(items[i].id, items[i].en)
type Amounts = Partial<Record<Item, number>>
function step(at: Station, id: string, en: string, hits: number, seconds = 0, temp = 0) {
  return { at, id, en, hits, seconds, temp }
}
export const steps = {
  heatWok: step('stove', 'Panaskan wajan', 'Heat wok', 1, 2, 160),
  oil: step('stove', 'Tuang minyak', 'Add oil', 1),
  spice: step('stove', 'Tumis bumbu', 'Sauté aromatics', 2),
  scramble: step('stove', 'Orak-arik telur', 'Scramble egg', 2),
  toss: step('stove', 'Masukkan nasi & aduk', 'Add rice and stir', 3),
  finish: step('stove', 'Tuang kecap & aduk', 'Add sweet soy and toss', 2, 4, 165),
  measure: step('prep', 'Timbang bahan', 'Measure ingredients', 2),
  dough: step('prep', 'Aduk adonan', 'Mix dough', 4),
  chips: step('prep', 'Tambahkan cokelat', 'Fold in chips', 2),
  shape: step('prep', 'Bentuk kukis', 'Shape cookies', 3),
  tray: step('prep', 'Susun di loyang', 'Place cookies on tray', 2),
  bake: step('stove', 'Atur oven & panggang', 'Set oven and bake', 1, 9, 175),
  saute: step('stove', 'Tumis sambil diaduk', 'Stir-fry', 2, 5, 155),
  squeeze: step('prep', 'Peras jeruk', 'Squeeze oranges', 3),
  simmer: step('stove', 'Masak perlahan', 'Simmer slowly', 2, 10, 105),
  wash: step('sink', 'Cuci beras', 'Rinse rice', 3),
  steam: step('rice', 'Tambah air & masak', 'Add water & steam', 1, 5, 100),
  chop: step('prep', 'Potong & bumbui', 'Cut & season', 4),
  mix: step('prep', 'Kocok telur', 'Beat eggs', 3),
  fry: step('stove', 'Goreng & balik', 'Fry & turn', 2, 6, 170),
  grind: step('mortar', 'Ulek sambal', 'Grind sambal', 5),
  brew: step('stove', 'Seduh teh', 'Brew tea', 1, 4, 94),
  pour: step('prep', 'Tambah gula & es', 'Mix in sugar & ice', 2),
}
type Action = keyof typeof steps
function dish(
  id: string,
  en: string,
  equipment: Gear | undefined,
  title: string,
  needs: Amounts,
  actions: Action[],
  yieldCount: number,
  price: number,
  color: number,
) {
  return {
    id,
    icon: id,
    model: id,
    key: 'food.' + id,
    en,
    equipment,
    tier: equipment ? requiredTier(equipment) : 1,
    title,
    needs,
    actions,
    yieldCount,
    price,
    color,
  }
}
export const recipes = {
  nasi: dish(
    'nasi',
    'Steamed rice',
    undefined,
    'Nasi Putih',
    { rice: 400, water: 600 },
    ['wash', 'steam'],
    4,
    5000,
    0xfff7d5,
  ),
  ayam: dish(
    'ayam',
    'Fried chicken',
    undefined,
    'Ayam Goreng',
    { chicken: 400, garlic: 12, salt: 5, oil: 80 },
    ['chop', 'fry'],
    4,
    12000,
    0xde641b,
  ),
  telur: dish(
    'telur',
    'Omelette',
    undefined,
    'Telur Dadar',
    { egg: 2, salt: 2, oil: 25 },
    ['mix', 'fry'],
    2,
    6000,
    0xffc02f,
  ),
  tempe: dish(
    'tempe',
    'Fried tempeh',
    undefined,
    'Tempe Goreng',
    { tempe: 200, garlic: 6, salt: 3, oil: 40 },
    ['chop', 'fry'],
    4,
    3500,
    0xb76522,
  ),
  sambal: dish(
    'sambal',
    'Sambal terasi',
    undefined,
    'Sambal Terasi',
    { chili: 50, garlic: 10, paste: 10, salt: 3 },
    ['grind'],
    5,
    2000,
    0xcc2d10,
  ),
  teh: dish(
    'teh',
    'Iced sweet tea',
    undefined,
    'Es Teh Manis',
    { tea: 8, sugar: 36, water: 500, ice: 120 },
    ['brew', 'pour'],
    2,
    4000,
    0xcb6221,
  ),
  eilla: dish(
    'eilla',
    'Nasi Goreng Eilla',
    'wok',
    'Nasi Goreng Eilla',
    { rice: 300, egg: 3, garlic: 12, shallot: 18, soy: 25, oil: 30, chili: 12, lpg: 1 },
    ['wash', 'steam', 'chop', 'heatWok', 'oil', 'spice', 'scramble', 'toss', 'finish'],
    3,
    19000,
    0xb3591b,
  ),
  annya: dish(
    'annya',
    'Cookies Annya',
    'oven',
    'Cookies Annya',
    { flour: 180, butter: 90, sugar: 75, egg: 1, chips: 50, lpg: 1 },
    ['measure', 'dough', 'chips', 'shape', 'tray', 'bake'],
    6,
    9000,
    0xde9238,
  ),
  ikan: dish(
    'ikan',
    'Fried fish',
    undefined,
    'Ikan Goreng',
    { fish: 500, garlic: 15, salt: 5, oil: 60, basil: 10, lpg: 1 },
    ['chop', 'fry'],
    4,
    14000,
    0xb3702f,
  ),
  kangkung: dish(
    'kangkung',
    'Water spinach',
    undefined,
    'Tumis Kangkung',
    { greens: 300, tomato: 50, garlic: 10, chili: 15, oil: 15, lpg: 1 },
    ['chop', 'saute'],
    4,
    6500,
    0x548722,
  ),
  jeruk: dish(
    'jeruk',
    'Iced orange',
    undefined,
    'Es Jeruk',
    { orange: 3, ice: 100, sugar: 24, water: 320 },
    ['squeeze', 'pour'],
    2,
    7000,
    0xffa427,
  ),
  rendang: dish(
    'rendang',
    'Rendang',
    'stove',
    'Rendang Sapi',
    { beef: 400, shallot: 25, chili: 25, garlic: 14, salt: 5, oil: 28, lpg: 2 },
    ['chop', 'grind', 'simmer'],
    4,
    27000,
    0x602614,
  ),
}
export type Dish = keyof typeof recipes
export const dishName = (id: Dish) => t(recipes[id].title, recipes[id].en)
export const requirement = Object.fromEntries(
  Object.entries(recipes)
    .filter(([, v]) => v.equipment)
    .map(([key, v]) => [key, v.equipment]),
) as Partial<Record<Dish, Gear>>
export function yieldSize(k: Kitchen, d: Dish) {
  const a = recipes[d].actions
  return (
    recipes[d].yieldCount +
    Number(
      (k.gear.includes('cooker') && a.includes('steam')) ||
        (k.gear.includes('fryer') && a.includes('fry')) ||
        (k.gear.includes('stove') && a.some((i) => steps[i].at === 'stove' && i !== 'bake')),
    )
  )
}
export const trayLimit = (k: Kitchen) => (k.gear.includes('cabinet') ? 36 : k.tier === 1 ? 12 : 24)
export const displaySlots = (tier: number) => 2 * plans[tier - 1].displayColumns
export const onDisplay = (k: Kitchen) =>
  dishes.filter((id) => !!k.trays[id]?.count).slice(0, displaySlots(k.tier))
export const dishes = Object.keys(recipes) as Dish[]
type Serving = { count: number; quality: number }
type Food = Partial<Record<Dish, Serving>>
export type Batch = {
  dish: Dish
  index: number
  score: number
  hits: number
  elapsed: number
  heat: number
  temp: number
  penalty: number
  running: boolean
}
export function kitchen() {
  const stock = {} as Record<Item, number>
  for (const i of ingredients) stock[i] = items[i].stock
  return {
    gear: [] as Gear[],
    tier: 1,
    age: {} as Partial<Record<Item, number>>,
    stock,
    batch: null as Batch | null,
    trays: {} as Food,
    plate: {} as Food,
    plates: 4,
  }
}
export type Kitchen = ReturnType<typeof kitchen>
export const current = (b: Batch) => recipes[b.dish].actions[b.index]
export function unlocked(k: Kitchen, id: Dish) {
  const gear = requirement[id]
  return !gear || (k.tier >= requiredTier(gear) && k.gear.includes(gear))
}
export function available(k: Kitchen, id: Dish) {
  return unlocked(k, id) && ingredients.every((i) => k.stock[i] >= (recipes[id].needs[i] ?? 0))
}
export function startBatch(k: Kitchen, id: Dish) {
  if (
    !dishes.includes(id) ||
    k.batch ||
    !available(k, id) ||
    portions(k.plate) ||
    (k.trays[id]?.count ?? 0) + yieldSize(k, id) > trayLimit(k)
  )
    return false
  for (const i of ingredients) k.stock[i] -= recipes[id].needs[i] ?? 0
  k.batch = {
    dish: id,
    index: 0,
    score: 100,
    hits: 0,
    elapsed: 0,
    heat: 2,
    temp: 25,
    penalty: 0,
    running: false,
  }
  return true
}
export function putBack(k: Kitchen) {
  if (!k.batch || k.batch.index || k.batch.running || k.batch.hits) return false
  for (const i of ingredients) k.stock[i] += recipes[k.batch.dish].needs[i] ?? 0
  k.batch = null
  return true
}
export function advanceHeat(b: Batch, dt: number) {
  const config = steps[current(b)]
  if (!b.running || !config?.seconds) return
  const target = config.temp * (0.52 + 0.24 * b.heat)
  b.temp += (target - b.temp) * (1 - Math.exp(-dt * 1.85))
  b.elapsed += dt * Math.min(1.35, b.temp / config.temp)
  if (b.elapsed > config.seconds + 1.3) b.penalty += dt * 12
  if (b.temp > config.temp * 1.11) b.penalty += dt * 3.5
}
export function perform(k: Kitchen, at: Station, accuracy: number) {
  const b = k.batch
  if (!b || !Number.isFinite(accuracy)) return false
  const op = steps[current(b)]
  if (!op || op.at !== at) return false
  if (op.seconds && !b.running) {
    b.running = true
    return true
  }
  if (op.seconds) {
    const goal = (op.seconds * (b.hits + 1)) / op.hits
    if (b.elapsed < goal * 0.7) return false
    b.penalty += Math.abs(b.elapsed - goal) * 4 + Math.abs(b.temp - op.temp) * 0.09
  } else b.penalty += (Math.max(0, 1 - Math.max(0, Math.min(1, accuracy))) * 24) / op.hits
  b.hits++
  if (b.hits >= op.hits) {
    b.score = Math.max(12, Math.round(b.score - b.penalty))
    b.index++
    b.hits = b.elapsed = b.penalty = 0
    b.temp = 25
    b.running = false
  }
  return true
}
export function portions(food: Food) {
  return dishes.reduce((n, id) => n + (food[id]?.count ?? 0), 0)
}
function add(food: Food, id: Dish, n: number, q: number) {
  const old = food[id] ?? { count: 0, quality: 0 }
  const count = n + old.count
  food[id] = { count, quality: Math.round((old.count * old.quality + n * q) / count) }
}
export function deposit(k: Kitchen) {
  const b = k.batch
  if (!b || current(b)) return false
  const n = yieldSize(k, b.dish)
  if ((k.trays[b.dish]?.count ?? 0) + n > trayLimit(k)) return false
  add(k.trays, b.dish, n, b.score)
  k.batch = null
  return true
}
export function plate(k: Kitchen, id: Dish, undo = false) {
  if (!dishes.includes(id) || k.batch) return false
  const from = undo ? k.plate : k.trays,
    to = undo ? k.trays : k.plate
  const f = from[id]
  if (
    !f ||
    !Number.isSafeInteger(f.count) ||
    f.count <= 0 ||
    (undo && (to[id]?.count ?? 0) >= trayLimit(k)) ||
    (!undo && ((!k.plates && !portions(k.plate)) || portions(k.plate) >= 8))
  )
    return false
  if (!undo && !portions(k.plate)) k.plates--
  add(to, id, 1, f.quality)
  if (!--f.count) delete from[id]
  if (undo && !portions(k.plate)) k.plates++
  return true
}
export const quality = (q: number) =>
  q >= 98
    ? t('Sempurna', 'Perfect')
    : q >= 86
      ? t('Istimewa', 'Excellent')
      : q >= 70
        ? t('Enak', 'Good')
        : q >= 48
          ? t('Cukup', 'Acceptable')
          : t('Buruk', 'Poor')
export function validKitchen(k: Kitchen) {
  const int = (n: number, max = 1e7) => Number.isSafeInteger(n) && n >= 0 && n <= max
  const food = (v: Food) =>
    v &&
    Object.keys(v).every((x) => dishes.includes(x as Dish)) &&
    dishes.every((i) => {
      const f = v[i]
      return (
        f === undefined ||
        (!!f && int(f.count, trayLimit(k)) && f.count > 0 && int(f.quality, 100) && f.quality > 0)
      )
    })
  const b = k.batch
  return (
    k &&
    k.stock &&
    Object.keys(k.stock).length === ingredients.length &&
    ingredients.every((i) => int(k.stock[i])) &&
    food(k.trays) &&
    food(k.plate) &&
    int(k.plates, 36) &&
    !!k.age &&
    Object.entries(k.age).every(([i, v]) => ingredients.includes(i as Item) && int(v, 9999)) &&
    portions(k.plate) <= 8 &&
    (b === null ||
      (!portions(k.plate) &&
        dishes.includes(b.dish) &&
        unlocked(k, b.dish) &&
        int(b.index, recipes[b.dish].actions.length) &&
        int(b.score, 100) &&
        b.score >= 12 &&
        int(b.hits, (steps[current(b)]?.hits ?? 1) - 1) &&
        [b.elapsed, b.temp, b.penalty].every((v) => Number.isFinite(v) && v >= 0) &&
        int(b.heat, 3) &&
        b.heat >= 1 &&
        typeof b.running === 'boolean'))
  )
}
