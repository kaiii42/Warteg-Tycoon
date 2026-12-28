import { readdirSync, readFileSync } from 'node:fs'
const files = readdirSync('dist/assets')
for (const path of readdirSync('dist', { recursive: true })) {
  if (/\.map$|\.save$|^\.env|devtools|trainer|diagnostics|\.ts$|credentials/i.test(path))
    throw Error('Unexpected file ' + path)
}
for (const f of files.filter((f) => f.endsWith('.js'))) {
  if (
    /WARTEG \/ DIAGNOSTICS|Trainer · F10|trainerCommands|Force thunderstorm|Spawn occupation|Regenerate ambient|Resume dynamic weather|Set restaurant tier|Refill all suppliers|Force small, large|WARTEG DEV|dev-layout-|Mobile and Performance|Force household activity|Spawn residents|Reset Business Journey|Filter commands|127\.0\.0\.1|localhost/.test(
      readFileSync('dist/assets/' + f, 'utf8'),
    )
  )
    throw Error('Developer code in production')
}
console.log('Production developer-code check passed')
