import type { Item } from './kitchen'
import type { State } from './game'

function supplier(
  x: number,
  title: string,
  merchant: string,
  opens: number,
  closes: number,
  color: number,
  bio: string,
  hello: string,
  goods: Item[],
) {
  return { x, title, merchant, opens, closes, color, bio, hello, goods }
}
export const district = {
  meat: supplier(
    -16,
    'Toko Daging',
    'Pak Budi',
    6,
    17,
    0xc94336,
    'Jagal pasar sejak muda · teliti',
    'Paha atau dada? Saya potongkan sekalian, ya.',
    ['chicken', 'beef', 'egg'],
  ),
  fish: supplier(
    -11,
    'Toko Ikan',
    'Pak Rahmat',
    5,
    15,
    0x187697,
    'Nelayan pesisir · periang',
    'Baru turun dari perahu! Mau ikan yang mana?',
    ['fish', 'shrimp', 'squid', 'ice'],
  ),
  grocer: supplier(
    -6,
    'Toko Sembako',
    'Bu Ratna',
    6,
    21,
    0xa05025,
    'Pemilik toko keluarga · hemat',
    'Kalau sering bikin kue, beli sekalian untuk seminggu.',
    ['rice', 'oil', 'flour', 'salt', 'sugar', 'soy', 'paste', 'butter', 'chips', 'tea', 'water', 'egg'],
  ),
  market: supplier(
    -1,
    'Pasar Melati',
    'Bu Sari',
    5,
    17,
    0x167154,
    'Petani sayur · ramah',
    'Dulu Kakek selalu pilih cabai sendiri. Coba lihat yang merah ini!',
    [
      'rice',
      'chicken',
      'egg',
      'tempe',
      'oil',
      'salt',
      'garlic',
      'chili',
      'paste',
      'tea',
      'sugar',
      'ice',
      'water',
      'greens',
      'orange',
      'shallot',
      'tomato',
      'basil',
    ],
  ),
  tools: supplier(
    4,
    'Toko Peralatan',
    'Pak Hendra',
    8,
    18,
    0x305587,
    'Teknisi dapur · tekun',
    'Saya pasang sampai siap pakai. Mau coba wajan besar?',
    [],
  ),
  builder: supplier(
    9,
    'Toko Bangunan',
    'Pak Joko',
    8,
    17,
    0x975327,
    'Tukang langganan Kakek · sabar',
    'Bangku lama masih kuat. Kalau mau tambah ruang, tutup warteg dulu, ya.',
    [],
  ),
  gas: supplier(
    14,
    'Toko Gas',
    'Pak Agus',
    6,
    21,
    0x287970,
    'Pengantar LPG · sigap',
    'Sudah cek persediaan gas hari ini?',
    ['lpg', 'water'],
  ),
}
export type Shop = keyof typeof district
export const shops = Object.keys(district) as Shop[]
export const isShop = (x?: string): x is Shop => shops.includes(x as Shop)
export const isOpen = (minutes: number, id: Shop) =>
  minutes >= district[id].opens * 60 && minutes < district[id].closes * 60
