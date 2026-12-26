import './trainer.css'
import { rp, type State } from '../core/game'
import { transact, pose, customer, rebuild, renovate } from '../core/business'
import { weights, profiles, types, meal, type Profile } from '../core/orders'
import { gear, plans, district, shops, supplies } from '../core/district'
import { neighbors, schedule } from '../core/neighbors'
import { solids, spawn } from '../world/layout'
import type { Dish } from '../core/kitchen'

const idle = (s: State) =>
  !s.business.carrying && !s.kitchen.batch && !portions(s.kitchen.plate) && !s.business.queue.length
function command(
  category: string,
  id: string,
  label: string,
  max: number,
  run: Command['run'],
  available: Command['available'] = () => true,
): Command {
  return { category, id, label, min: 1, start: 1, max, run, available }
}
const forced: Dish[][] = [
  ['teh'],
  ['nasi', 'ayam', 'telur', 'tempe', 'kangkung', 'sambal', 'teh'],
  ['nasi', 'ikan', 'ayam', 'tempe'],
  ['annya', 'jeruk'],
  ['eilla', 'teh'],
  ['ayam', 'ayam', 'nasi'],
]
function spawnOrder(s: State, profile: Profile, override?: Dish[]) {
  const b = s.business,
    k = s.kitchen,
    table = b.dirty.findIndex((v) => !v)
  if (table < 0 || !k.plates) return false
  if (!override) for (const i of dishes) k.trays[i] ??= { quality: 95, count: 3 }
  const order = override ?? meal(s, profile)
  if (!order.length) return false
  for (const d of order) {
    const f = (k.trays[d] ??= { quality: 98, count: 0 })
    f.count = Math.max(f.count, order.filter((v) => v === d).length)
  }
  b.queue.push({
    table,
    profile,
    order,
    id: b.next++,
    elapsed: 0,
    stage: 'waiting',
    rating: 0,
    total: order.reduce((a, i) => a + b.prices[i], 0),
  })
  return true
}
function inspector(s: State) {
  const profile = customer(s)?.profile ?? 'hemat',
    p = profiles[profile]
  const bounds = solids.filter((v) => v.tier <= s.estate.tier && (!v.only || v.only === s.estate.tier))
  const routes = s.business.dirty.map((_, table) => {
    const points = Array.from({ length: 36 }, (_, j) => {
      const a = pose({ table, stage: 'seating', elapsed: j / 9, id: 0, order: [], rating: 0, total: 0 })
      return a.x + ',' + a.z
    })
    return '<polyline points="' + points.join(' ') + '" fill="none" stroke="cyan" stroke-width=".055"/>'
  })
  return (
    '<details><summary>Bounds · navigation · 4 m cells · schedules</summary><svg viewBox="-19 -9 38 30"><defs><pattern width="4" height="4" patternUnits="userSpaceOnUse" id="grid"><path d="M0 4V0H4" stroke="#a892ff" stroke-width=".06" fill="none"/></pattern></defs><rect x="-19" y="-9" width="38" height="30" fill="url(#grid)"/>' +
    bounds
      .map(
        (v) =>
          `<rect x="${v.x - v.w / 2}" y="${v.z - v.d / 2}" width="${v.w}" height="${v.d}" fill="#bd664c"/>`,
      )
      .join('') +
    routes.join('') +
    `<circle r=".35" fill="yellow" cx="${s.player.x}" cy="${s.player.z}"/></svg>` +
    neighbors
      .map(
        (v, i) => v.name + ' ' + v.start + '–' + v.end + ' ' + (schedule(i, s.minutes) ? 'on' : 'off'),
      )
      .join('<br>') +
    '</details>' +
    '<details><summary>Supplier inventory · order weights</summary><p>' +
    shops
      .map(
        (id, i) =>
          i +
          1 +
          ' ' +
          district[id].title +
          ' ' +
          Object.entries(s.estate.suppliers[id].stock)
            .map((v) => v.join(' ×'))
            .join(', '),
      )
      .join('<br>') +
    '</p><p>' +
    profile +
    ' · ' +
    rp(p.budget) +
    ' · Hunger ' +
    p.hunger +
    '</p>' +
    weights(s, profile)
      .map((v) => v.id + ' ×' + v.amount + ' · ' + v.weight.toFixed(2))
      .join('<br>') +
    '</details>'
  )
}
import { current, ingredients, items, recipes, dishes, plate, portions } from '../core/kitchen'
import { guide, chapter } from '../core/guide'

