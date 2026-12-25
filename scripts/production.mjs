import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
const mime = {
  '.html': 'text/html',
  '.txt': 'text/plain',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
}
const base = process.env.VITE_BASE || '/Warteg-Tycoon/'
let revision = 0,
  unavailable = false
const server = createServer(async (req, res) => {
  if (unavailable) {
    res.destroy()
    return
  }
  const filename = req.url?.startsWith(base) ? req.url.slice(base.length) : undefined
  const path =
    filename === ''
      ? 'index.html'
      : filename && /^(?:(?:assets|licenses)\/)?[\w.-]+$/.test(filename)
        ? filename
        : undefined
  if (path && mime[extname(path)]) {
    try {
      const data = await readFile(new URL('../dist/' + path, import.meta.url))
      res.writeHead(200, { 'Content-Type': mime[extname(path)] })
      res.end(
        path === 'sw.js' && revision
          ? data
              .toString()
              .replace("const version = '", "const version = 'update-")
              .replace('const version = "', 'const version = "update-')
          : data,
      )
      return
    } catch {}
  }
  res.writeHead(404)
  res.end()
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
process.env.GAME_URL = 'http://127.0.0.1:' + server.address().port + base
if (!process.argv.includes('sizes')) process.argv.push('loop')
try {
  if (process.argv.includes('branding')) await import('./branding.mjs')
  else if (process.argv.includes('pwa')) {
    const { verifyPwa } = await import('./pwa.mjs')
    await verifyPwa(process.env.GAME_URL, (action) => {
      if (action === 'upgrade') revision++
      else unavailable = action === 'disconnect'
    })
  } else await import('./play.mjs')
} finally {
  server.close()
}
