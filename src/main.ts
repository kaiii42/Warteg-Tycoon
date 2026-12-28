import { feedback, stars, exportNotes, listing } from './ui/feedback'
import { msg, timeText } from './ui/locale'
import { dishLabel } from './ui/food'
import './ui/style.css'
import './ui/kitchen.css'
import './ui/guide.css'
import './ui/mobile.css'
import './ui/identity.css'
import { brand } from './brand'
import { credits } from './ui/credits'
import { activate, installGame, registerApp, renderAppStatus } from './pwa'
import { transfers } from './ui/transfers'
import {
  touch,
  detect,
  desktopMode,
  applyLayout,
  padAxis,
  mobileButtons,
  quickAction,
  preferLandscape,
} from './ui/mobile'
import { cookingGestures, gesture } from './ui/gestures'
import { advanced, options, presets } from './engine/quality'
import { advanceStory, chapter, mark, inspect, observe, finishDay } from './core/guide'
import { key, bindings, actions, defaults, bind, lookup, loadKeys, type Action } from './core/bindings'
import { intro, help, journal, controls, hint, title, waypoint, promptText } from './ui/guide'
import { book, held, inventory, kitchenPanel, kitchenAction, animateCooking } from './ui/kitchen'
import { current, steps } from './core/kitchen'
import { businessAction, dashboard, order, prices, servicePanel, shop } from './ui/shop'
import { tickBusiness, customer, guests, matches } from './core/business'
import { advanceTime, canSleep, newDay } from './core/day'
import { crossDoor, doorOf, threshold, worktop, interaction } from './world/layout'
import { isShop, hours, isOpen } from './core/district'
import { intensity } from './core/weather'
import { neighbors, schedule, interactionDistance } from './core/neighbors'
import { deed } from './ui/guide'
import { status, reportPanel, ticketDetails } from './ui/shop'
import { mapPanel } from './ui/map'
import { View } from './engine/view'
import { tone, kitchenSound, suspendAudio } from './engine/sound'
import {
  initial,
  Movement,
  modes,
  preferences as prefs,
  readPreferences,
  rp,
  t,
  type Mode,
  type State,
} from './core/game'
import { nearest, type Station } from './world/layout'
import { save, saves } from './save/store'
import { icon, logo, type Icon } from './ui/art'
import { name } from './ui/text'
const el = (id: string) => document.getElementById(id)!
const ui = el('ui'),
  layer = el('layer')
const movement = new Movement(),
  keys = new Set<string>()
let view: View,
  state: State | undefined,
  slots: State[] = [],
  station: Station | undefined
let diagnostic: ReturnType<typeof import('./devtools/diagnostics').diagnostics> | undefined
let toastTimer = 0,
  autosave = 0,
  interrupted = false
let damaged = new Set<State['slot']>()
let trainer: ReturnType<typeof import('./devtools/trainer').trainer> | undefined
let returnToIntro = false
let rebind: Action | undefined
const pad = { x: 0, z: 0, id: -1 }
let sprint = false,
  pointer = -1,
  background = false,
  collapsed = false,
  rotateDismissed = false
const resetGesture = cookingGestures(layer)
const transfer = transfers(dialog, notify, async () => {
  const result = await saves()
  slots = result.valid
  damaged = result.damaged
  close()
  menu()
})
const appButtons = '<div data-app></div>'
const button = (id: string, label: string, ico?: Icon, style = '') =>
  `<button data-do="${id}" class="${style}" aria-label="${label}" title="${label}">${ico ? icon(ico) : ''}${style === 'round' ? '' : label}</button>`
