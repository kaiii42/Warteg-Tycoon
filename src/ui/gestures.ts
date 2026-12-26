import { t } from '../core/game'
import { current, type Batch } from '../core/kitchen'

export function gesture(b: Batch) {
  const action = current(b)
  if (action === 'fry' && b.running && b.hits === 0) return ['flip', t('Geser ke atas', 'Swipe up')]
  if (action === 'chop') return ['slice', t('Iris ke bawah atau menyamping', 'Slice down or across')]
  if (action === 'wash') return ['rinse', t('Gosok ke samping', 'Swipe sideways')]
  if (['grind', 'mix', 'pour', 'dough', 'chips', 'toss', 'scramble', 'spice'].includes(action))
    return ['stir', t('Aduk memutar', 'Stir in a circle')]
}
export function cookingGestures(layer: HTMLElement) {
  let id = -1,
    x = 0,
    y = 0,
    zone: HTMLElement | undefined,
    trace: HTMLElement | undefined
  let minX = 0,
    maxX = 0,
    minY = 0,
    maxY = 0
  const reset = () => {
    id = -1
    trace?.remove()
    trace = zone = undefined
  }
  layer.addEventListener('pointerdown', (e) => {
    if (id !== -1 || e.pointerType === 'mouse') return
    const area = (e.target as HTMLElement).closest<HTMLElement>('[data-gesture]')
    if (!area) return
    id = e.pointerId
    area.setPointerCapture(id)
    zone = area
    x = minX = maxX = e.clientX
    y = minY = maxY = e.clientY
    trace = document.createElement('i')
    trace.className = 'trace'
    trace.style.left = x + 'px'
    trace.style.top = y + 'px'
    area.append(trace)
  })
  layer.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id || !trace) return
    minX = Math.min(minX, e.clientX)
    maxX = Math.max(maxX, e.clientX)
    minY = Math.min(minY, e.clientY)
    maxY = Math.max(maxY, e.clientY)
    trace.style.transform = 'translate(' + (e.clientX - x) + 'px,' + (e.clientY - y) + 'px)'
  })
  layer.addEventListener('pointerup', (e) => {
    if (id !== e.pointerId || !zone) return
    const dx = Math.abs(e.clientX - x),
      dy = e.clientY - y
    const valid =
      zone.dataset.gesture === 'flip'
        ? dy < -20
        : zone.dataset.gesture === 'stir'
          ? maxX - minX > 22 && maxY - minY > 18 && Math.hypot(dx, dy) < 30
          : zone.dataset.gesture === 'slice'
            ? dx > 22 || dy > 20
            : dx > 22
    const btn = layer.querySelector<HTMLButtonElement>('[data-do="perform"]')
    if (valid && btn && !btn.disabled) btn.click()
    else zone.animate([{ background: '#f39056' }, { background: '#e1edc9' }], 260)
    reset()
  })
  for (const type of ['pointercancel', 'lostpointercapture'])
    layer.addEventListener(type, (e) => {
      if ((e as PointerEvent).pointerId === id) reset()
    })
  return reset
}
