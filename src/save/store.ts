import { initial, modes, type State } from '../core/game'
import { climate, forecast, validWeather } from '../core/weather'
import { plans, requiredTier } from '../core/district'
import { clear, spawn, stations } from '../world/layout'
import { kitchen, validKitchen } from '../core/kitchen'
import { business, validBusiness } from '../core/business'
import { guide, validGuide } from '../core/guide'
import { seats } from '../world/seats'
import { estate, validEstate } from '../core/district'
export function decode(data: unknown): State {
  if (!data || typeof data !== 'object') throw Error('save')
  const raw = data as State
  const v2 = raw.version === 1 ? { ...raw, version: 2, kitchen: kitchen() } : raw
  const v3 = v2.version === 2 ? { ...v2, version: 3, business: business() } : v2
  const v4 = v3.version === 3 ? { ...v3, version: 4, guide: guide() } : v3
  const s = v4.version <= 5 ? structuredClone(v4) : v4
  if (s.version === 4) {
    s.version = 5
    s.estate ??= estate()
    if (!v4.estate) s.estate.suppliers.market.visits = s.business.visits
    const k = kitchen()
    s.kitchen.stock = { ...k.stock, ...s.kitchen.stock }
    s.kitchen.gear ??= []
    s.business.prices = { ...business().prices, ...s.business.prices }
    if (s.business.dirty.length === 2) s.business.dirty.push(false, false)
    for (const c of s.business.queue) c.profile ??= 'hemat'
  }
  // Older footprints ended just short of the stool. Rescue a save at that edge in the adjacent aisle.
  if (
    v3.version <= 4 &&
    s.player &&
    Number.isFinite(s.player.x) &&
    Number.isFinite(s.player.z) &&
    !clear(s.player.x, s.player.z)
  ) {
    const seat = seats.find(
      (a) => Math.abs(s.player.x - a.x) < 0.59 && Math.abs(s.player.z - a.z) < 0.59,
    )
    if (seat) s.player = { ...s.player, x: seat.entry.x - 0.3, z: seat.entry.z }
    else if (Math.abs(s.player.x) <= 9.1 && s.player.z >= 0 && s.player.z <= 8.11) {
      // New utility poles and the flag can intersect an old sidewalk position.
      s.player = { ...s.player, z: 3.62 }
    }
  }
  if (s.version === 5) {
    const k = s.kitchen,
      b = s.business
    const before = s.estate.tier
    if (!plans[before - 1] || b.dirty.length !== 4 * before) throw Error('legacy layout')
    // Keep purchased equipment, old seat indices and every plate already in circulation.
    const tier = Math.max(before, k.tier === undefined ? 2 : 1, ...k.gear.map(requiredTier))
    const added = plans[tier - 1].capacity - b.dirty.length
    b.dirty.push(...Array<boolean>(added).fill(false))
    k.plates += added
    s.estate.tier = k.tier = tier
    for (const plan of plans.slice(0, tier))
      for (const key of plan.kit) if (!k.gear.includes(key)) k.gear.push(key)
    k.age = {}
    b.arrears = b.waste = 0
    b.openingRating = b.rating
    s.weather = climate(forecast(s.day))
    s.timeScale = 0.8
    s.version = 6
    if (
      s.player &&
      Math.abs(s.player.x) < 18.6 &&
      s.player.z >= -8 &&
      s.player.z <= 18.55 &&
      !clear(s.player.x, s.player.z, 0.29, 0, tier)
    )
      Object.assign(s.player, spawn)
  }
  const p = s.player
  if (
    s.version !== 6 ||
    !validWeather(s.weather, s.slot === 'dev') ||
    !(s.slot === 'dev'
      ? Number.isFinite(s.timeScale) && s.timeScale >= 0 && s.timeScale <= 80
      : s.timeScale === 0.8) ||
    s.kitchen?.tier !== s.estate?.tier ||
    !validEstate(s) ||
    !validGuide(s.guide) ||
    !validKitchen(s.kitchen) ||
    !validBusiness(s) ||
    !['career', 'sandbox', 'dev'].includes(s.slot) ||
    !modes.includes(s.camera) ||
    ![s.updated, s.balance, s.day, s.water].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    s.day < 1 ||
    !Number.isFinite(s.minutes) ||
    s.minutes < 0 ||
    s.minutes >= 1440 ||
    !p ||
    ![p.x, p.z, p.heading, p.yaw, p.pitch].every(Number.isFinite) ||
    !clear(p.x, p.z, 0.29, 0, s.estate.tier) ||
    !Array.isArray(s.visited) ||
    s.visited.some((k) => !(stations as string[]).includes(k)) ||
    typeof s.seat !== 'string'
  )
    throw Error('save')
  return { ...initial(), ...s }
}
let opened: Promise<IDBDatabase> | undefined
function db() {
  return (opened ??= new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open('warteg-tycoon', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('saves', { keyPath: 'slot' })
    req.onerror = () => fail(req.error)
    req.onsuccess = () => ok(req.result)
  }))
}
export function readSlots(raw: unknown[]) {
  const valid: State[] = [],
    damaged = new Set<State['slot']>()
  for (const record of raw) {
    try {
      valid.push(decode(record))
    } catch {
      if (record && typeof record === 'object' && 'slot' in record) {
        const key = record.slot
        if (key === 'career' || key === 'sandbox') damaged.add(key)
      }
    }
  }
  return { valid: valid.filter((s) => s.slot !== 'dev').sort((a, b) => b.updated - a.updated), damaged }
}
export function importSave(text: string) {
  const data = decode(JSON.parse(text))
  if (data.slot === 'dev') throw Error('slot')
  return data
}
export async function backups() {
  const storage = await db()
  return new Promise<State[]>((ok, fail) => {
    const req = storage.transaction('saves').objectStore('saves').getAll()
    req.onsuccess = () =>
      ok(
        readSlots(req.result.filter((r) => r?.slot === 'backup:' + r?.data?.slot).map((r) => r.data))
          .valid,
      )
    req.onerror = () => fail(req.error)
  })
}
export async function saves() {
  const storage = await db()
  return new Promise<ReturnType<typeof readSlots>>((ok, fail) => {
    const req = storage.transaction('saves').objectStore('saves').getAll()
    req.onsuccess = () => ok(readSlots(req.result))
    req.onerror = () => fail(req.error)
  })
}
export async function save(s: State) {
  const data = decode(structuredClone({ ...s, updated: Date.now() }))
  const storage = await db()
  return new Promise<State>((ok, fail) => {
    const tx = storage.transaction('saves', 'readwrite')
    tx.oncomplete = () => ok(data)
    tx.onabort = () => fail(tx.error)
    const store = tx.objectStore('saves')
    // Keep the previous valid snapshot in the same atomic transaction, even for imports.
    if (data.slot !== 'dev') {
      const prev = store.get(data.slot)
      prev.onsuccess = () => {
        const old = readSlots([prev.result]).valid[0]
        if (old) store.put({ slot: 'backup:' + data.slot, data: old })
      }
    }
    store.put(data)
  })
}
