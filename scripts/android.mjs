// Offline preparation only. Never reads a signing key or Play Console credentials.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const read = (f) => JSON.parse(readFileSync(f, 'utf8'))
const { version, homepage } = read('package.json'),
  web = read('dist/manifest.webmanifest')
const release = read('android/release.json'),
  url = new URL(homepage)
assert.equal(url.protocol, 'https:')
assert.equal(web.orientation, release.orientation)
assert.ok(Number.isInteger(release.appVersionCode) && release.appVersionCode > 0)
const asset = (name) => new URL(name, url).href
for (const icon of web.icons) {
  const path = new URL(icon.src, url)
  assert.equal(path.origin, url.origin)
  assert.ok(path.pathname.startsWith(url.pathname))
  const image = readFileSync('dist/' + path.pathname.slice(url.pathname.length))
  assert.equal(image.toString('ascii', 1, 4), 'PNG')
  assert.equal(image.readUInt32BE(16) + 'x' + image.readUInt32BE(20), icon.sizes)
}
const icon = (purpose) =>
  asset(web.icons.find((i) => i.sizes === '512x512' && (i.purpose ?? 'any') === purpose).src)
const twa = {
  ...release,
  host: url.host,
  name: web.name,
  launcherName: web.short_name,
  appVersion: version,
  startUrl: new URL(web.start_url, url).pathname,
  fullScopeUrl: asset(web.scope),
  webManifestUrl: asset('manifest.webmanifest'),
  themeColor: web.theme_color,
  navigationColor: web.theme_color,
  backgroundColor: web.background_color,
  iconUrl: icon('any'),
  maskableIconUrl: icon('maskable'),
}
assert.equal(twa.startUrl, url.pathname)
assert.ok(twa.name && twa.launcherName)
mkdirSync('android/generated', { recursive: true })
writeFileSync('android/generated/twa-manifest.json', JSON.stringify(twa, null, 2))
console.log(
  'Prepared unsigned TWA configuration',
  twa.packageId,
  twa.appVersion,
  twa.appVersionCode,
  twa.fullScopeUrl,
)