const round = (id: string, label: string, k: Icon) => button(id, label, k, 'round')
function notify(text: string) {
  const toast = el('toast')
  toast.textContent = text
  toast.className = 'show'
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => (toast.className = ''), 2100)
}
function menu() {
  state = undefined
  document.documentElement.lang = prefs.lang
  ui.className = ''
  ui.innerHTML = `<div class="title"><div class="brand">${logo()}
 ${slots.length ? button('continue', t('Lanjutkan', 'Continue'), 'play', 'choice primary') : button('career', t('Mulai Main', 'New Game'), 'play', 'choice primary')}
 ${slots.length ? button('slots', t('Pilih Permainan', 'Choose game'), 'save', 'choice') : button('sandbox', t('Mode Sandbox', 'Sandbox Mode'), 'box', 'choice')}
 <div class="row">${round('settings', t('Pengaturan', 'Settings'), 'settings')}${round('controls', t('Kontrol', 'Controls'), 'controls')}${round('credits', t('Kredit', 'Credits'), 'info')}<button class="round" data-do="rate" aria-label="${msg('rate')}" title="${msg('rate')}">★</button></div></div>
 <div class="row top">${button('language', prefs.lang.toUpperCase(), 'globe', 'pill')}${round('sound', t('Suara', 'Sound'), prefs.sound ? 'audio' : 'muted')}${document.fullscreenEnabled ? round('fullscreen', t('Layar penuh', 'Fullscreen'), 'fullscreen') : ''}</div>
 <div class="app-footer">${appButtons}<button data-do="about" class="version" aria-label="${t('Tentang game', 'About Game')}"><b>${brand.credit}</b><span>v${brand.version} · ${brand.copyright}<span id="connection"></span></span></button></div></div>`
  renderAppStatus()
  if (import.meta.env.DEV) syncTrainer()
}
function leaveTrainer() {
  const original = trainer?.end()
  if (!original) {
    close()
    return menu()
  }
  play(original)
  if (returnToIntro) dialog(t('Perjalananmu', 'Your story'), intro(original, touch()))
}
function syncTrainer() {
  const entry = document.querySelector('[data-do="trainer"]')
  if (!desktopMode()) {
    entry?.remove()
    if (state?.slot === 'dev') leaveTrainer()
    return
  }
  if (entry) return
  const title = ui.querySelector('.title .top')
  if (title)
    title.insertAdjacentHTML('afterbegin', button('trainer', 'Trainer · F10', undefined, 'pill'))
  else
    layer
      .querySelector('[data-do="save"]')
      ?.insertAdjacentHTML('beforebegin', button('trainer', 'Trainer · F10'))
}
function layout() {
  if (import.meta.env.DEV) syncTrainer()
  if (!state) return
  ui.classList.toggle('touch', touch())
  ui.classList.toggle('folded', collapsed)
  ui.classList.toggle('upright', !rotateDismissed)
  lastHud = ''
  const how = document.querySelector<HTMLElement>('.story > small')
  if (how) {
    const fragment = document.createElement('div')
    fragment.innerHTML = intro(state, touch())
    how.textContent = fragment.querySelector('.story > small')?.textContent ?? ''
  }
  if (el('journal')) void action('journal')
}
function hud() {
  lastHud = ''
  ui.className = 'playing' + (touch() ? ' touch' : '')
  ui.innerHTML = `<div class="hud"><div class="badge">${icon('coin')}<span id="cash"></span></div><div class="badge">${icon('clock')}<span id="time"></span></div></div>
 <div class="row top">${round('help', t('Bantuan', 'Help'), 'info')}${round('inventory', t('Persediaan', 'Inventory'), 'bag')}${round('quick-map', t('Peta', 'Map'), 'map')}${round('quick-dashboard', t('Laporan', 'Dashboard'), 'coin')}${round('view', t('Kamera', 'Camera'), 'camera')}${round('pause', t('Jeda', 'Pause'), 'pause')}</div>
 <div class="dot"></div><div class="tracker"><button data-do="fold" class="fold" aria-label="${t('Ringkas misi', 'Collapse mission')}">⌃</button><button data-do="journal" class="mission"><small id="chapter"></small><span id="goal"></span><span id="route"><b>➤</b><span id="destination"></span></span></button>
 <div id="order"></div><div id="held"></div></div>
 ${mobileButtons(round)}<button class="tip" id="prompt" data-do="use"></button>`
  layout()
  updateHUD()
}
function target() {
  if (!state || modal()) return
  const p = state.player
  return nearest(
    p,
    p.yaw,
    state.camera === 'first' ? p.pitch : Math.min(0.2, p.pitch),
    interaction.reach,
    state.estate.tier,
  )
}
let lastHud = ''
function updateHUD() {
  if (!state) return
  const s = state,
    b = s.business,
    g = s.guide,
    c = customer(s)
  const txt = (id: string, v: string) => {
    const node = el(id)
    if (node.textContent !== v) node.textContent = v
  }
  const active = target()
  if (!modal()) station = active
  view.mark(active)
  const prompt = el('prompt') as HTMLButtonElement
  const local = !active
    ? neighbors.find((_, i) => {
        const a = schedule(i, s.minutes, intensity(s.weather, 1))
        return a && Math.hypot(a.x - s.player.x, a.z - s.player.z) < interactionDistance
      })
    : undefined
  const caption = active
    ? promptText(s, active)
    : local
      ? t(local.name, local.en[0]) + ' · ' + t(local.hello, local.en[1])
      : ''
  const value = (!touch() && active ? '<kbd>' + key('use') + '</kbd>' : '') + caption
  if (prompt.innerHTML !== value) prompt.innerHTML = value
  prompt.disabled = !active
  prompt.style.display = active || local ? 'flex' : 'none'
  const route = waypoint(s)
  el('route').style.display = route ? 'flex' : 'none'
  if (route) {
    txt('destination', route.label)
    el('route').firstElementChild!.setAttribute(
      'style',
      'transform:rotate(' + (route.angle - Math.PI / 2).toFixed(2) + 'rad)',
    )
  }
  const stamp = [
    s.balance,
    s.slot,
    Math.floor(s.minutes),
    s.day,
    b.open,
    b.carrying,
    b.dirty.join(),
    b.next,
    b.queue.length,
    c?.stage,
    g.enabled,
    g.done.length,
    s.kitchen.batch?.dish,
    s.kitchen.batch?.index,
    prefs.lang,
    touch(),
  ].join('|')
  if (stamp === lastHud) return
  lastHud = stamp
  txt('cash', rp(s.balance))
  txt(
    'time',
    (s.slot === 'sandbox' ? 'Sandbox · ' : s.slot === 'dev' ? 'DEV · ' : '') +
      t('Hari ', 'Day ') +
      s.day +
      ' · ' +
      timeText(s.minutes) +
      ' · ' +
      status(s),
  )
  const meal = b.carrying ? t('Piring kotor', 'Dirty plate') : held(s.kitchen, dishLabel)
  const foodText = (id: string, html: string) => {
    const node = el(id)
    if (node.dataset.meal !== html) {
      node.innerHTML = html
      node.dataset.meal = html
    }
  }
  foodText('held', meal ? t('Dibawa · ', 'Holding · ') + meal : '')
  foodText(
    'order',
    c && c.stage !== 'arriving'
      ? guests[(c.id - 1) % guests.length] + ' · ' + order(s) + ' · ' + rp(c.total)
      : '',
  )
  const n = chapter(s)
  txt(
    'chapter',
    (g.enabled ? (n < 10 ? n + 1 + '/10 · ' : '') + title(n) : t('Tujuan', 'Objective')) +
      (touch() ? ' ›' : '   [' + key('journal') + ']'),
  )
  txt('goal', hint(s, touch()))
}
function startGame(slot: State['slot']) {
  play(initial(slot))
  if (slot === 'career') dialog(t('Perjalananmu', 'Your story'), intro(state!, touch()))
}
const pressed = new Map<number, { button: HTMLButtonElement; x: number; y: number }>()
let handledTap = false
document.addEventListener(
  'pointerdown',
  (e) => {
    handledTap = false
    if (e.pointerType !== 'touch' || document.hidden || background || interrupted) return
    const button = (e.target as Element).closest<HTMLButtonElement>('button[data-do]')
    if (!button || button.disabled) return
    button.setPointerCapture(e.pointerId)
    pressed.set(e.pointerId, { button, x: e.clientX, y: e.clientY })
  },
  true,
)
function resetInput() {
  pressed.clear()
  resetGesture()
  pointer = -1
  sprint = false
  ui.querySelector('[data-do="sprint"]')?.setAttribute('aria-pressed', 'false')
  keys.clear()
  pad.x = pad.z = 0
  pad.id = -1
  movement.reset()
  const stick = document.querySelector<HTMLElement>('#stick i')
  if (stick) stick.style.transform = ''
}
function dialog(title: string, body: string) {
  ui.inert = true
  lastHud = ''
  view?.mark()
  if (state && el('prompt')) {
    el('prompt').style.display = 'none'
    el('prompt').replaceChildren()
  }
  resetInput()
  layer.innerHTML = `<div class="backdrop"><section class="panel" role="dialog" aria-label="${title}"><header><h2>${title}</h2>${round('back', t('Tutup', 'Close'), 'close')}</header><div class="stack">${body}</div></section></div>`
  renderAppStatus()
  if (el('meter') && state?.kitchen.batch) {
    animateCooking(state.kitchen, 0)
    const info = gesture(state.kitchen.batch)
    if (info && touch()) {
      const area = document.createElement('div')
      area.dataset.gesture = info[0]
      area.textContent = info[1] + ' · ' + t('atau ketuk tombol', 'or tap button')
      el('progress').after(area)
    }
  }
  if (document.pointerLockElement) document.exitPointerLock()
}
function close() {
  ui.inert = false
  lastHud = ''
  rebind = undefined
  layer.replaceChildren()
  resetInput()
}
const modal = () => !!layer.firstElementChild
function pause() {
  dialog(
    t('Jeda', 'Paused'),
    button('back', t('Kembali Main', 'Resume'), 'play', 'primary') +
      button('save', t('Simpan', 'Save game'), 'save') +
      button('journal', t('Jurnal misi', 'Mission journal'), 'book') +
      button('map', t('Peta', 'Map')) +
      button('dashboard', t('Laporan', 'Dashboard'), 'coin') +
      button('settings', t('Pengaturan', 'Settings'), 'settings') +
      button('controls', t('Kontrol', 'Controls'), 'controls') +
      button('language', t('Bahasa · Indonesia', 'Language · English'), 'globe') +
      button('credits', t('Kredit', 'Credits'), 'info') +
      appButtons +
      button('quit', t('Simpan & Menu Utama', 'Save & main menu')),
  )
  if (import.meta.env.DEV) syncTrainer()
}
function settings() {
  const select = (key: string, title: string, current: string, items: string[], labels: string[]) =>
    `<label>${title}<select id="${key}">${items.map((k, i) => `<option value="${k}" ${k === current ? 'selected' : ''}>${labels[i]}</option>`).join('')}</select></label>`
  const range = (key: string, title: string, value: number, min: number, max: number, step: number) =>
    `<label>${title}<input type="range" id="${key}" value="${value}" min="${min}" max="${max}" step="${step}"></label>`
  dialog(
    t('Pengaturan', 'Settings'),
    select('lang', t('Bahasa', 'Language'), prefs.lang, ['id', 'en'], ['Indonesia', 'English']) +
      select(
        'quality',
        t('Grafis', 'Graphics'),
        prefs.graphics,
        ['auto', ...presets],
        [
          t('Otomatis', 'Auto'),
          'Potato',
          t('Rendah', 'Low'),
          t('Sedang', 'Medium'),
          t('Tinggi', 'High'),
          'Ultra',
        ],
      ) +
      select(
        'fps',
        'FPS',
        String(prefs.fps),
        ['0', '30', '45', '60', ...(touch() ? [] : ['90', '100', '120', '144']), '-1'],
        [
          'Auto',
          '30',
          '45',
          '60',
          ...(touch() ? [] : ['90', '100', '120', '144']),
          t('Tanpa batas', 'Unlimited'),
        ],
      ) +
      select(
        'adaptive',
        t('Resolusi dinamis', 'Dynamic resolution'),
        String(prefs.dynamic),
        ['true', 'false'],
        ['On', 'Off'],
      ) +
      select(
        'flash',
        t('Kilat', 'Lightning flashes'),
        String(prefs.lightning),
        ['true', 'false'],
        ['On', 'Off'],
      ) +
      advanced() +
      select(
        'touch',
        t('Layar sentuh', 'Touch controls'),
        prefs.touch,
        ['auto', 'on', 'off'],
        [t('Otomatis', 'Auto'), t('Aktif', 'On'), t('Mati', 'Off')],
      ) +
      select(
        'audio',
        t('Suara', 'Sound'),
        String(prefs.sound),
        ['true', 'false'],
        [t('Aktif', 'On'), t('Mati', 'Off')],
      ) +
      (state ? select('mode', t('Kamera', 'Camera'), state.camera, [...modes], modes.map(name)) : '') +
      range('fov', t('Sudut pandang', 'Field of view'), prefs.fov, 50, 95, 1) +
      range('sensitivity', t('Sensitivitas', 'Sensitivity'), prefs.sensitivity, 0.3, 2.4, 0.1) +
      '<details class="options"><summary>' +
      t('Ukuran kontrol', 'Touch layout') +
      '</summary>' +
      range('stickSize', t('Joystick', 'Stick'), prefs.stickSize, 88, 152, 4) +
      range('buttonSize', t('Tombol', 'Buttons'), prefs.buttonSize, 44, 64, 2) +
      range('opacity', t('Opasitas', 'Opacity'), prefs.opacity, 40, 100, 1) +
      range('deadzone', t('Zona mati', 'Dead zone'), prefs.deadzone, 5, 35, 1) +
      '</details>' +
      button('rate', msg('rate')) +
      button('apply', t('Terapkan', 'Apply'), undefined, 'primary') +
      (state
        ? ''
        : button('transfers', t('Ekspor, impor & pulihkan', 'Export, import & recover'), 'save')) +
      appButtons,
  )
}
function persistPreferences() {
  try {
    localStorage.setItem('warteg.prefs', JSON.stringify(prefs))
  } catch {
    notify(t('Pengaturan sementara', 'Temporary settings'))
  }
  document.documentElement.lang = prefs.lang
}
let transitioning = false
function use(selected?: Station) {
  if (!state) return
  station = selected ?? (modal() ? station : target())
  if (!station) return
  const door = doorOf(station)
  if (door) {
    const p = state.player,
      exit = p.z >= threshold
    if (!exit && !isOpen(state.minutes, door)) return notify(t('Tutup · ', 'Closed · ') + hours(door))
    if (transitioning) return
    transitioning = true
    resetInput()
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 120
    const canvas = view.canvas
    canvas.style.transition = 'opacity ' + duration + 'ms'
    canvas.style.opacity = '0'
    setTimeout(() => {
      if (state?.player === p && crossDoor(p, door, state.minutes)) {
        p.pitch = -0.1
        view.zoom = 1
      }
      canvas.style.opacity = '1'
      setTimeout(() => {
        transitioning = false
      }, duration + 80)
    }, duration)
    return
  }
  inspect(state, station)
  if (!state.visited.includes(station)) state.visited.push(station)
  const c = customer(state)
  const ticket =
    station === 'display' && c?.stage === 'waiting' && !state.kitchen.batch
      ? '<div class="entry"><small>' +
        guests[(c.id - 1) % guests.length] +
        ' · ' +
        rp(c.total) +
        '</small><h3>' +
        ticketDetails(state) +
        '</h3><p>' +
        (matches(state)
          ? t('✓ Siap disajikan di kasir.', '✓ Ready for the till.')
          : t(
              'Cocokkan jumlah porsi. Gunakan − untuk mengembalikan porsi.',
              'Match requested quantities. Use − to return a portion.',
            )) +
        '</p></div>'
      : ''
  dialog(
    name(station),
    ticket + (servicePanel(state, station) ?? kitchenPanel(state.kitchen, worktop(station))),
  )
}
function cycle() {
  if (!state) return
  state.camera = modes[(modes.indexOf(state.camera) + 1) % modes.length]
  mark(state, 'look')
  lastHud = ''
  updateHUD()
  notify(name(state.camera))
}
function play(s: State) {
  state = structuredClone(s)
  if (touch()) void preferLandscape()
  close()
  hud()
  autosave = 0
  view.zoom = 1
}
async function store(show: boolean) {
  if (!state) return false
  try {
    const snapshot = structuredClone(state)
    if (snapshot.guide.done.includes('review')) mark(snapshot, 'saved')
    const data = await save(snapshot)
    if (state?.slot === data.slot && data.guide.done.includes('saved')) mark(state, 'saved')
    damaged.delete(data.slot)
    if (data.slot !== 'dev') slots = [data, ...slots.filter((x) => x.slot !== data.slot)]
    if (show) notify(t('Tersimpan', 'Game saved'))
    return true
  } catch {
    notify(t('Gagal menyimpan', 'Save failed'))
    return false
  }
}
async function action(id: string) {
  if (transitioning) return
  if (document.hidden || background || interrupted) return
  if (import.meta.env.DEV && id === 'trainer') {
    if (!desktopMode()) return
    if (el('trainer')) return close()
    if (!trainer) {
      const module = await import('./devtools/trainer')
      if (!desktopMode() || document.hidden || background || interrupted || el('trainer')) return
      trainer ??= module.trainer(view)
    }
    if (!state) {
      returnToIntro = false
      play(trainer.enter())
    } else if (state.slot !== 'dev') {
      returnToIntro = !!layer.querySelector('.story')
      if (!returnToIntro) void store(false)
      state = trainer.enter(state)
    }
    rebind = undefined
    return trainer.render(state!, dialog)
  }
  if (id === 'dismiss') {
    rotateDismissed = true
    layout()
    return
  }
  if (id === 'fold') {
    collapsed = !collapsed
    layout()
    return
  }
  if (id === 'sprint') {
    sprint = !sprint
    ui.querySelector('[data-do="sprint"]')?.setAttribute('aria-pressed', String(sprint))
    return
  }
  if (id.startsWith('quick-')) id = id.slice(6)
  if (state && (id === 'primary' || id === 'secondary')) {
    station = target()
    id = quickAction(state, station, id === 'secondary')
    if (id === 'aim')
      return notify(t('Dekati dan arahkan ke sasaran', 'Move closer and aim at a station'))
    if (id === 'holding')
      return notify(
        state.business.carrying
          ? t('Bawa ke bak cuci', 'Take to the sink')
          : held(state.kitchen) || t('Tangan kosong', 'Hands empty'),
      )
  }
  if (!state && /^(transfers|export-|import|recover-|restore)/.test(id)) return transfer(id, slots)
  if (id === 'install') {
    if (!(await installGame()))
      dialog(
        t('Pasang game', 'Install game'),
        '<p>' +
          t(
            'Di Safari, ketuk Bagikan → Tambahkan ke Layar Utama → Tambah.',
            'In Safari tap Share → Add to Home Screen → Add.',
          ) +
          '</p>',
      )
    return
  }
  if (id === 'update')
    return dialog(
      t('Perbarui game', 'Update game'),
      '<p>' +
        t(
          'Game akan dimuat ulang. Simpanan tetap di perangkat.',
          'The game will reload. Saves stay on your device.',
        ) +
        '</p>' +
        button(
          'restart',
          state ? t('Simpan & perbarui', 'Save and update') : t('Perbarui sekarang', 'Update now'),
          'save',
          'primary',
        ),
    )
  if (id === 'restart') {
    if (!state || (await store(false))) activate()
    return
  }
  if (id === 'rate') return dialog(msg('rate'), feedback())
  if (id === 'store-review' && listing()) {
    window.open(listing(), '_blank', 'noopener,noreferrer')
    return
  }
  if (id.startsWith('star-')) return stars(+id.slice(5))
  if (id === 'download-notes') return exportNotes()
  if (id === 'later') return close()
  if (id === 'back') {
    if (state && layer.querySelector('.credits')) return pause()
    close()
    return
  }
  if (state && (id === 'begin' || id === 'skip')) {
    state.guide.enabled = id === 'begin'
    if (state.guide.enabled) state.business.open = false
    close()
    hud()
    return
  }
  if (id === 'controls' || id === 'defaults') {
    if (id === 'defaults') {
      Object.assign(bindings, defaults)
      saveBindings()
    }
    rebind = undefined
    return dialog(t('Kontrol', 'Controls'), controls(touch()))
  }
  if (id.startsWith('bind-')) {
    const cmd = id.slice(5) as Action
    if (actions.includes(cmd)) {
      rebind = cmd
      notify(t('Tekan tombol baru · Esc untuk batal', 'Press a key · Esc cancels'))
    }
    return
  }
  if (id === 'career' || id === 'sandbox') {
    if (damaged.has(id) || slots.some((s) => s.slot === id))
      dialog(
        t('Ganti simpanan?', 'Replace save?'),
        '<p>' +
          (damaged.has(id) ? t('Data tidak dapat dibaca.', 'This save is unreadable.') + ' ' : '') +
          t('Permainan lama di slot ini akan diganti.', 'Your old game in this slot will be replaced.') +
          '</p>' +
          button('replace-' + id, t('Mulai baru', 'Start over')),
      )
    else startGame(id)
  }
  if (id.startsWith('replace-')) startGame(id === 'replace-career' ? 'career' : 'sandbox')
  if (id === 'continue') play(slots[0])
  if (id === 'slots')
    dialog(
      t('Permainan', 'Games'),
      slots
        .map((s, i) =>
          button(
            'load-' + i,
            (s.slot === 'career' ? t('Karier', 'Career') : 'Sandbox') +
              ' · ' +
              rp(s.balance) +
              ' · ' +
              new Date(s.updated).toLocaleDateString(),
          ),
        )
        .join('') +
        button('career', t('Karier Baru', 'New career')) +
        button('sandbox', t('Sandbox Baru', 'New sandbox')),
    )
  if (id.startsWith('load-')) play(slots[Number(id.split('-')[1])])
  if (id === 'language' || id === 'sound') {
    if (id === 'language') prefs.lang = prefs.lang === 'id' ? 'en' : 'id'
    else prefs.sound = !prefs.sound
    persistPreferences()
    if (state) {
      hud()
      pause()
    } else menu()
  }
  if (id === 'fullscreen') {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else {
        await document.documentElement.requestFullscreen()
        if (touch()) void preferLandscape()
      }
    } catch {
      notify(t('Layar penuh tidak tersedia', 'Fullscreen unavailable'))
    }
  }
  if (id === 'pause') pause()
  if (id === 'view') cycle()
  if (id === 'save' || id === 'quit')
    if ((await store(true)) && id === 'quit') {
      if (import.meta.env.DEV && state?.slot === 'dev') trainer?.end()
      close()
      menu()
    }
  if (id === 'settings') settings()
  if (id === 'apply') {
    const read = (key: string) => (el(key) as HTMLInputElement).value
    prefs.graphics = read('quality')
    prefs.lang = read('lang') === 'id' ? 'id' : 'en'
    prefs.fps = +read('fps')
    prefs.lightning = read('flash') === 'true'
    prefs.dynamic = read('adaptive') === 'true'
    prefs.touch = read('touch')
    prefs.sound = read('audio') === 'true'
    prefs.sensitivity = +read('sensitivity')
    prefs.fov = +read('fov')
    for (const key of ['stickSize', 'buttonSize', 'opacity', 'deadzone'] as const)
      prefs[key] = +read(key)
    prefs.overrides = {}
    for (const k of options) if (read('opt-' + k) !== '') prefs.overrides[k] = +read('opt-' + k)
    applyLayout()
    persistPreferences()
    if (state) state.camera = read('mode') as Mode
    view.configure()
    close()
    if (state) hud()
    else menu()
  }
  if (id === 'credits' || id === 'about') {
    const page = credits(id === 'about')
    return dialog(page.heading, page.body + (id === 'about' ? button('rate', msg('rate')) : ''))
  }
  if (id === 'use') return use()
  if (state) {
    const k = state.kitchen
    if (id === 'guide') state.guide.enabled = !state.guide.enabled
    if (id === 'journal' || id === 'guide')
      return dialog(t('Jurnal misi', 'Mission journal'), journal(state, touch()))
    if (id === 'help') return dialog(t('Bantuan', 'Help'), help(state, touch()))
    if (id === 'inventory') mark(state, 'inventory')
    if (id === 'book') mark(state, 'book')
    if (import.meta.env.DEV && trainer && state.slot === 'dev' && id.startsWith('dev-')) {
      if (id === 'dev-exit' || !desktopMode()) return leaveTrainer()
      trainer.run(state, id)
      trainer.render(state, dialog)
      return
    }
    if (id.startsWith('pin-')) {
      const value = id.slice(4)
      state.estate.pin = value === 'home' || isShop(value) ? value : ''
      close()
      return
    }
    if (id === 'map') return dialog(t('Peta', 'Map'), mapPanel(state))
    if (id === 'sleep') {
      if (state.business.sales && !state.business.open && state.guide.done.includes('report'))
        mark(state, 'closed', 'review')
      return dialog(
        t('Akhiri hari?', 'End day?') + ' · ' + state.day,
        reportPanel(state) +
          (canSleep(state)
            ? button('next', t('Bangun pukul 06.00', 'Wake at 06:00'), 'clock', 'primary')
            : '<p>' +
              t(
                'Selesaikan masakan dan tunggu semua pelanggan pulang.',
                'Finish cooking and wait for all customers to leave.',
              ) +
              '</p>'),
      )
    }
    if (id === 'next') {
      if (!canSleep(state) || !(await store(true))) return
      const previous = structuredClone(state)
      const wasComplete = chapter(state) === 10
      finishDay(state)
      advanceStory(state)
      newDay(state)
      if (!(await store(true))) {
        state = previous
        return
      }
      close()
      if (state.guide.enabled && !wasComplete && chapter(state) === 10)
        dialog(t('Hari pertama selesai', 'First day complete'), journal(state, touch()))
      return
    }
    const rating = id === 'pay' ? customer(state)?.rating : undefined
    const outcome = businessAction(state, station, id)
    if (outcome === false) {
      notify(t('Periksa stok atau kosongkan tangan.', 'Check stock or free your hands.'))
      return
    }
    if (outcome) {
      advanceStory(state)
      if (id === 'wash') mark(state, 'wash')
      if (id.startsWith('clear-')) mark(state, 'clear')
      if (id === 'serve') mark(state, 'serve', 'order', 'plate')
      if (id === 'pay') mark(state, 'pay')
      if (id === 'toggle' && state.business.open) mark(state, 'open')
      observe(state)
    }
    if (id === 'prices' || outcome === 'prices') mark(state, 'prices')
    if (id === 'dashboard' || outcome === 'dashboard') {
      if (k.plates > 0 && !state.business.dirty.some(Boolean)) mark(state, 'checks')
      if (state.business.sales) mark(state, 'report')
      observe(state)
    }
    if (id === 'dashboard' || outcome === 'dashboard')
      return dialog(t('Laporan', 'Dashboard'), dashboard(state))
    if (id === 'prices') return dialog(t('Harga', 'Prices'), prices(state))
    if (outcome === 'cart' || outcome === 'prices') {
      const scroll = layer.querySelector('.panel')?.scrollTop || 0
      if (outcome === 'cart' && isShop(station)) dialog(name(station), shop(state, false, station))
      else dialog(t('Harga', 'Prices'), prices(state))
      layer.querySelector('.panel')!.scrollTop = scroll
      return
    }
    if (outcome === 'refresh') return use()
    if (outcome) {
      close()
      updateHUD()
      notify(outcome + (rating ? ' · ' + t('Kepuasan', 'Satisfaction') + ' ' + rating + '/100' : ''))
      tone(884)
      return
    }
    if (id === 'inventory')
      dialog(
        t('Persediaan', 'Inventory'),
        inventory(k, state.balance) + (state.slot === 'career' ? deed() : ''),
      )
    if (id === 'book') dialog(t('Buku resep', 'Recipe book'), book(k))
    if (id === 'perform' && k.batch) kitchenSound(k.batch)
    if (station || id === 'return') {
      const result = kitchenAction(k, id, worktop(station ?? 'pantry'))
      if (result === false)
        notify(t('Periksa stok dan ruang yang tersedia.', 'Check stock and capacity.'))
      if (result) {
        observe(state)
        lastHud = ''
        updateHUD()
        const next = k.batch && steps[current(k.batch)]
        if (
          id.startsWith('plate-') ||
          id.startsWith('undo-') ||
          (id === 'perform' && next && station && next.at === worktop(station))
        )
          use()
        else {
          close()
          updateHUD()
          notify(held(k) || t('Selesai', 'Done'))
        }
      }
    }
  }
}
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-do]')
  // Suppress a compatibility click that can land on a newly opened dialog.
  if (handledTap && e.detail) {
    e.preventDefault()
    return
  }
  if (b && !b.disabled) {
    tone()
    void action(b.dataset.do!)
  }
})
function saveBindings() {
  try {
    localStorage.setItem('warteg.keys', JSON.stringify(bindings))
  } catch {
    notify(t('Pengaturan sementara', 'Temporary settings'))
  }
  lastHud = ''
}
function input() {
  detect(layout)
  let x = 0,
    y = 0,
    clickDelta = 0
  function look(dx: number, dy: number) {
    if (!state || modal()) return
    const p = state.player
    if (Math.abs(dx) + Math.abs(dy) > 0) mark(state, 'look')
    p.yaw -= dx * 0.004 * prefs.sensitivity
    p.pitch = Math.max(-1.35, Math.min(1.24, p.pitch - dy * 0.004 * prefs.sensitivity))
  }
  window.addEventListener('keydown', (e) => {
    if (background || document.hidden || interrupted) return
    if (
      import.meta.env.DEV &&
      (e.code === 'F10' || e.key === 'F10') &&
      desktopMode() &&
      !e.shiftKey &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey
    ) {
      e.preventDefault()
      if (!e.repeat) void action('trainer')
      return
    }
    if (rebind) {
      e.preventDefault()
      if (e.code === 'Escape') {
        rebind = undefined
        return
      }
      if (!bind(rebind, e.code)) {
        notify(t('Gunakan huruf atau angka', 'Use a letter or number'))
        return
      }
      saveBindings()
      rebind = undefined
      void action('controls')
      return
    }
    if (e.code === 'F9' && desktopMode() && diagnostic) {
      e.preventDefault()
      if (!e.repeat) diagnostic.toggle()
      return
    }
    if (e.code === 'Escape' && !e.repeat) {
      if (modal()) close()
      else if (state) pause()
      return
    }
    if (!state || modal()) return
    const cmd = lookup(e.code)
    if (!cmd || e.altKey || e.metaKey || e.ctrlKey) return
    e.preventDefault()
    keys.add(e.code)
    if (e.repeat) return
    if (cmd === 'turnLeft' || cmd === 'turnRight') {
      state.player.yaw += ((cmd === 'turnLeft' ? 1 : -1) * Math.PI) / 2
      mark(state, 'look')
      updateHUD()
    } else if (cmd === 'cancel') {
      if (state.kitchen.batch) void action('return')
    } else if (!['forward', 'backward', 'left', 'right', 'run'].includes(cmd)) void action(cmd)
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  const canvas = view.canvas
  canvas.oncontextmenu = (e) => e.preventDefault()
  canvas.onwheel = (e) => {
    if (state && !modal()) view.zoom = Math.max(0.55, Math.min(1.65, view.zoom + e.deltaY * 0.001))
  }
  document.onpointerlockchange = () => {
    if (!document.pointerLockElement && state && !modal()) pause()
  }
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement) look(e.movementX, e.movementY)
  })
  canvas.onpointerdown = (e) => {
    if (pointer !== -1 || background || interrupted) return
    if (!state || modal()) return
    if (e.button === 2) {
      canvas.requestPointerLock()?.catch(() => notify(t('Geser untuk melihat', 'Drag to look')))
      return
    }
    if (document.pointerLockElement) {
      use()
      return
    }
    canvas.setPointerCapture(e.pointerId)
    pointer = e.pointerId
    x = e.clientX
    y = e.clientY
    clickDelta = 0
  }
  canvas.onpointermove = (e) => {
    if (pointer !== e.pointerId) return
    clickDelta += Math.abs(e.clientX - x) + Math.abs(e.clientY - y)
    const factor = e.pointerType === 'touch' ? 2 : 1
    look((e.clientX - x) * factor, (e.clientY - y) * factor)
    x = e.clientX
    y = e.clientY
  }
  function steer(e: PointerEvent) {
    if (e.pointerId !== pad.id || modal()) return
    const node = el('stick')
    const rect = node.getBoundingClientRect()
    const radius = rect.width * 0.33
    Object.assign(
      pad,
      padAxis(
        e.clientX - rect.left - rect.width / 2,
        e.clientY - rect.top - rect.height / 2,
        radius,
        prefs.deadzone / 100,
      ),
    )
    node.firstElementChild!.setAttribute(
      'style',
      'transform:translate(' + pad.x * radius + 'px,' + pad.z * radius + 'px)',
    )
  }
  ui.onpointerdown = (e) => {
    if (modal() || background || interrupted) return
    const target = e.target as HTMLElement
    const stick = target.closest('#stick')
    if (stick && pad.id === -1) {
      pad.id = e.pointerId
      stick.setPointerCapture(pad.id)
      steer(e)
    }
  }
  ui.onpointermove = steer
  function end(e: PointerEvent) {
    const hit = pressed.get(e.pointerId)
    pressed.delete(e.pointerId)
    // Handle short taps directly. Browsers may suppress clicks after a flick or a multi-touch gesture.
    if (
      hit &&
      hit.button.isConnected &&
      e.type === 'pointerup' &&
      Math.hypot(e.clientX - hit.x, e.clientY - hit.y) < 14
    ) {
      handledTap = true
      hit.button.click()
      return
    }
    if (e.pointerId === pad.id) {
      pad.id = -1
      pad.x = pad.z = 0
      const stick = document.querySelector<HTMLElement>('#stick i')
      if (stick) stick.style.transform = ''
    }
    if (e.pointerId === pointer) {
      pointer = -1
      if (state && !modal() && clickDelta < 6 && e.type === 'pointerup') {
        const picked = view.aimed(state, e.clientX, e.clientY)
        if (picked) use(picked)
      }
    }
  }
  window.addEventListener('pointerup', end)
  window.addEventListener('pointercancel', end)
  window.addEventListener('lostpointercapture', end)
  function suspend() {
    resetInput()
    suspendAudio()
    if (background) return
    background = true
    if (state) {
      if (!modal()) pause()
      void store(false)
    }
  }
  function resume() {
    if (document.hidden || interrupted) return
    previous = performance.now()
    acc = 0
    background = false
  }
  window.addEventListener('blur', suspend)
  window.addEventListener('pagehide', suspend)
  window.addEventListener('focus', resume)
  window.addEventListener('pageshow', resume)
  // A single history step lets Android Back dismiss a panel or pause play.
  if (touch() || matchMedia('(display-mode: standalone)').matches) {
    const guard = () => history.pushState({ game: true }, '')
    if (!history.state?.game) guard()
    window.addEventListener('popstate', () => {
      if (!state && !modal()) return
      guard()
      if (modal()) void action('back')
      else pause()
    })
  }
  document.onvisibilitychange = () => (document.hidden ? suspend() : resume())
  let portrait = innerHeight > innerWidth
  window.addEventListener('resize', () => {
    if (portrait !== innerHeight > innerWidth) {
      resetInput()
      portrait = !portrait
    }
    view.configure()
    if (state && ui.classList.contains('touch') !== touch()) layout()
  })
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    interrupted = true
    suspend()
    notify('WebGL…')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    view.configure()
    interrupted = false
    resume()
  })
}
let previous = 0,
  acc = 0,
  lastDraw = 0,
  nextDraw = 0
