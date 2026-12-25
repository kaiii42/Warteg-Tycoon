import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const paths = readdirSync('dist', { recursive: true })
  .map((p) => p.replaceAll('\\', '/'))
  .filter(
    (p) =>
      /^((assets|licenses)\/)?[\w.-]+\.(html|css|js|woff2?|svg|png|webmanifest|glb|ogg|wav|txt)$/.test(
        p,
      ) && p !== 'sw.js',
  )
  .sort()
const pageTitle = readFileSync('dist/index.html', 'utf8').match(/<title>([^<]+)<\/title>/)[1]
const { name } = JSON.parse(readFileSync('dist/manifest.webmanifest', 'utf8'))
const worker = readFileSync('scripts/worker.js', 'utf8')
  .replace('__PAGE_TITLE__', pageTitle)
  .replace('__GAME_TITLE__', name)
const hash = createHash('sha256').update(worker)
const assets = paths.map((path) => {
  const data = readFileSync('dist/' + path)
  hash.update(path).update(data)
  return [path, 'sha256-' + createHash('sha256').update(data).digest('base64')]
})
const version = hash.digest('hex').slice(0, 20)
writeFileSync(
  'dist/sw.js',
  worker.replace("'BUILD_ID'", JSON.stringify(version)).replace("'ASSET_LIST'", JSON.stringify(assets)),
)
console.log('Offline pack', version, paths.length, 'files')
