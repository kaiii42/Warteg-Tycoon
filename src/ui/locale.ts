import { t, preferences } from '../core/game'
import { plans, upgrades, district, type Gear, type Shop } from '../core/district'
const messages = {
  journey: ['Perjalanan Usaha', 'Business Journey'],
  chapter: ['Bab {n}', 'Chapter {n}'],
  next: ['Langkah berikutnya', 'Next step'],
  seats: ['{n} kursi', '{n} seats', '{n} seat'],
  days: ['{n} hari', '{n} days', '{n} day'],
  display: ['{n} baki', '{n} trays', '{n} tray'],
  rate: ['Beri nilai', 'Rate game'],
  later: ['Nanti saja', 'Maybe later'],
  feedback: ['Masukan pemain', 'Player feedback'],
  export: ['Unduh masukan', 'Download feedback'],
}
export const translationErrors = () =>
  Object.entries(messages)
    .filter(([, v]) => v.some((s) => !s) || v.some((s) => s.includes('{n}') !== v[0].includes('{n}')))
    .map(([k]) => k)
export function msg(key: keyof typeof messages, n = 0) {
  const [id, en, one] = messages[key]
  return t(id, one && n === 1 ? one : en).replaceAll('{n}', String(n))
}
export const timeText = (minutes: number) =>
  [Math.floor(minutes / 60), Math.floor(minutes % 60)]
    .map((n) => String(n).padStart(2, '0'))
    .join(preferences.lang === 'id' ? '.' : ':')
const gearEN: Record<Gear, string> = {
  paint: 'Wall paint',
  tiles: 'Floor tiles',
  chairs: 'Chairs',
  tables: 'Tables',
  cabinet: 'Display case',
  lights: 'Lights',
  decor: 'Decor',
  counter: 'Kitchen counter',
  shelves: 'Storage shelves +5 kg',
  sink: 'Sink',
  sign: 'Signboard',
  wok: 'Wok · Nasi Goreng Eilla',
  fridge: 'Fridge +10 kg',
  freezer: 'Freezer +15 kg',
  stove: 'Professional stove · +1 serving',
  cooker: 'Rice cooker · +1 serving',
  oven: 'Oven, bowl & tray · Cookies Annya',
  fryer: 'Fryer · +1 serving',
}
export const gearName = (k: Gear) => t(upgrades[k][0], gearEN[k])
const dialogue: Record<Shop, [string, string]> = {
  meat: ['Meticulous market butcher', 'Thigh or breast? I can cut it up for you.'],
  fish: ['Cheerful coastal fisher', 'Fresh off the boat! Which fish would you like?'],
  grocer: ['Thrifty family grocer', 'If you bake often, buy enough for the week.'],
  market: ['Friendly vegetable grower', 'Grandpa always chose his own chilies. Look at these red ones!'],
  tools: ['Dedicated kitchen technician', 'Installation included. Want to try a bigger wok?'],
  builder: [
    'Grandpa’s longtime builder',
    'The old benches are sturdy. Close the restaurant before we expand.',
  ],
  gas: ['Quick LPG delivery', 'Have you checked your gas supply today?'],
}
export const merchantLines = (id: Shop) => [
  t(district[id].bio, dialogue[id][0]),
  t(district[id].hello, dialogue[id][1]),
]
export const planName = (n: number) =>
  t(
    plans[n - 1].name,
    ['Grandpa’s legacy', 'Simple warteg', 'Modern warteg', 'Jae Restaurant', 'Jae Culinary Empire'][
      n - 1
    ],
  )
