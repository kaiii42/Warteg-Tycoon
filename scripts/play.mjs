import { chromium } from 'playwright'
import { loop } from './loop.mjs'
import { touchSmoke } from './touch.mjs'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const folder = 'test-results'
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({
  headless: true,
  channel: process.env.BROWSER_CHANNEL || 'chrome',
  args: ['--enable-unsafe-swiftshader', '--disable-background-timer-throttling'],
})
const mobile = process.argv.includes('mobile')
const page = await browser.newPage(
  mobile
    ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
    : { viewport: { width: 1366, height: 768 } },
)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const button = (id) => page.locator('[data-do="' + id + '"]')
const click = (id) => button(id).click({ timeout: 12000 })
const snap = async (name) => {
  await page.waitForTimeout(350)
  await page.screenshot({ path: folder + '/' + (mobile ? 'touch-' : '') + name + '.jpg', quality: 90 })
}
const key = (k) => page.keyboard.press(k)
const move = async (k, time) => {
  await page.keyboard.down(k)
  await page.waitForTimeout(time)
  await page.keyboard.up(k)
  await page.waitForTimeout(400)
}
try {
  const full = process.argv.includes('loop')
  if (full) {
    await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') })
    await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'))
  }
  await page.addInitScript(() => {
    if (!localStorage.getItem('warteg.prefs'))
      localStorage.setItem('warteg.prefs', JSON.stringify({ lang: 'id' }))
  })
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:5173/')
  await button('career').waitFor({ timeout: 25000 })
  await page.locator('#splash').waitFor({ state: 'detached' })
  await snap('title')
  if (process.argv.includes('trainer') && mobile) {
    const tap = (id) => button(id).tap({ timeout: 12000 })
    await page.setViewportSize({ width: 360, height: 640 })
    const unavailable = async () => {
      assert.equal(await button('trainer').count(), 0)
      await key('F10')
      assert.equal(await page.locator('#trainer').count(), 0)
      assert.equal(
        await page.evaluate(() =>
          performance.getEntriesByType('resource').some((r) => r.name.includes('/devtools/trainer')),
        ),
        false,
      )
    }
    await unavailable()
    await snap('mobile-title')
    await tap('career')
    await unavailable()
    await tap('skip')
    await unavailable()
    await page.setViewportSize({ width: 844, height: 390 })
    await tap('pause')
    await unavailable()
    await snap('mobile-pause')
    await tap('settings')
    await page.locator('#touch').selectOption('off')
    await tap('apply')
    await key('Escape')
    await unavailable()
    await key('Escape')
    assert.equal(await page.locator('#cash').innerText(), 'Rp5.000.000')
    console.log(
      'Mobile title, intro, gameplay and pause exclude the trainer, including with keyboard input',
    )
  } else if (process.argv.includes('sizes')) {
    for (const [width, height] of [
      [1920, 1080],
      [1366, 768],
      [1280, 720],
      [1024, 768],
      [844, 390],
      [390, 844],
      [360, 640],
      [360, 800],
      [412, 915],
      [915, 412],
    ]) {
      await page.setViewportSize({ width, height })
      await snap('menu-' + width)
      for (const rect of await page
        .locator('button,.logo')
        .evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect().toJSON()))) {
        assert.ok(
          rect.left >= 0 && rect.top >= 0 && rect.right <= width + 1 && rect.bottom <= height + 1,
          JSON.stringify({ width, rect }),
        )
      }
    }
    await click('settings')
    await page.locator('#touch').selectOption('on')
    await click('apply')
    await click('career')
    await snap('intro-mobile')
    await click('begin')
    for (const [width, height] of [
      [360, 640],
      [360, 800],
      [412, 915],
      [915, 412],
      [390, 844],
      [844, 390],
      [1024, 768],
    ]) {
      await page.setViewportSize({ width, height })
      await snap('hud-' + width)
      assert.ok(await page.locator('#stick').isVisible())
      const overlaps = await page.locator('.playing').evaluate((root) => {
        const items = [
          ...root.querySelectorAll('.top button,.thumbs button,.tracker,.hud,#stick,.tip,.rotate'),
        ]
          .map((node) => node.getBoundingClientRect())
          .filter((r) => r.width)
        return items.some(
          (a, i) =>
            a.x < 0 ||
            a.y < 0 ||
            a.right > innerWidth + 1 ||
            a.bottom > innerHeight + 1 ||
            items
              .slice(i + 1)
              .some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top),
        )
      })
      assert.equal(overlaps, false, 'Overlapping controls at ' + width + 'x' + height)
    }
    await click('inventory')
    await click('book')
    await snap('recipes')
    console.log('Viewport bounds and touch HUD passed')
    await touchSmoke(browser, page.url(), errors)
  } else {
    if (full) await loop(page, snap, mobile)
    else {
      if (process.argv.includes('trainer')) {
        await key('F10')
        await button('dev-exit').waitFor()
        await key('F10')
        assert.match(await page.locator('#time').innerText(), /DEV/)
        await key('Escape')
        await click('trainer')
        await click('dev-exit')
        await click('trainer')
        await click('dev-add')
        await click('dev-exit')
        assert.equal(await button('continue').count(), 0)
      }
      await click('career')
      await snap('intro')
      if (process.argv.includes('trainer')) {
        await key('F10')
        await click('dev-exit')
        assert.ok(await button('skip').isVisible())
      }
      await click('skip')
      await snap('kitchen')
      if (process.argv.includes('review')) {
        await move('w', 800)
        await key('F9')
        await page.waitForTimeout(1100)
        console.log(await page.locator('pre').innerText())
        await key('v')
        await snap('third')
      } else if (process.argv.includes('keys')) {
        await key('h')
        await click('controls')
        await click('bind-use')
        await key('f')
        await click('back')
        await move('w', 900)
        assert.match(await page.locator('#prompt').innerText(), /F/)
        await key('e')
        assert.equal(await page.locator('.backdrop').count(), 0)
        await key('f')
        await page.locator('h2').waitFor()
        assert.equal(await page.locator('#prompt').isVisible(), false)
        await click('back')
        await key('ArrowLeft')
        await key('ArrowLeft')
        assert.equal(await page.locator('#prompt').isVisible(), false)
        await key('Escape')
        await click('settings')
        await page.locator('#mode').selectOption('wide')
        await page.locator('#lang').selectOption('en')
        await click('apply')
        await key('h')
        await click('controls')
        assert.equal(await button('bind-use').innerText(), 'F')
        await click('defaults')
        assert.equal(await button('bind-use').innerText(), 'E')
        console.log('Help, key reassignment, interaction clearing and English camera settings passed')
      } else if (process.argv.includes('trainer')) {
        await key('Escape')
        await key('F10')
        await page.locator('#trainer').waitFor()
        await snap('trainer')
        await page.locator('#trainer summary').first().click()
        await page.locator('#metrics').filter({ hasText: 'triangles' }).waitFor()
        await page.locator('#find-command').fill('rupiah')
        assert.equal(await page.locator('#trainer label:visible').count(), 1)
        await page.locator('#find-command').fill('')
        await click('dev-add')
        for (const [index, vendor] of [
          'Pak Budi',
          'Pak Rahmat',
          'Bu Ratna',
          'Bu Sari',
          'Pak Hendra',
          'Pak Joko',
          'Pak Agus',
        ].entries()) {
          await page.locator('#dev-warp').fill(String(index + 1))
          await click('dev-warp')
          await key('F10')
          await page.waitForTimeout(220)
          await key('e')
          assert.ok((await page.locator('.panel').innerText()).includes(vendor), vendor)
          if (index === 4) await snap('equipment')
          if (index === 5) {
            await snap('renovation')
            assert.equal(await button('renovate-2').isEnabled(), false)
          }
          await key('Escape')
          await key('F10')
        }
        await click('dev-sky-storm')
        await click('dev-time3')
        await click('dev-freeze')
        await page.locator('#dev-preview').fill('4')
        await click('dev-preview')
        await page.locator('#dev-crowd').fill('7')
        await click('dev-crowd')
        await key('F10')
        await page.waitForTimeout(500)
        assert.match(await page.locator('#time').innerText(), /22\.30/)
        await snap('trainer-storm')
        await key('F10')
        await click('dev-dismiss')
        await click('dev-reset')
        await click('dev-resume')
        await click('dev-sky-sun')
        await click('dev-time5')
        await click('dev-meal')
        await key('F10')
        await page.waitForTimeout(350)
        assert.equal(await page.locator('#cash').innerText(), 'Rp6.000.000')
        assert.match(await page.locator('#held').innerText(), /Nasi Putih ×1 \+ Ayam Goreng ×1/)
        for (let i = 0; i < 5; i++) {
          await key('v')
          await page.waitForTimeout(90)
          assert.match(await page.locator('#held').innerText(), /Nasi Putih ×1 \+ Ayam Goreng ×1/)
        }
        await key('F10')
        await click('dev-exit')
        assert.equal(await page.locator('#cash').innerText(), 'Rp5.000.000')
        await key('F10')
        await click('dev-add')
        await key('F10')
        await key('Escape')
        await click('settings')
        await page.locator('#touch').selectOption('on')
        await click('apply')
        assert.equal(await page.locator('#cash').innerText(), 'Rp5.000.000')
        assert.ok(await page.locator('#stick').isVisible())
        await key('Escape')
        assert.equal(await button('trainer').count(), 0)
        await key('F10')
        assert.equal(await page.locator('#trainer').count(), 0)
        await click('settings')
        await page.locator('#touch').selectOption('auto')
        await click('apply')
        await key('Escape')
        await click('trainer')
        await click('dev-exit')
        await key('m')
        await snap('map')
        await key('Escape')
        await key('p')
        await click('sleep')
        await click('next')
        await page.waitForTimeout(350)
        assert.match(await page.locator('#time').innerText(), /Hari 2/)
        console.log('Trainer isolation, map and new day passed')
      } else {
        await move('w', 1200)
        await key('e')
        await page.getByRole('dialog').waitFor({ timeout: 5000 })
        assert.match(await page.locator('h2').innerText(), /Penanak nasi/)
        await click('back')
        for (let i = 0; i < 5; i++) await key('v')
        await key('Escape')
        await click('quit')
        await button('continue').waitFor()
        await page.reload()
        await click('continue')
        await key('e')
        await page.getByRole('dialog').waitFor()
        assert.match(await page.locator('h2').innerText(), /Penanak nasi/)
        console.log('Navigation, station interaction, camera cycle, save and reload passed')
      }
    }
  }
  assert.deepEqual(errors, [])
} finally {
  console.log({ errors })
  await browser.close()
}
