const scope = self.registration.scope
const prefix = 'warteg:' + scope + ':'
const version = 'BUILD_ID'
const assets = 'ASSET_LIST'
const cacheName = prefix + version
const urls = assets.map(([path]) => new URL(path, scope).href)
let downloading
function download(cache) {
  downloading ??= cache
    .addAll(
      urls.map(
        (url, i) => new Request(url, { cache: 'reload', redirect: 'error', integrity: assets[i][1] }),
      ),
    )
    .finally(() => {
      downloading = undefined
    })
  return downloading
}
async function complete(cache) {
  const keys = new Set((await cache.keys()).map((r) => r.url))
  return urls.every((url) => keys.has(url))
}
const required = new Set(urls)
const shell = scope + 'index.html'

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      // addAll commits the release as one batch. Bypass the browser's HTTP cache during upgrades.
      await download(cache)
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim()
      for (const key of await caches.keys())
        if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key)
    })(),
  )
})
self.addEventListener('message', (event) => {
  if (event.data === 'activate') event.waitUntil(self.skipWaiting())
  if (event.data === 'status' || event.data === 'repair')
    event.waitUntil(
      (async () => {
        let ready = false
        try {
          const cache = await caches.open(cacheName)
          ready = await complete(cache)
          if (!ready && event.data === 'repair') {
            await download(cache)
            ready = await complete(cache)
          }
        } catch {
          /* Keep the existing release intact if the network or quota fails. */
        }
        event.ports[0]?.postMessage({ version, ready })
      })(),
    )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(scope)) return
  const path = new URL(req.url)
  path.search = ''
  const url = path.href === scope ? shell : path.href
  if (!required.has(url)) return
  event.respondWith(
    (async () => {
      try {
        const cache = await caches.open(cacheName)
        const hit = await cache.match(url)
        if (hit) return hit
        // Integrity checks prevent partial repair from another release.
        await download(cache)
        const repaired = await cache.match(url)
        if (repaired) return repaired
      } catch {}
      return new Response(
        '<meta name="viewport" content="width=device-width"><title>__PAGE_TITLE__</title><body style="background:#124839;color:#fff4d3;font:20px system-ui;padding:10%"><h1>__GAME_TITLE__</h1>Sambungkan ke internet untuk mengunduh game. Connect to finish downloading the game.<p><a style="color:#ffca30" href="./">Coba lagi · Retry</a>',
        { status: 503, headers: { 'content-type': 'text/html;charset=utf-8' } },
      )
    })(),
  )
})
