import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const paths = readdirSync('dist', { recursive: true })
  .map((p) => p.replaceAll('\\', '/'))
  .filter(
    (p) =>
      /^(assets\/)?[\w.-]+\.(html|css|js|woff2?|svg|png|webmanifest|glb|ogg|wav)$/.test(p) &&
      p !== 'sw.js',
  )
  .sort()
const worker = readFileSync('scripts/worker.js', 'utf8')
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
