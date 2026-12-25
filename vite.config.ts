import { defineConfig } from 'vite'
import { brand } from './src/brand'
import { logo } from './src/ui/art'
import manifest from './src/manifest.json'

const fileName = 'manifest.webmanifest'
const source = JSON.stringify({
  ...manifest,
  name: brand.title,
  short_name: brand.shortName,
  description: brand.description,
})
const fields = {
  ...brand,
  developerMark: brand.credit.replace(' Developer ', '\nDeveloper ').toUpperCase(),
  startupLogo: logo('intro-'),
}
export default defineConfig({
  base: process.env.VITE_BASE || './',
  plugins: [
    {
      name: 'game-identity',
      transformIndexHtml(html) {
        return html.replace(/{{(\w+)}}/g, (_, key: keyof typeof fields) => String(fields[key]))
      },
      configureServer(server) {
        server.middlewares.use('/' + fileName, (_req, res) => {
          res.setHeader('Content-Type', 'application/manifest+json')
          res.end(source)
        })
      },
      generateBundle() {
        this.emitFile({ type: 'asset', fileName, source })
      },
    },
  ],
  build: { rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
})
