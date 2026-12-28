import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, realpathSync } from 'node:fs'
import { join, dirname } from 'node:path'
export async function verifyPwa(url, upgrade) {
  const errors = []
  mkdirSync('test-results', { recursive: true })
  const parent = realpathSync('test-results')
  const profile = mkdtempSync(join(parent, 'test-chrome-'))
  const launch = () =>
    chromium.launchPersistentContext(profile, {
      headless: true,
      channel: process.env.BROWSER_CHANNEL || 'chrome',
      args: ['--enable-unsafe-swiftshader'],
      viewport: { width: 915, height: 412 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    })
  let context = await launch()
  try {
    let page
    const wait = (fn) => page.waitForFunction(fn, null, { timeout: 30000 })
    const btn = (id) => page.locator('[data-do="' + id + '"]').last()
    const tap = async (id) => {
      await btn(id).tap({ timeout: 14000 })
    }
    async function open() {
      page = await context.newPage()
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('response', (res) => {
        if (res.status() >= 400) errors.push([res.status(), res.url()])
      })
      await page.addInitScript(() => {
        if (!localStorage.getItem('warteg.prefs'))
          localStorage.setItem('warteg.prefs', JSON.stringify({ lang: 'id' }))
      })
      await page.goto(url)
      await page.locator('#splash').waitFor({ state: 'detached' })
      await wait(() => document.querySelector('#connection')?.textContent.includes('Siap offline'))
      const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)
      assert.equal(scope, url)
      const files = await page.evaluate(async () => {
        const cache = (await caches.keys()).find((key) =>
          key.startsWith('warteg:' + location.href + ':'),
        )
        const keys = await (await caches.open(cache)).keys()
        return keys.map((r) => r.url)
      })
      assert.ok(files.length >= 10 && files.every((f) => f.startsWith(url)))
      assert.ok(files.some((f) => f.endsWith('manifest.webmanifest')))
      console.log(scope, files.length, 'offline assets')
    }
    await open()
    const cdp = await context.newCDPSession(page)
    await cdp.send('Page.enable')
    const manifest = await cdp.send('Page.getAppManifest')
    assert.equal(manifest.url, url + 'manifest.webmanifest')
    assert.equal(manifest.errors.length, 0)
    const data = JSON.parse(manifest.data)
    assert.equal(data.name, 'WARTEG TYCOON')
    assert.match(data.description, /Made by Developer Jae/)
    assert.equal(await page.title(), 'WARTEG TYCOON | Made by Developer Jae')
    assert.equal(new URL(data.start_url, manifest.url).href, url)
    const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors')
    console.log('Manifest and Chromium installability', installabilityErrors)
    assert.deepEqual(installabilityErrors, [])
    await page.screenshot({ path: 'test-results/production-title.jpg' })
    await tap('career')
    await tap('begin')
    await tap('pause')
    await tap('quit')
    await tap('settings')
    await tap('transfers')
    const [download] = await Promise.all([page.waitForEvent('download'), tap('export-0')])
    const json = readFileSync(await download.path(), 'utf8')
    const career = JSON.parse(json)
    assert.equal(career.slot, 'career')
    async function load(text) {
      const [chooser] = await Promise.all([page.waitForEvent('filechooser'), tap('import')])
      await chooser.setFiles({
        name: 'progress.json',
        mimeType: 'application/json',
        buffer: Buffer.from(text),
      })
    }
    await load('{"version":999}')
    await page.getByText('Berkas tidak valid atau terlalu besar').waitFor()
    assert.equal(await btn('restore').count(), 0)
    await load(JSON.stringify({ ...career, day: 3 }))
    await tap('restore')
    await btn('continue').waitFor({ state: 'visible' })
    await tap('continue')
    assert.match(await page.locator('#time').innerText(), /Hari 3/)
    await tap('pause')
    if (upgrade) {
      const initial = await page.evaluate(() => caches.keys())
      await tap('back')
      upgrade('upgrade')
      await page.evaluate(async () => {
        await (await navigator.serviceWorker.ready).update()
      })
      await wait(async () => !!(await navigator.serviceWorker.ready).waiting)
      assert.equal(await page.locator('.playing').count(), 1)
      await tap('pause')
      await tap('update')
      await Promise.all([page.waitForEvent('load'), tap('restart')])
      await wait(() => document.querySelector('#connection')?.textContent.includes('Siap offline'))
      assert.notDeepEqual(await page.evaluate(() => caches.keys()), initial)
      await tap('continue')
      assert.match(await page.locator('#time').innerText(), /Hari 3/)
      await tap('pause')
      console.log('Deferred worker update and save-before-reload passed')
    }
    await tap('quit')
    await btn('continue').waitFor()
    await context.close()
    upgrade?.('disconnect')
    context = await launch()
    await context.setOffline(true)
    await open()
    assert.match(await page.locator('.version').innerText(), /© 2026 Jae/)
    await tap('credits')
    assert.match(await page.locator('.credits').innerText(), /Created & Developed by Jae/)
    const notices = await page
      .locator('.credits a')
      .evaluateAll((links) => Promise.all(links.map(async (link) => (await fetch(link.href)).ok)))
    assert.deepEqual(notices, [true, true, true])
    await tap('back')
    await tap('settings')
    await tap('transfers')
    await tap('recover-0')
    await tap('restore')
    await btn('continue').waitFor()
    await tap('continue')
    assert.match(await page.locator('#time').innerText(), /Hari 3/)
    await tap('quick-map')
    await tap('back')
    await tap('pause')
    await tap('quit')
    await btn('continue').waitFor()
    await page.reload()
    await tap('continue')
    assert.match(await page.locator('#time').innerText(), /Hari 3/)
    assert.deepEqual(errors, [])
    console.log(
      'Export, invalid import, confirmed import, recovery, offline browser restart, save and reload passed',
    )
    if (upgrade) {
      const missing = await page.evaluate(async () => {
        const key = (await caches.keys()).find((k) => k.startsWith('warteg:' + location.href + ':'))
        const cache = await caches.open(key)
        await cache.delete(new URL('index.html', location.href))
        const response = await fetch(location.href)
        return [response.status, await response.text()]
      })
      assert.equal(missing[0], 503)
      assert.match(missing[1], /Connect to finish downloading/)
      upgrade('reconnect')
      await context.setOffline(false)
      await page.waitForFunction(async () => {
        const key = (await caches.keys()).find((k) => k.startsWith('warteg:' + location.href + ':'))
        return !!(await (await caches.open(key)).match(new URL('index.html', location.href)))
      })
      await page.reload()
      await btn('continue').waitFor()
      await wait(() => document.querySelector('#connection')?.textContent.includes('Siap offline'))
      const unexpected = errors.filter((e) =>
        Array.isArray(e) ? e[0] !== 503 || e[1] !== url : !e.includes('503'),
      )
      assert.deepEqual(unexpected, [])
      errors.length = 0
      console.log('Missing offline shell gave expected 503. Reconnect repair passed')
    }
  } finally {
    console.log({ errors })
    await context.close()
    if (dirname(realpathSync(profile)) === parent && realpathSync(profile) === profile)
      rmSync(profile, { recursive: true, force: true, maxRetries: 3 })
  }
}
if (process.argv.includes('--live')) await verifyPwa(process.env.GAME_URL)
