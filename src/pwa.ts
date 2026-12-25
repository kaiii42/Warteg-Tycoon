import { t } from './core/game'

type InstallEvent = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> }
const standalone = matchMedia('(display-mode: standalone)')
export const installed = () =>
  standalone.matches || !!(navigator as Navigator & { standalone?: boolean }).standalone
const safari =
  /iP(ad|hone|od)/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
let prompt: InstallEvent | undefined,
  reg: ServiceWorkerRegistration | undefined,
  reloading = false,
  switched = false,
  accepted = false
let ready: boolean | undefined
const worker = 'serviceWorker' in navigator ? navigator.serviceWorker : undefined
let inform: (s: string) => void = () => {}
export const cacheState = () =>
  ready === true
    ? t('Siap offline', 'Offline ready')
    : ready === false
      ? t('Perlu koneksi', 'Connection required')
      : t('Mengunduh…', 'Downloading…')
export const updatePending = () => switched || !!reg?.waiting
export function renderAppStatus() {
  const installLabel =
    installed() || accepted
      ? ''
      : prompt
        ? t('Pasang game', 'Install game')
        : safari && /Safari/.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS/.test(navigator.userAgent)
          ? t('Tambah ke layar utama', 'Add to Home Screen')
          : ''
  for (const n of document.querySelectorAll<HTMLElement>('[data-app]')) {
    n.innerHTML =
      (updatePending()
        ? '<button data-do="update" class="primary">' + t('Perbarui game', 'Update game') + '</button>'
        : '') + (installLabel ? '<button data-do="install">' + installLabel + '</button>' : '')
  }
  const status = document.getElementById('connection')
  if (status) status.textContent = import.meta.env.PROD ? ' · ' + cacheState() : ''
}
export async function installGame() {
  const request = prompt
  if (!request) return false
  prompt = undefined
  renderAppStatus()
  try {
    await request.prompt()
    accepted = (await request.userChoice).outcome === 'accepted'
  } catch {
    inform(t('Gagal memasang', 'Installation unavailable'))
  }
  renderAppStatus()
  return true
}
window.addEventListener('beforeinstallprompt', (e) => {
  if (import.meta.env.DEV) return
  e.preventDefault()
  prompt = e as InstallEvent
  renderAppStatus()
})
window.addEventListener('appinstalled', () => {
  accepted = true
  prompt = undefined
  renderAppStatus()
})
standalone.addEventListener?.('change', renderAppStatus)

export function activate() {
  if (switched) return location.reload()
  if (!reg?.waiting || reloading) return
  reloading = true
  reg.waiting.postMessage('activate')
  window.setTimeout(() => {
    reloading = false
    renderAppStatus()
  }, 8000)
}
function check() {
  const active = reg?.active
  if (!active) return
  const pipe = new MessageChannel()
  const timer = window.setTimeout(() => {
    pipe.port1.close()
    ready = false
    renderAppStatus()
  }, 6000)
  pipe.port1.onmessage = (e) => {
    clearTimeout(timer)
    pipe.port1.close()
    ready = !!e.data.ready
    renderAppStatus()
  }
  active.postMessage('status', [pipe.port2])
}
export async function registerApp(notify: typeof inform) {
  inform = notify
  if (import.meta.env.DEV) return
  if (!worker) {
    ready = false
    renderAppStatus()
    return
  }
  try {
    let controlled = !!worker.controller
    worker.addEventListener('controllerchange', () => {
      if (reloading) return location.reload()
      if (controlled) {
        switched = true
        inform(t('Versi baru tersedia di menu jeda', 'Update available in the pause menu'))
      }
      controlled = true
      renderAppStatus()
      check()
    })
    reg = await worker.register('./sw.js', { scope: './', updateViaCache: 'none' })
    function track() {
      const pending = reg?.installing
      pending?.addEventListener('statechange', () => {
        if (pending.state === 'installed' && worker?.controller)
          inform(t('Pembaruan tersedia di menu jeda', 'Update available in the pause menu'))
        if (pending.state === 'redundant' && !reg?.active) ready = false
        renderAppStatus()
      })
    }
    reg.addEventListener('updatefound', track)
    track()
    renderAppStatus()
    window.addEventListener('online', () => {
      void reg?.update().catch(() => {})
      check()
    })
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) check()
    })
    window.setInterval(
      () => {
        if (!document.hidden && navigator.onLine) void reg?.update().catch(() => {})
      },
      30 * 60 * 1000,
    )
    await worker.ready
    check()
  } catch {
    ready = false
    renderAppStatus()
  }
}