export const hours = (id: Shop) => district[id].opens + '.00–' + district[id].closes + '.00'
export function supplies() {
  return Object.fromEntries(
    shops.map((id) => [
      id,
      {
        visits: 0,
        stock: Object.fromEntries(
          district[id].goods.map((i) => [i, id === 'market' ? 14 : 20]),
        ) as Partial<Record<Item, number>>,
      },
    ]),
  ) as Record<Shop, { visits: number; stock: Partial<Record<Item, number>> }>
}
export const upgrades = {
  paint: ['Cat dinding', 55000],
  tiles: ['Ubin', 80000],
  chairs: ['Kursi', 48000],
  tables: ['Meja', 64000],
  cabinet: ['Etalase', 90000],
  lights: ['Lampu', 35000],
  decor: ['Hiasan', 24000],
  counter: ['Meja dapur', 80000],
  shelves: ['Rak stok +5 kg', 50000],
  sink: ['Bak cuci', 45000],
  sign: ['Papan nama', 60000],
  wok: ['Wajan · Nasi Goreng Eilla', 68000],
  fridge: ['Kulkas · +10 kg', 180000],
  freezer: ['Freezer · +15 kg', 220000],
  stove: ['Kompor profesional · +1 porsi', 210000],
  cooker: ['Penanak nasi · +1 porsi', 85000],
  oven: ['Oven + mangkuk & loyang · Cookies Annya', 145000],
  fryer: ['Penggoreng · +1 porsi', 120000],
} as const
export type Gear = keyof typeof upgrades
export const gear = Object.keys(upgrades) as Gear[]
export const equipment = gear.slice(gear.indexOf('wok'))
function plan(
  displayColumns: number,
  name: string,
  cost: number,
  rating: number,
  sales: number,
  bays: number,
  kit: Gear[],
) {
  return {
    name,
    cost,
    rating,
    sales,
    bays,
    displayColumns,
    storage: bays ? 5000 + (displayColumns - 2) * 4000 : 3000,
    left: bays ? -5 : -1,
    right: 5 + 3 * bays,
    capacity: 4 * (1 + bays),
    area: bays ? 80 + 24 * bays : 48,
    kit,
  }
}
export const plans = [
  plan(2, 'Warisan Kakek', 0, 0, 0, 0, []),
  plan(3, 'Warteg Sederhana', 450000, 45, 8, 1, ['paint', 'cabinet', 'shelves']),
  plan(4, 'Warteg Modern', 1400000, 55, 30, 3, ['tiles', 'lights']),
  plan(5, 'Rumah Makan Jae', 3800000, 65, 75, 6, ['counter', 'tables', 'sign']),
  plan(6, 'Jae Culinary Empire', 9000000, 75, 150, 8, ['chairs', 'sink', 'decor']),
]
export const bayTier = (bay: number) => plans.findIndex((p) => p.bays >= bay) + 1
export const requiredTier = (key: Gear) =>
  (
    ({
      wok: 2,
      cooker: 2,
      fridge: 3,
      freezer: 3,
      oven: 3,
      fryer: 3,
      stove: 4,
      cabinet: 2,
      shelves: 2,
      counter: 2,
      decor: 2,
    }) as Partial<Record<Gear, number>>
  )[key] ?? 1
export const branchCost = 350000
export function estate() {
  return {
    tier: 1,
    staff: 0,
    chapter: 1,
    branch: false,
    dispatchDay: 0,
    suppliers: supplies(),
    pin: '' as Shop | 'home' | '',
    limit: 0,
  }
}
export function validEstate(s: State) {
  const e = s.estate,
    g = s.kitchen?.gear
  const inRange = (v: number, max: number) => Number.isSafeInteger(v) && v >= 0 && v <= max
  return (
    e &&
    inRange(e.tier - 1, 4) &&
    inRange(e.chapter - 1, 4) &&
    inRange(e.staff, e.tier - 1) &&
    inRange(e.limit, s.slot === 'dev' ? plans[e.tier - 1].capacity : 0) &&
    (e.pin === '' || e.pin === 'home' || isShop(e.pin)) &&
    typeof e.branch === 'boolean' &&
    (!e.branch || (e.tier === 5 && e.staff === 4)) &&
    inRange(e.dispatchDay, e.branch ? s.day : 0) &&
    Array.isArray(g) &&
    new Set(g).size === g.length &&
    g.every((i) => gear.includes(i) && (s.slot === 'dev' || e.tier >= requiredTier(i))) &&
    plans.slice(0, e.tier).every((p) => p.kit.every((i) => g.includes(i))) &&
    shops.every((id) => {
      const a = e.suppliers?.[id]
      return (
        a &&
        inRange(a.visits, 1e9) &&
        a.stock &&
        Object.keys(a.stock).length === district[id].goods.length &&
        district[id].goods.every((i) => inRange(a.stock[i]!, 20))
      )
    })
  )
}
