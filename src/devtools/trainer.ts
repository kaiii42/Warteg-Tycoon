import { activities, households, routine } from '../core/residents'
import { intensity } from '../core/weather'
import { shelters } from '../engine/environment'
import { layouts, stations, stationTier, interaction } from '../world/layout'
import { foodErrors, dishLabel } from '../ui/food'
import { translationErrors } from '../ui/locale'
import { placementErrors } from './validate'
import { preferences } from '../core/game'
import { storyGoals } from '../core/guide'
import './trainer.css'
import type { View } from '../engine/view'
import { actor, type Actor, renderDistance } from '../engine/crowd'
import { animate } from '../world/rig'
import { appearance, jobs, guestLooks, type Look } from '../core/appearance'
import { simulationDistance } from '../core/neighbors'
import { skies, climate } from '../core/weather'
import { newDay } from '../core/day'
import { trayLimit } from '../core/kitchen'
import { blueprint } from '../ui/shop'
import { approachTime } from '../world/route'
import { seats } from '../world/seats'
import { initial, rp, type State } from '../core/game'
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
      const a = pose({
        table,
        stage: 'seating',
        elapsed: (j * approachTime(table)) / 35,
        id: 0,
        order: [],
        rating: 0,
        total: 0,
      })
      return a.x + ',' + a.z
    })
    return '<polyline points="' + points.join(' ') + '" fill="none" stroke="cyan" stroke-width=".055"/>'
  })
  return (
    '<details><summary>Time · weather · site · NPCs</summary>' +
    '<p>Day ' +
    s.day +
    ' / ' +
    Math.floor(s.minutes / 60) +
    '.' +
    String(Math.floor(s.minutes % 60)).padStart(2, '0') +
    ' · ' +
    s.weather.kind +
    ' · ' +
    Math.round(s.weather.progress * 100) +
    '%</p>' +
    plans[s.estate.tier - 1].area +
    ' m² · ' +
    s.business.dirty.length +
    ' seats · ' +
    (272 - plans[s.estate.tier - 1].area) +
    ' m² reserved' +
    blueprint(s.estate.tier) +
    '<p>Render ' +
    renderDistance +
    ' m · schedule detail ' +
    simulationDistance +
    ' m · deterministic seeds</p>' +
    [...neighbors.map((n) => n.look), ...guestLooks, ...cast]
      .map((v) => v.id + ' · ' + v.job + ' · ' + v.seed)
      .join('<br>') +
    '<p>' +
    s.business.queue
      .map(
        (c) => '#' + c.id + ' · ' + c.stage + ' · seat ' + (c.table + 1) + ' · ' + c.order.join(' + '),
      )
      .join('<br>') +
    '</p></details>' +
    '<details><summary>Bounds · navigation · 4 m cells · schedules</summary><svg viewBox="-25 -27 60 50"><defs><pattern width="4" height="4" patternUnits="userSpaceOnUse" id="grid"><path d="M0 4V0H4" stroke="#a892ff" stroke-width=".06" fill="none"/></pattern></defs><rect x="-19" y="-9" width="38" height="30" fill="url(#grid)"/>' +
    bounds
      .map(
        (v) =>
          `<rect x="${v.x - v.w / 2}" y="${v.z - v.d / 2}" width="${v.w}" height="${v.d}" fill="#bd664c"/>`,
      )
      .join('') +
    shelters[s.estate.tier - 1]
      .map(
        (r) =>
          `<rect fill="#44bbee44" stroke="#55ccff" stroke-width=".09" x="${r.x - r.w / 2}" y="${r.z - r.d / 2}" width="${r.w}" height="${r.d}"/>`,
      )
      .join('') +
    stations
      .filter((k) => stationTier(k) <= s.estate.tier)
      .map((k) => {
        const [x, z] = layouts[s.estate.tier - 1].stations[k]
        return `<circle cx="${x}" cy="${z}" r="${interaction.reach}" fill="none" stroke="#22dd97" stroke-width=".05"/>`
      })
      .join('') +
    households
      .flatMap((h) => h.anchors.map((a) => `<circle cx="${a.x}" cy="${a.z}" r=".14" fill="pink"/>`))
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
      .map((v) => dishLabel(v.id) + ' ×' + v.amount + ' · ' + v.weight.toFixed(2))
      .join('<br>') +
    '</details>'
  )
}
import { workspace } from '../world/workspace'
import { current, steps, ingredients, items, recipes, dishes, plate, portions } from '../core/kitchen'
import { guide, chapter } from '../core/guide'
const previews = dishes.flatMap((dish) =>
  recipes[dish].actions.map((op, index) => ({ dish, op, index })),
)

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
      if (n > trayLimit(s.kitchen)) return false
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
      s.minutes = n * 60 + (s.minutes % 60)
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
      if (s.estate.tier < 4) rebuild(s, 4)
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
    36,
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
  command(
    'World',
    'cookstage',
    'Cooking stage (press E) ' +
      previews.map(({ dish, op }, i) => i + 1 + ' ' + dish + '/' + op).join(', '),
    previews.length,
    (s, n) => {
      const { dish, index, op } = previews[n - 1]
      const { x, z } = workspace(s.estate.tier, steps[op].at)
      Object.assign(s.player, { x, z: z + 1.12, yaw: 0, pitch: -0.38 })
      s.kitchen.batch = {
        dish,
        index,
        score: 100,
        hits: 0,
        elapsed: 0,
        heat: 0,
        temp: 25,
        penalty: 0,
        running: false,
      }
      return true
    },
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
let cast: Look[] = [],
  motion = 'walk',
  speed = 1,
  revision = 0
const mutator = (
  category: string,
  id: string,
  label: string,
  max: number,
  set: (s: State, n: number) => void,
  min = 1,
) => {
  trainerCommands.push({
    ...command(category, id, label, max, (s, n) => {
      set(s, n)
      return true
    }),
    min,
  })
}
mutator(
  'Clock',
  'minute',
  'Set minute',
  59,
  (s, n) => (s.minutes = Math.floor(s.minutes / 60) * 60 + n),
  0,
)
trainerCommands.push(
  command('Clock', 'day', 'Set day (after recorded transactions)', 99999, (s, n) => {
    if (n < s.estate.dispatchDay || s.business.ledger.some((row) => row.day > n)) return false
    s.day = n
    return true
  }),
)
for (const [i, label] of [
  'Sunrise',
  'Midday',
  'Sunset',
  'Night',
  'Last order',
  'Force opening',
  'Force closing',
].entries()) {
  mutator('Clock', 'time' + i, label, 1, (s) => {
    s.minutes = [360, 720, 1080, 1350, 1200, 480, 1320][i]
    if (i >= 4) s.business.open = i !== 6
  })
}
mutator('Clock', 'freeze', 'Freeze time', 1, (s) => (s.timeScale = 0))
mutator('Clock', 'resume', 'Resume time', 1, (s) => (s.timeScale = 0.8))
mutator('Clock', 'speed', 'Time multiplier', 100, (s, n) => (s.timeScale = 0.8 * n))
trainerCommands.push(command('Clock', 'tomorrow', 'Next morning after service', 1, (s) => newDay(s)))
for (const [i, sky] of skies.entries())
  mutator(
    'Weather',
    'sky-' + sky,
    'Force ' + ['sunny', 'cloudy', 'overcast', 'light rain', 'heavy rain', 'thunderstorm', 'fog'][i],
    1,
    (s) => (s.weather = climate(sky)),
  )
mutator('Weather', 'hold', 'Freeze weather', 1, (s) => (s.weather.rate = 0))
mutator('Weather', 'dynamic', 'Resume dynamic weather', 1, (s) => {
  s.weather.rate = 1
  s.weather.rain = s.weather.wind = -1
})
for (const key of ['rain', 'wind'] as const)
  mutator('Weather', key, 'Set ' + key + ' %', 100, (s, n) => (s.weather[key] = n / 100), 0)
mutator('Weather', 'rate', 'Transition speed ×', 10, (s, n) => (s.weather.rate = n))
const named = [
  ...neighbors.map((n) => n.look),
  ...guestLooks,
  ...shops.map((id) =>
    appearance(
      district[id].merchant,
      id === 'fish'
        ? 'fisher'
        : id === 'builder'
          ? 'builder'
          : id === 'tools'
            ? 'mechanic'
            : id === 'gas'
              ? 'delivery'
              : 'vendor',
    ),
  ),
]
const ambient = (n: number, i: number) =>
  appearance('Extra ' + revision + '-' + i, jobs[n % jobs.length])
mutator(
  'NPC',
  'named',
  'Spawn by number · ' + named.map((a) => a.id).join(', '),
  named.length,
  (_, n) => (cast = [named[n - 1]]),
)
mutator(
  'NPC',
  'job',
  'Spawn occupation · ' + jobs.join(', '),
  jobs.length,
  (_, n) => (cast = [ambient(n - 1, 0)]),
)
mutator(
  'NPC',
  'crowd',
  'Spawn unique pedestrians',
  24,
  (_, n) => (cast = Array.from({ length: n }, (_, i) => ambient(i, i))),
)
mutator('NPC', 'seed', 'Regenerate ambient appearances', 1, () => {
  revision++
  cast = cast.map((a, i) => (a.id.startsWith('Extra') ? ambient(jobs.indexOf(a.job), i) : a))
})
for (const name of [
  'walk',
  'run',
  'seated',
  'eat',
  'drink',
  'talk',
  'carry',
  'cook',
  'serve',
  'clean',
]) {
  mutator('NPC', name, 'Force ' + name + ' pose', 1, () => {
    motion = name
    if (!cast.length) cast = [named[0]]
  })
}
mutator('NPC', 'tempo', 'Animation speed %', 300, (_, n) => (speed = n / 100), 0)
mutator('NPC', 'dismiss', 'Clear test actors', 1, () => (cast = []))
trainerCommands.push(
  command(
    'Renovation',
    'install',
    'Install by number · ' + gear.join(', '),
    gear.length,
    (s, n) => {
      const key = gear[n - 1]
      if (s.kitchen.gear.includes(key)) return false
      s.kitchen.gear.push(key)
      return true
    },
    idle,
  ),
)
let density = 0,
  activity = 0
trainerCommands.push(
  {
    ...command('QA', 'density', 'Spawn residents (0 auto)', 20, (_, n) => {
      density = n
      return true
    }),
    min: 0,
  },
  {
    ...command(
      'QA',
      'activity',
      'Force household activity (0 auto) · ' + activities.join(', '),
      activities.length,
      (_, n) => {
        activity = n
        return true
      },
    ),
    min: 0,
  },
  command('QA', 'locale', 'Switch language 1 English, 2 Indonesian', 2, (_, n) => {
    preferences.lang = n === 1 ? 'en' : 'id'
    return true
  }),
  command('QA', 'journey', 'Reset Business Journey in test save', 1, (s) => {
    const fresh = initial('dev')
    Object.assign(s, fresh)
    return true
  }),
)
function audit(s: State, v?: View) {
  const l = layouts[s.estate.tier - 1]
  const c = v?.camera.position
  const b = s.kitchen.batch
  const anchors = (['sink', 'prep', 'rice', 'stove', 'mortar'] as const)
    .map((k) => {
      const { x, base, z } = workspace(s.estate.tier, k)
      return k + ' ' + [x, base, z].map((n) => n.toFixed(2)).join(' ')
    })
    .join('<br>')
  let temporary = 0
  const materials = new Set()
  v?.scene.traverseVisible((o) => {
    if ('material' in o) materials.add(o.material)
  })
  v?.cooking.root.traverseVisible((o) => {
    if ('isMesh' in o) temporary++
  })
  const errors = [...placementErrors(), ...foodErrors(), ...translationErrors()]
  return (
    '<details><summary>QA · icons, language, placement · ' +
    (errors.join(', ') || 'OK') +
    '</summary>' +
    '<p>Station XYZ<br>' +
    anchors +
    '<br>Camera ' +
    c
      ?.toArray()
      .map((n) => n.toFixed(2))
      .join(' ') +
    ' blocked ' +
    v?.cameraBlocked +
    '<br>Interior ' +
    (v?.commerce.active.join(', ') || 'outdoors') +
    ' / visible shops ' +
    v?.commerce.visible +
    '<br>Active materials ' +
    materials.size +
    ' / geometries ' +
    v?.renderer.info.memory.geometries +
    '<br>Cooking ' +
    (b ? b.dish + ' ' + current(b) : 'idle') +
    ' / temporary meshes ' +
    temporary +
    ' / ingredient origin ' +
    (temporary
      ? v?.cooking.root.position
          .toArray()
          .map((n) => n.toFixed(2))
          .join(' ')
      : '-') +
    '</p>' +
    '<p>Red collision bounds · green interaction radius · blue roof & shelter · pink anchors</p>' +
    '<p>Camera sweep radius 0.19 m · LOD ' +
    v?.crowd.counts.join('/') +
    ' · Trays ' +
    l.slots.length +
    ' × ' +
    trayLimit(s.kitchen) +
    '</p>' +
    (c
      ? `<svg viewBox="-25 -27 60 50">${solids
          .filter((b) => b.tier <= s.estate.tier && (!b.only || b.only === s.estate.tier))
          .map(
            (b) =>
              `<rect x="${b.x - b.w / 2}" y="${b.z - b.d / 2}" width="${b.w}" height="${b.d}" fill="#b85d4e"/>`,
          )
          .join(
            '',
          )}<line stroke="orange" stroke-width=".38" x1="${s.player.x}" y1="${s.player.z}" x2="${c.x}" y2="${c.z}"/><circle cx="${c.x}" cy="${c.z}" r=".2" fill="yellow"/></svg>`
      : '') +
    storyGoals(s)
      .map((g) => g.key + ' ' + g.value + '/' + g.target)
      .join(' · ') +
    '<p>' +
    households
      .map(
        (n, i) =>
          n.name +
          ' · ' +
          (routine(i, s.day, s.minutes, intensity(s.weather, 1), activities[activity - 1])?.activity ??
            'indoors'),
      )
      .join('<br>') +
    '</p>' +
    dishes.map(dishLabel).join(' ') +
    '</details>'
  )
}
export function trainer(view?: View) {
  let originalLanguage = preferences.lang
  let actors: Actor[] = [],
    stamp: Look[] | undefined,
    clock = 0
  const clear = () => {
    for (const a of actors) a.rig.body.removeFromParent()
    actors = []
  }
  const draw = (v: View, dt: number) => {
    if (stamp !== cast) {
      clear()
      actors = cast.map((a) => actor(v.scene, a))
      stamp = cast
    }
    clock += dt * speed
    actors.forEach((a, i) => {
      const rig = a.rig,
        t = clock + i * 0.21,
        seat = seats[i]
      const seated = ['seated', 'eat', 'drink'].includes(motion) && i < plans[v.currentTier - 1].capacity
      const walk = motion === 'walk' || motion === 'run'
      const dist = clock * (motion === 'run' ? 3.4 : 1.45)
      if (seated) {
        rig.body.position.set(seat.x, 0, seat.z)
        rig.body.rotation.y = seat.yaw
      } else {
        rig.body.position.set(
          2.5 + (i % 6) * 1.1 + (walk ? Math.sin(dist * 0.36) * 2.77 : 0),
          0,
          2.99 + Math.floor(i / 6) * 1.32,
        )
        rig.body.rotation.y = walk ? (Math.sign(Math.cos(dist * 0.36)) * Math.PI) / 2 : 0
      }
      animate(rig, t, {
        sit: +seated,
        dine: motion === 'eat' || motion === 'drink',
        drink: motion === 'drink',
        carry: motion === 'carry' || motion === 'serve',
        waiting: motion === 'talk',
        stride: walk ? (motion === 'run' ? 1.25 : 0.85) : 0,
        travel: dist,
      })
      if (motion === 'cook' || motion === 'clean')
        rig.limbs[0].upper.rotation.x = -0.8 + 0.31 * Math.sin(6 * t)
      if (v.crowd.visible(a, v.camera.position, v.bounds, v.config.distance)) v.crowd.submit(a)
    })
  }
  let original: State | undefined
  const history: string[] = []
  return {
    enter(s?: State) {
      if (s?.slot === 'dev') return s
      if (view) view.extras = draw
      originalLanguage = preferences.lang
      original = s
      history.length = 0
      return s ? { ...structuredClone(s), slot: 'dev' as const } : initial('dev')
    },
    end() {
      clear()
      cast = []
      speed = 1
      motion = 'walk'
      revision = 0
      preferences.lang = originalLanguage
      if (typeof document !== 'undefined') document.documentElement.lang = preferences.lang
      density = activity = 0
      if (view) {
        view.residents.density = 0
        view.residents.force = undefined
        view.extras = undefined
      }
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
          '/10</p><div class="shortcuts"><button data-do="back">Play test</button><button data-do="dev-exit">' +
          (original ? 'Return to original game' : 'Return to main menu') +
          '</button></div><details><summary>Performance</summary><pre id="metrics" style="font-size:12px;white-space:pre-wrap">Measuring…</pre></details><input type="search" id="find-command" placeholder="Filter commands" aria-label="Filter commands">' +
          audit(s, view) +
          inspector(s) +
          trainerCommands
            .map(
              (c) =>
                `<label>${c.category} · ${c.label}<input type="number" id="dev-${c.id}" value="${c.start}" min="${c.min}" max="${c.max}"><button data-do="dev-${c.id}" ${c.available(s) ? '' : 'disabled'}>Run</button></label>`,
            )
            .join('') +
          '<p>' +
          history.slice(-3).join(' · ') +
          '</p></div>',
      )
      const search = document.getElementById('find-command') as HTMLInputElement
      search.oninput = () =>
        document.querySelectorAll<HTMLElement>('#trainer label').forEach((label) => {
          label.hidden = !label.textContent!.toLowerCase().includes(search.value.toLowerCase())
        })
    },
    run(s: State, id: string) {
      const n = Number((document.getElementById(id) as HTMLInputElement).value)
      const ok = execute(s, id.slice(4), n)
      if (ok && view) {
        view.residents.density = density
        view.residents.force = activities[activity - 1]
        document.documentElement.lang = preferences.lang
      }
      history.push(ok ? id.slice(4) + ' ' + n : 'Rejected')
    },
  }
}
