import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdirSync, readFileSync } from 'node:fs'
const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
const url = process.env.GAME_URL || 'http://127.0.0.1:5173/'
const title = 'WARTEG TYCOON | Made by Developer Jae'
mkdirSync('test-results', { recursive: true })
const launch = {
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
}
const browser = await chromium.launch(launch)
const errors = []
async function inspect(page, layout) {
  const phone = layout !== 'desktop'
  const snap = (name) => page.screenshot({ path: 'test-results/' + name + '.jpg', quality: 90 })
  const button = (id) => page.locator('[data-do="' + id + '"]').last()
  const press = (id) => (phone ? button(id).tap() : button(id).click())
  page.on('pageerror', (e) => errors.push(e.message))
  if (layout !== 'standalone') await page.goto(url, { waitUntil: 'commit' })
  await page.locator('#ui:not([inert])').waitFor()
  await button('career').waitFor()
  assert.equal(await page.title(), title)
  for (const key of ['[property="og:title"]', '[name="twitter:title"]'])
    assert.equal(await page.locator(key).getAttribute('content'), title)
  assert.equal(await page.locator('.logo textPath').textContent(), 'Small Kitchen, Big Dreams.')
  assert.match(await page.locator('.version').innerText(), /Made by Developer Jae/)
  assert.ok((await page.locator('.version').innerText()).includes('v' + version + ' · © 2026 Jae'))
  if (layout === 'standalone') {
    assert.ok(await page.evaluate(() => matchMedia('(display-mode: standalone)').matches))
    assert.equal(await button('install').count(), 0)
  }
  await snap('menu-' + layout)
  assert.equal(await page.locator('html').getAttribute('lang'), 'en')
  await press('rate')
  assert.equal(await button('store-review').count(), 0)
  await press('star-2')
  await page.locator('textarea').fill('A test note')
  await snap('feedback-' + layout)
  const download = page.waitForEvent('download')
  await press('download-notes')
  const file = await download
  const note = JSON.parse(readFileSync(await file.path(), 'utf8'))
  assert.equal(note.rating, '2 / 5')
  assert.equal(note.notes, 'A test note')
  await press('later')
  await press('settings')
  await press('rate')
  await press('back')
  await press('about')
  await press('rate')
  await press('back')
  await press('language')
  await page.reload()
  await page.locator('#ui:not([inert])').waitFor()
  await button('career').waitFor()
  assert.equal(await page.locator('html').getAttribute('lang'), 'id')
  await press('language')
  assert.equal(await button('career').innerText(), 'New Game')
  await press('about')
  assert.match(await page.locator('.credits').innerText(), /Made by Developer Jae/)
  await press('credits')
  const section = page.locator('.credits')
  assert.match(await section.innerText(), /Created & Developed by Jae/)
  assert.match(await section.innerText(), /Made with Three.js & TypeScript./)
  await snap('credits-' + layout)
  await press('back')
  await press('career')
  await snap('intro-' + layout)
  await press('begin')
  assert.equal(await page.getByText('Made by Developer Jae').count(), 0)
  await press('pause')
  await press('language')
  assert.equal(await page.locator('html').getAttribute('lang'), 'id')
  await press('language')
  await press('journal')
  assert.match(await page.locator('.panel').innerText(), /Business Journey/)
  assert.equal(await page.locator('.panel').evaluate((p) => p.scrollWidth <= p.clientWidth), true)
  await press('back')
  await press('pause')
  await press('credits')
  await page.locator('summary').click()
  assert.equal(await page.locator('.panel').evaluate((p) => p.scrollWidth <= p.clientWidth), true)
  await press('back')
  await button('save').waitFor()
  console.log(layout, 'menu, about, credits, introduction, HUD and pause passed')
}
try {
  const desktop = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  await desktop.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const splash = document.getElementById('splash')
      if (splash && !window.splashStart) window.splashStart = performance.now()
      if (!splash && window.splashStart) {
        window.splashDuration = performance.now() - window.splashStart
        observer.disconnect()
      }
    })
    observer.observe(document, { childList: true, subtree: true })
  })
  await inspect(desktop, 'desktop')
  const duration = await desktop.evaluate(() => window.splashDuration)
  assert.ok(duration >= 1900 && duration <= 3000, String(duration))
  await desktop.goto(url, { waitUntil: 'commit' })
  await desktop.locator('#splash').waitFor()
  assert.equal(await desktop.locator('#splash > span').textContent(), 'MADE BY\nDEVELOPER JAE')
  await desktop.waitForFunction(() => {
    const span = document.querySelector('#splash > span')
    return span && getComputedStyle(span).whiteSpace === 'pre'
  })
  assert.equal(
    await desktop.locator('#splash > span').evaluate((el) => getComputedStyle(el).whiteSpace),
    'pre',
  )
  await desktop.keyboard.press('Space')
  assert.equal(await desktop.locator('#splash').count(), 0)
  await desktop.emulateMedia({ reducedMotion: 'reduce' })
  await desktop.reload({ waitUntil: 'domcontentloaded' })
  assert.equal(await desktop.locator('#splash').count(), 0)
  await desktop.close()
  const phone = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  })
  await phone.goto(url, { waitUntil: 'commit' })
  await phone.locator('#splash').waitFor()
  await phone.touchscreen.tap(195, 420)
  assert.equal(await phone.locator('#splash').count(), 0)
  console.log(Math.round(duration) + ' ms splash, keyboard, touch skip and reduced motion passed')
  await inspect(phone, 'phone')
} finally {
  await browser.close()
}
const app = await chromium.launchPersistentContext('', {
  ...launch,
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  args: [...launch.args, '--app=' + url],
})
try {
  const page = app.pages()[0]
  await page.waitForURL(url)
  await inspect(page, 'standalone')
  assert.deepEqual(errors, [])
} finally {
  await app.close()
}
