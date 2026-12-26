import { preferences as prefs, t, type State } from '../core/game'
import { current, dishes, portions } from '../core/kitchen'
import { customer, matches } from '../core/business'
import { icon, type Icon } from './art'
import { tableAt, type Station } from '../world/layout'
import { installed } from '../pwa'

const coarse = matchMedia('(pointer: coarse)')
let method: 'touch' | 'keys' | undefined
export function touch() {
  if (prefs.touch !== 'auto') return prefs.touch === 'on'
  if (method) return method === 'touch'
  return (
    coarse.matches ||
    (navigator.maxTouchPoints > 0 &&
      (installed() || Math.min(innerWidth, innerHeight) <= 850 || !matchMedia('(hover:hover)').matches))
  )
}
// A hardware keyboard can change the last input on a phone without changing its primary pointer.
export function desktopMode() {
  return (
    !touch() &&
    !coarse.matches &&
    (navigator.maxTouchPoints === 0 || matchMedia('(pointer: fine)').matches)
  )
}
export function detect(redraw: () => void) {
  const set = (kind: typeof method) => {
    const before = touch()
    method = kind
    if (before !== touch()) redraw()
  }
  window.addEventListener('pointerdown', (e) => set(e.pointerType === 'mouse' ? 'keys' : 'touch'), true)
  window.addEventListener(
    'keydown',
    (e) => {
      if (!e.code.startsWith('F')) set('keys')
    },
    true,
  )
  coarse.addEventListener?.('change', () => {
    method = undefined
    redraw()
  })
}
export function applyLayout() {
  const style = document.documentElement.style
  style.setProperty('--pad', prefs.stickSize + 'px')
  style.setProperty('--button', prefs.buttonSize + 'px')
  style.setProperty('--alpha', String(prefs.opacity / 100))
}
export function padAxis(dx: number, dy: number, radius: number, deadzone: number) {
  const length = Math.hypot(dx, dy)
  const strength = Math.max(0, Math.min(1, (length / radius - deadzone) / (1 - deadzone)))
  const factor = strength / (length || 1)
  return { x: dx * factor, z: dy * factor }
}
export function mobileButtons(round: (id: string, label: string, k: Icon) => string) {
  return (
    '<div id="stick"><i></i></div><div class="thumbs">' +
    round('sprint', t('Lari', 'Sprint'), 'run') +
    round('secondary', t('Taruh atau kembalikan', 'Put down or return'), 'drop') +
    round('primary', t('Ambil atau gunakan', 'Pick up or use'), 'hand') +
    '</div><button class="rotate" data-do="dismiss">' +
    icon('rotate') +
    t('Putar layar untuk tampilan lebih luas', 'Rotate for a wider view') +
    icon('close') +
    '</button>'
  )
}
export function quickAction(s: State, station: Station | undefined, secondary: boolean) {
  const k = s.kitchen,
    b = s.business,
    c = customer(s)
  if (secondary) {
    if (k.batch && !k.batch.running && !k.batch.index && !k.batch.hits) return 'return'
    if (station === 'display' && portions(k.plate))
      return 'undo-' + [...dishes].reverse().find((d) => k.plate[d])
    if (station === 'display' && k.batch && !current(k.batch)) return 'deposit'
    if (station === 'sink' && b.carrying) return 'wash'
    return 'holding'
  }
  if (!station) return 'aim'
  if (station === 'sink' && b.carrying) return 'wash'
  if (station === 'display' && k.batch && !current(k.batch)) return 'deposit'
  if (station === 'till' && c?.stage === 'served') return 'pay'
  if (station === 'till' && c?.stage === 'waiting' && matches(s)) return 'serve'
  if (station.startsWith('table')) {
    const i = b.dirty.findIndex((v, i) => v && tableAt(i) === station)
    if (b.dirty[i] && !b.carrying && !k.batch && !portions(k.plate)) return 'clear-' + i
  }
  return 'use'
}
export async function preferLandscape() {
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?(mode: 'landscape'): Promise<void>
    }
    if (document.fullscreenElement || installed()) await orientation?.lock?.('landscape')
  } catch {
    /* Rotation is optional. The portrait layout remains usable. */
  }
}
