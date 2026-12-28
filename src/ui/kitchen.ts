import { msg, gearName } from './locale'
import { dishLabel } from './food'
import {
  available,
  yieldSize,
  trayLimit,
  requirement,
  current,
  deposit,
  dishes,
  dishName,
  onDisplay,
  displaySlots,
  ingredients,
  itemName,
  items,
  perform,
  plate,
  portions,
  putBack,
  quality,
  recipes,
  startBatch,
  steps,
  type Dish,
  type Kitchen,
  advanceHeat,
} from '../core/kitchen'
import { t, rp } from '../core/game'
import type { Station } from '../world/layout'
import { name } from './text'
import { district, shops, requiredTier } from '../core/district'

export const act = (id: string, text: string, primary = false, disabled = false) =>
  `<button data-do="${id}" ${disabled ? 'disabled' : ''} class="${primary ? 'primary' : ''}">${text}</button>`
export const line = (a: string, b: string) =>
  `<div class="line"><span>${a}</span><strong>${b}</strong></div>`
export function held(k: Kitchen, label = dishName) {
  const b = k.batch
  if (b) return label(b.dish) + '  →  ' + name(steps[current(b)]?.at ?? 'display')
  if (portions(k.plate))
    return dishes
      .filter((i) => k.plate[i])
      .map((i) => label(i) + ' ×' + k.plate[i]!.count)
      .join(' + ')
  return ''
}
export function inventory(k: Kitchen, balance: number) {
  return (
    line(t('Dana tersedia', 'Cash on hand'), rp(balance)) +
    dishes
      .filter((i) => k.trays[i])
      .map((i) => line(dishLabel(i), '×' + k.trays[i]!.count))
      .join('') +
    act('book', t('Buku resep', 'Recipe book'), true) +
    ingredients
      .map((i) =>
        line(
          itemName(i),
          k.stock[i] + ' ' + items[i].unit + (k.age[i] ? ' · ' + msg('days', k.age[i]) : ''),
        ),
      )
      .join('')
  )
}
export function book(k: Kitchen, choose = false) {
  return dishes
    .map((i) => {
      const r = recipes[i],
        ok = available(k, i),
        full = (k.trays[i]?.count ?? 0) + yieldSize(k, i) > trayLimit(k),
        need = requirement[i]
      const needs = ingredients
        .filter((j) => r.needs[j])
        .map(
          (j) =>
            `<span class="${k.stock[j] < (r.needs[j] ?? 0) ? 'missing' : ''}">${itemName(j)} ${r.needs[j]}${items[j].unit}${k.stock[j] < (r.needs[j] ?? 0) ? ' · ' + district[shops.find((id) => district[id].goods.includes(j))!].title : ''}</span>`,
        )
        .join(' · ')
      return `<div class="entry"><h3>${dishLabel(i)} ×${yieldSize(k, i)}</h3><p>${need && !k.gear.includes(need) ? '<b class="missing">Tier ' + requiredTier(need) + ' · Toko Peralatan · ' + gearName(need) + '</b><br>' : ''}${needs}${full ? t('<br>Jual sebagian sebelum memasak lagi. Etalase baru menambah kapasitas.', '<br>Sell some portions before cooking more. Upgrade the display for more space.') : ''}</p><small>${r.actions.map((a) => t(steps[a].id, steps[a].en) + ' (' + name(steps[a].at) + ')').join(' → ')}</small>
   ${choose ? act('take-' + i, need && !k.gear.includes(need) ? t('Perlu alat', 'Equipment required') : full ? t('Baki penuh', 'Tray full') : ok ? t('Ambil bahan', 'Take ingredients') : t('Stok kurang', 'Low stock'), false, full || !ok || !!k.batch || !!portions(k.plate)) : ''}</div>`
    })
    .join('')
}
function assembly(k: Kitchen) {
  const shown = onDisplay(k)
  const list = dishes.filter((i) => k.trays[i] || k.plate[i])
  if (!list.length)
    return (
      '<p>' +
      t('Bawa masakan ke sini untuk mengisi baki.', 'Bring a cooked batch here to fill a tray.') +
      '</p>'
    )
  return (
    '<p>' +
    t('Etalase', 'Display') +
    ' ' +
    shown.length +
    '/' +
    displaySlots(k.tier) +
    ' · ' +
    t(
      'Cadangan otomatis mengisi baki kosong. Semua masakan bisa disajikan.',
      'Reserve stock refills empty slots. All dishes can be served.',
    ) +
    '</p><p>' +
    t('Piring bersih', 'Clean plates') +
    ' · ' +
    k.plates +
    '</p>' +
    list
      .map((i) => {
        const f = k.trays[i],
          p = k.plate[i]
        return line(
          dishLabel(i) +
            (f && !shown.includes(i) ? t(' · Cadangan', ' · Reserve') : '') +
            '<br><small>' +
            (f?.count ?? 0) +
            ' · ' +
            quality((f ?? p)!.quality) +
            '</small>',
          act('undo-' + i, '−', false, !p) +
            ' ' +
            (p?.count ?? 0) +
            ' ' +
            act(
              'plate-' + i,
              '+',
              false,
              !f || portions(k.plate) >= 8 || (!k.plates && !portions(k.plate)),
            ),
        )
      })
      .join('') +
    (portions(k.plate) ? act('back', t('Bawa piring', 'Carry plate'), true) : '')
  )
}
export function kitchenPanel(k: Kitchen, at: Station) {
  const b = k.batch
  if (!b) {
    if (at === 'display') return assembly(k)
    if (at === 'pantry') return act('inventory', t('Lihat stok', 'Inspect stock')) + book(k, true)
    if (portions(k.plate)) return '<p>' + held(k) + '</p>'
    return (
      '<p>' +
      t(
        'Ambil bahan di lemari stok, di ujung kanan dapur.',
        'Take ingredients from storage at the right end of the kitchen.',
      ) +
      '</p>' +
      act('book', t('Buku resep', 'Recipe book'))
    )
  }
  const op = steps[current(b)]
  const info = '<h3>' + dishLabel(b.dish) + ' · ' + quality(b.score) + '</h3>'
  if (!op && at === 'display')
    return info + act('deposit', t('Isi baki', 'Fill tray') + ' ×' + yieldSize(k, b.dish), true)
  if (!op || at !== op.at)
    return (
      info +
      '<p>→ ' +
      name(op?.at ?? 'display') +
      '</p>' +
      (!b.index && !b.hits && !b.running
        ? act('return', t('Kembalikan bahan', 'Return ingredients'))
        : '')
    )
  const stage = t(op.id, op.en)
  const meter = '<div class="meter"><i id="meter"></i></div><p id="progress"></p>'
  if (op.seconds)
    return (
      info +
      '<p>' +
      stage +
      ' · ' +
      op.temp +
      ' °C</p>' +
      meter +
      (op.at === 'stove'
        ? '<label>' +
          t('Api', 'Heat') +
          `<input type="range" min="1" max="3" value="${b.heat}" id="heat"></label>`
        : '') +
      act(
        'perform',
        b.running
          ? op.hits > b.hits + 1
            ? t('Balik', 'Turn over')
            : t('Angkat', 'Finish')
          : t('Nyalakan', 'Start'),
        true,
      )
    )
  return (
    info +
    '<p>' +
    t('Tekan saat garis melewati warna hijau.', 'Press when the line crosses green.') +
    '</p>' +
    meter +
    act('perform', stage + ' · ' + b.hits + '/' + op.hits, true)
  )
}
let rhythm = 0
export function animateCooking(k: Kitchen, dt: number) {
  const b = k.batch,
    marker = document.getElementById('meter')
  if (!marker || !b) return
  const op = steps[current(b)]
  if (!op) return
  const heat = document.getElementById('heat') as HTMLInputElement | null
  if (heat) b.heat = Number(heat.value)
  if (op.seconds) advanceHeat(b, dt)
  else rhythm = (rhythm + dt * 0.915) % 2
  const ratio = op.seconds
    ? b.elapsed / ((op.seconds * (b.hits + 1)) / op.hits)
    : 1 - Math.abs(rhythm - 1)
  const pos = op.seconds ? Math.min(1, ratio * 0.5) : ratio
  marker.style.left = pos * 100 + '%'
  const status = document.getElementById('progress')!
  status.textContent = op.seconds
    ? Math.round(b.temp) +
      ' °C · ' +
      Math.floor(ratio * 100) +
      '% ' +
      (ratio > 1.2 ? t('Terlalu lama!', 'Overcooking!') : t('Target 100%', 'Aim for 100%'))
    : ''
  const btn = document.querySelector<HTMLButtonElement>('[data-do="perform"]')!
  btn.disabled = !!(op.seconds && b.running && ratio < 0.7)
}
export function kitchenAction(k: Kitchen, id: string, at: Station) {
  const [command, value] = id.split('-'),
    dish = value as Dish
  switch (command) {
    case 'take':
      return startBatch(k, dish)
    case 'return':
      return putBack(k)
    case 'deposit':
      return deposit(k)
    case 'undo':
    case 'plate':
      return plate(k, dish, command === 'undo')
    case 'perform':
      return perform(k, at, Math.min(1, 1.36 - 2.6 * Math.abs(Math.abs(rhythm - 1) - 0.5)))
  }
}