type Command = {
  id: string
  category: string
  label: string
  min: number
  max: number
  start: number
  available: (s: State) => boolean
  run: (s: State, n: number) => boolean
}
export const trainerCommands: Command[] = [
  {
    id: 'meal',
    category: 'Visual',
    label: 'Plate rice + chicken (portions each)',
    min: 1,
    max: 4,
    start: 1,
    available: (s) =>
      !s.business.carrying && !s.kitchen.batch && s.kitchen.plates > 0 && !portions(s.kitchen.plate),
    run: (s, n) => {
      const k = structuredClone(s.kitchen)
      for (const dish of ['nasi', 'ayam'] as const) {
        k.trays[dish] ??= { count: n, quality: 98 }
        k.trays[dish]!.count = Math.max(n, k.trays[dish]!.count)
        for (let i = 0; i < n; i++) if (!plate(k, dish)) return false
      }
      s.kitchen = k
      return true
    },
  },
  {
    id: 'trays',
    category: 'Visual',
    label: 'Set all tray quantities',
    min: 0,
    max: 24,
    start: 5,
    available: (s) => !s.kitchen.batch && !portions(s.kitchen.plate) && !s.business.queue.length,
    run: (s, n) => {
      for (const id of dishes)
        if (n) s.kitchen.trays[id] = { count: n, quality: 97 }
        else delete s.kitchen.trays[id]
      return true
    },
  },
  {
    id: 'diner',
    category: 'Visual',
    label: 'Seat guest (1 chicken, 2 tea)',
    min: 1,
    max: 2,
    start: 1,
    available: (s) =>
      s.kitchen.plates > 0 &&
      s.business.dirty.some((v, i) => !v && !s.business.queue.some((c) => c.table === i)),
    run: (s, n) => {
      const b = s.business,
        table = b.dirty.findIndex((v, i) => !v && !b.queue.some((c) => c.table === i))
      const side = n === 1 ? 'ayam' : 'teh'
      s.kitchen.plates--
      b.queue.push({
        id: b.next++,
        table,
        stage: 'eating',
        profile: 'hemat',
        elapsed: 0,
        order: ['nasi', side],
        rating: 95,
        total: b.prices.nasi + b.prices[side],
      })
      return true
    },
  },
  {
    id: 'tutorial',
    category: 'Guide',
    label: 'Reset guide (1 on, 0 off)',
    min: 0,
    max: 1,
    start: 1,
    available: () => true,
    run: (s, n) => {
      s.guide = guide()
      s.guide.enabled = !!n
      return true
    },
  },
  {
    id: 'add',
    category: 'Economy',
    label: 'Add Rupiah',
    min: 1,
    max: 100000000,
    start: 1000000,
    available: () => true,
    run: (s, n) => transact(s, n, 'adjustment'),
  },
  {
    id: 'stock',
    category: 'Kitchen',
    label: 'Restock pantry (packs)',
    min: 1,
    max: 10,
    start: 2,
    available: () => true,
    run: (s, n) => {
      for (const i of ingredients)
        s.kitchen.stock[i] = Math.min(50000, s.kitchen.stock[i] + items[i].pack * n)
      return true
    },
  },
  {
    id: 'finish',
    category: 'Kitchen',
    label: 'Finish held batch (quality)',
    min: 12,
    max: 100,
    start: 100,
    available: (s) => !!s.kitchen.batch && !!current(s.kitchen.batch),
    run: (s, n) => {
      const b = s.kitchen.batch!
      b.index = recipes[b.dish].actions.length
      b.hits = 0
      b.score = n
      b.running = false
      return true
    },
  },
  {
    id: 'hour',
    category: 'Clock',
    label: 'Set hour',
    min: 0,
    max: 23,
    start: 18,
    available: () => true,
    run: (s, n) => {
      s.minutes = n * 60
      return true
    },
  },
]
export function execute(s: State, id: string, n: number) {
  const c = trainerCommands.find((c) => c.id === id)
  return (
    s.slot === 'dev' &&
    !!c &&
    c.available(s) &&
    Number.isSafeInteger(n) &&
    n >= c.min &&
    n <= c.max &&
    c.run(s, n)
  )
}
trainerCommands.push(
  command(
    'Renovation',
    'tier',
    'Set restaurant tier',
    5,
    (s, n) => {
      rebuild(s, n)
      Object.assign(s.player, spawn)
      return true
    },
    idle,
  ),
  command(
    'Renovation',
    'preview',
    'Preview tier from entrance',
    5,
    (s, n) => {
      rebuild(s, n)
      Object.assign(s.player, { x: 2.55, z: 8, yaw: 0, pitch: 0.06 })
      return true
    },
    idle,
  ),
  command(
    'Renovation',
    'unlock',
    'Unlock next renovation',
    1,
    (s) => {
      const p = plans[s.estate.tier]
      if (!p) return false
      s.business.open = false
      s.business.sales = Math.max(s.business.sales, p.sales)
      s.business.rating = Math.max(s.business.rating, p.rating)
      s.balance = Math.max(p.cost, s.balance)
      s.minutes = 540
      return true
    },
    idle,
  ),
  command(
    'Renovation',
    'complete',
    'Complete next renovation',
    1,
    (s) => renovate(s, s.estate.tier + 1),
    idle,
  ),
  command(
    'Renovation',
    'kit',
    'Unlock equipment & recipes',
    1,
    (s) => {
      s.kitchen.gear = [...gear]
      return true
    },
    idle,
  ),
  command('Renovation', 'rep', 'Add reputation', 100, (s, n) => {
    s.business.rating = Math.min(100, s.business.rating + n)
    return true
  }),
  command(
    'Renovation',
    'capacity',
    'Cap customers within tier',
    20,
    (s, n) => {
      if (n > s.business.dirty.length) return false
      s.estate.limit = n
      return true
    },
    idle,
  ),
  command(
    'Renovation',
    'reset',
    'Reset tier and equipment',
    1,
    (s) => {
      rebuild(s, 1)
      s.estate.chapter = 1
      s.kitchen.gear = []
      s.kitchen.trays = {}
      Object.assign(s.player, spawn)
      return true
    },
    idle,
  ),
  command(
    'Order',
    'profile',
    'Spawn profile · ' + types.join(', '),
    types.length,
    (s, n) => spawnOrder(s, types[n - 1]),
    idle,
  ),
  command(
    'Order',
    'force',
    'Force small, large, sides, dessert, signature or double',
    forced.length,
    (s, n) => spawnOrder(s, 'lapar', forced[n - 1]),
    idle,
  ),
  command('World', 'warp', 'Visit shop · ' + shops.join(', '), shops.length, (s, n) => {
    Object.assign(s.player, { x: district[shops[n - 1]].x, z: 16.97, yaw: Math.PI, pitch: -0.14 })
    return true
  }),
  command('World', 'refill', 'Refill all suppliers', 1, (s) => {
    const a = supplies()
    for (const id of shops) s.estate.suppliers[id].stock = a[id].stock
    return true
  }),
)
export function trainer() {
  function simulate(mode: string) {
    if (typeof document === 'undefined') return
    const data = document.body.dataset
    delete data.layout
    delete data.input
    if (mode === 'desktop' || mode === 'mobile') data.layout = mode
    if (mode !== 'auto') data.input = mode === 'desktop' ? 'keys' : 'touch'
    window.dispatchEvent(new Event('resize'))
  }
  let original: State | undefined
  const history: string[] = []
  return {
    enter(s: State) {
      if (s.slot === 'dev') return s
      original = s
      return { ...structuredClone(s), slot: 'dev' as const }
    },
    end() {
      simulate('auto')
      const s = original
      original = undefined
      return s
    },
    render(s: State, dialog: (a: string, b: string) => void) {
      dialog(
        'WARTEG DEV',
        '<div id="trainer"><p>Isolated session · ' +
          rp(s.balance) +
          ' · Guide ' +
          Math.min(10, chapter(s) + 1) +
          '/10</p><details><summary>Mobile and Performance</summary><div class="shortcuts">' +
          ['auto', 'desktop', 'mobile', 'touch']
            .map(
              (mode) =>
                '<button data-do="dev-layout-' +
                mode +
                '">' +
                (mode === 'touch' ? 'Simulate touch' : mode) +
                '</button>',
            )
            .join('') +
          '</div><pre id="metrics" style="font-size:12px;white-space:pre-wrap">Measuring…</pre></details><input type="search" id="find-command" placeholder="Filter commands" aria-label="Filter commands">' +
          inspector(s) +
          trainerCommands
            .map(
              (c) =>
                `<label>${c.category} · ${c.label}<input type="number" id="dev-${c.id}" value="${c.start}" min="${c.min}" max="${c.max}"><button data-do="dev-${c.id}" ${c.available(s) ? '' : 'disabled'}>Run</button></label>`,
            )
            .join('') +
          '<p>' +
          history.slice(-3).join(' · ') +
          '</p><button data-do="dev-exit">Return to original game</button></div>',
      )
      document.querySelector<HTMLElement>('#trainer')!.closest<HTMLElement>('.panel')!.style.cssText =
        'background:#201d32;color:#e0d5ff;border-color:#8d79c0;width:min(560px,94vw);resize:both'
      const search = document.getElementById('find-command') as HTMLInputElement
      search.oninput = () =>
        document
          .querySelectorAll<HTMLElement>('#trainer label')
          .forEach(
            (l) =>
              (l.style.display = l.textContent!.toLowerCase().includes(search.value.toLowerCase())
                ? 'flex'
                : 'none'),
          )
      search.style.cssText = 'color:#26203a;margin:12px 0'
      document.querySelectorAll<HTMLElement>('#trainer label').forEach((l) => {
        l.style.margin = '14px 0'
        l.querySelector('input')!.style.cssText = 'color:#26203a;max-width:32%;margin-left:auto'
      })
      document
        .querySelectorAll<HTMLElement>('#trainer button')
        .forEach((b) => (b.style.cssText = 'background:#ac92ee;color:#211c30;box-shadow:none'))
    },
    run(s: State, id: string) {
      if (id.startsWith('dev-layout-')) {
        simulate(id.slice(11))
        return
      }
      const n = Number((document.getElementById(id) as HTMLInputElement).value)
      const ok = execute(s, id.slice(4), n)
      history.push(ok ? id.slice(4) + ' ' + n : 'Rejected')
    },
  }
}
