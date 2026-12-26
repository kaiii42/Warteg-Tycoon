import assert from 'node:assert/strict'
export async function touchSmoke(browser, url, errors) {
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const tap = (id) =>
    page
      .locator('[data-do="' + id + '"]')
      .first()
      .tap({ timeout: 12000 })
  await page.goto(url)
  await page.locator('[data-do="career"]').first().waitFor()
  await page.locator('#splash').waitFor({ state: 'detached' })
  await tap('career')
  await tap('begin')
  const stick = await page.locator('#stick').boundingBox()
  assert.ok(stick)
  const protocol = await page.context().newCDPSession(page)
  const x = stick.x + stick.width / 2,
    y = stick.y + stick.height / 2
  const send = (type, touchPoints) => protocol.send('Input.dispatchTouchEvent', { type, touchPoints })
  await send('touchStart', [{ x, y }])
  await send('touchMove', [{ x, y: y - 38 }])
  await page.locator('#prompt').filter({ hasText: 'Penanak nasi' }).waitFor({ timeout: 8000 })
  await send('touchEnd', [])
  await tap('use')
  assert.equal(await page.locator('h2').textContent(), 'Penanak nasi')
  await tap('back')
  await page.setViewportSize({ width: 844, height: 390 })
  await tap('quick-map')
  await tap('back')
  await tap('quick-dashboard')
  await tap('back')
  await tap('fold')
  assert.equal(await page.locator('#goal').isVisible(), false)
  await tap('fold')
  await tap('sprint')
  assert.equal(await page.locator('[data-do="sprint"]').getAttribute('aria-pressed'), 'true')
  const pad = await page.locator('#stick').boundingBox()
  const center = { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2, id: 1 }
  const look = { x: 478, y: 174, id: 2 }
  await send('touchStart', [center, look])
  await send('touchMove', [
    { ...center, x: center.x + 38 },
    { ...look, x: 564 },
  ])
  await page.waitForTimeout(400)
  assert.match(await page.locator('#stick i').getAttribute('style'), /translate/)
  await send('touchCancel', [])
  assert.equal(await page.locator('#stick i').evaluate((node) => node.style.transform), '')
  await page.waitForTimeout(450)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await page.getByRole('dialog').waitFor()
  const position = async () =>
    page.evaluate(
      () =>
        new Promise((resolve) => {
          const request = indexedDB.open('warteg-tycoon')
          request.onsuccess = () => {
            const read = request.result.transaction('saves').objectStore('saves').get('career')
            read.onsuccess = () => {
              resolve(read.result?.player)
              request.result.close()
            }
          }
        }),
    )
  await page.waitForTimeout(350)
  const after = await position()
  assert.ok(Math.abs(after.yaw) > 0.4 && Math.abs(after.x) > 0.1, JSON.stringify(after))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await tap('back')
  await page.waitForTimeout(450)
  await tap('view')
  await tap('inventory')
  assert.match(await page.locator('.panel').innerText(), /800 g/)
  await tap('back')
  await tap('pause')
  await tap('save')
  await page.getByText('Tersimpan').waitFor({ timeout: 5000 })
  const saved = await position()
  assert.equal(saved.x, after.x)
  assert.equal(saved.z, after.z)
  await page.close()
  console.log(
    'Emulated touch, simultaneous stick/look, cancellation, rotation, suspension, map, dashboard, camera, inventory and save passed',
  )
}