function frame(now: number) {
  requestAnimationFrame(frame)
  const dt = Math.max(0, Math.min(0.25, (now - previous) / 1000))
  previous = now
  if (interrupted || background || document.hidden) return
  if (state && modal() && document.hasFocus()) animateCooking(state.kitchen, dt)
  if (state && !modal() && !transitioning) {
    const startLogic = import.meta.env.DEV ? performance.now() : 0
    acc += dt
    const held = (cmd: Action) => Number(keys.has(bindings[cmd]))
    while (acc >= 1 / 60) {
      movement.tick(
        state,
        pad.x + held('right') - held('left'),
        pad.z + held('backward') - held('forward'),
        !!(sprint || held('run') || (bindings.run === 'ShiftLeft' && keys.has('ShiftRight'))),
        1 / 60,
      )
      tickBusiness(state, 1 / 60)
      const event = advanceTime(state, 1 / 60)
      if (event)
        notify(
          {
            last: t('Pesanan terakhir hingga 21.00', 'Last orders until 21:00'),
            cutoff: t('Pesanan ditutup · selesaikan layanan', 'Orders closed · finish service'),
            close: t('Warteg tutup · laporan tersedia', 'Closed · report available'),
            dawn: t('Hari baru', 'New day'),
          }[event],
        )
      acc -= 1 / 60
    }
    if (import.meta.env.DEV && diagnostic) diagnostic.stats.simulation = performance.now() - startLogic
    observe(state)
    if ((autosave += dt) > 50) {
      autosave = 0
      void store(false)
    }
    const startHUD = import.meta.env.DEV ? performance.now() : 0
    updateHUD()
    if (import.meta.env.DEV && diagnostic) diagnostic.stats.hud = performance.now() - startHUD
  }
  const limit = view.config.fps
  if (limit > 0) {
    const period = 1000 / limit
    if (now + 0.6 < nextDraw) return
    nextDraw = (nextDraw <= now - period ? now : nextDraw) + period
  }
  const elapsed = (now - lastDraw) / 1000
  lastDraw = now
  if (import.meta.env.DEV) diagnostic?.begin()
  view.draw(
    state,
    Math.min(elapsed, 0.25),
    movement.speed,
    !!el('meter'),
    !!layer.querySelector('.story'),
    modal() ? 0 : acc,
    station,
  )
  diagnostic?.update(state, elapsed)
}
async function start() {
  loadKeys()
  readPreferences()
  applyLayout()
  void registerApp(notify)
  await Promise.all([
    document.fonts.load('40px "Lilita One"'),
    document.fonts.load('800 18px "Nunito Variable"'),
  ])
  try {
    const result = await saves()
    slots = result.valid
    damaged = result.damaged
    if (damaged.size)
      notify(t('Ada simpanan yang tidak dapat dibaca.', 'An unreadable save was skipped.'))
  } catch {
    notify(t('Simpanan tidak tersedia', 'Could not read saves'))
  }
  // Let the browser paint and accept skips before the first WebGL shader compilation.
  const introScreen = el('splash')
  if (introScreen) {
    await new Promise<void>((resolve) => {
      introScreen.addEventListener('finish', () => resolve(), { once: true })
    })
    await new Promise<void>((resolve) => {
      const queue = new MessageChannel()
      queue.port1.onmessage = () => {
        queue.port1.close()
        queue.port2.close()
        resolve()
      }
      queue.port2.postMessage(null)
    })
  }
  view = new View()
  el('world').append(view.canvas)
  if (import.meta.env.DEV && desktopMode()) {
    diagnostic = (await import('./devtools/diagnostics')).diagnostics(view)
  }
  input()
  view.draw(undefined, 0)
  menu()
  requestAnimationFrame(frame)
}
start().catch((e) => {
  console.error(e)
  el('loading').textContent = t(
    'Gagal memuat. Periksa dukungan WebGL 2.',
    'Could not load. Check WebGL 2 support.',
  )
})
