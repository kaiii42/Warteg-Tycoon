import assert from 'node:assert/strict'
export async function loop(page, snap, mobile = false) {
  const cdp = mobile ? await page.context().newCDPSession(page) : null
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const slide = async (x, y, dx, dy) => {
    await send('touchStart', { x, y })
    await send('touchMove', { x: x + dx, y: y + dy })
    await send('touchEnd')
  }
  const tap = async (btn) => {
    const rect = await btn.evaluate((el) => {
      el.scrollIntoView({ block: 'center', behavior: 'instant' })
      const r = el.getBoundingClientRect()
      return [r.x + r.width / 2, r.y + r.height / 2]
    })
    assert.ok(rect[0] && rect[1], 'hidden ' + (await btn.getAttribute('data-do')))
    await page.touchscreen.tap(...rect)
  }
  await page.clock.runFor(48)
  const tick = async (ms) => {
    while (ms > 0) {
      const slice = Math.min(ms, 200)
      await page.clock.fastForward(slice)
      ms -= slice
    }
  }
  const key = async (k) => {
    if (!mobile) return page.keyboard.press(k)
    if (k.startsWith('Arrow')) {
      const dir = k === 'ArrowRight' ? 1 : -1
      return slide(dir > 0 ? 388 : 797, 172, (dir * Math.PI) / 0.016, 0)
    }
    const selector = { e: 'use', Tab: 'inventory', j: 'journal', p: 'quick-dashboard', Escape: 'pause' }[
      k
    ]
    assert.ok(selector, k)
    await tap(page.locator('[data-do="' + selector + '"]').first())
  }
  const walk = async (k, ms) => {
    if (mobile) {
      const r = await page.locator('#stick').boundingBox()
      const x = r.x + r.width / 2,
        y = r.y + r.height / 2
      const [dx, dy] = { a: [-1, 0], d: [1, 0], s: [0, 1], w: [0, -1] }[k]
      await send('touchStart', { x, y })
      await send('touchMove', { x: x + dx * 43, y: y + dy * 43 })
      await tick(ms)
      await send('touchEnd')
    } else {
      await page.keyboard.down(k)
      await tick(ms)
      await page.keyboard.up(k)
    }
    await tick(450)
  }
  const click = async (id) => {
    const btn = page.locator('[data-do="' + id + '"]').last()
    assert.ok(
      await btn.count(),
      id + ' missing: ' + (await page.locator('body').innerText()).slice(-360),
    )
    assert.ok(await btn.isEnabled(), id + ' disabled')
    if (mobile) {
      const area = page.locator('[data-gesture]')
      if (id === 'perform' && (await area.count())) {
        await area.evaluate((el) => el.scrollIntoView({ block: 'center' }))
        const r = await area.boundingBox()
        const type = await area.getAttribute('data-gesture')
        await slide(
          r.x + r.width / 2,
          r.y + r.height / 2,
          type === 'flip' ? 0 : 36,
          type === 'flip' ? -28 : 0,
        )
      } else await tap(btn)
    } else await btn.evaluate((b) => b.click())
    await tick(50)
  }
  const open = async (title) => {
    await tick(80)
    await key('e')
    const text = await page.locator('body').innerText()
    assert.equal(
      await page
        .locator('h2')
        .allTextContents()
        .then((a) => a[0]),
      title,
      text,
    )
  }
  const turn = async (n = 2) => {
    for (let i = 0; i < n; i++) await key('ArrowRight')
    await tick(80)
  }
  const perform = async (n) => {
    for (let i = 0; i < n; i++) {
      await tick(420)
      await click('perform')
    }
  }
  const guided = process.argv.includes('guided')
  const phase = async (n) => {
    await tick(100)
    assert.match(
      await page.locator('#chapter').innerText(),
      new RegExp('^' + n + '/10'),
      await page.locator('body').innerText(),
    )
  }
  await click('career')
  assert.match(await page.locator('.story').innerText(), /Rp5.000.000/)
  await page.locator('.story .letter summary').evaluate((b) => b.click())
  assert.match(await page.locator('.story .letter').innerText(), /Untuk cucuku tersayang/)
  await page.locator('.story .letter summary').evaluate((b) => b.click())
  await click(guided ? 'begin' : 'skip')
  if (guided) {
    await phase(1)
    await walk('w', 650)
    await key('ArrowLeft')
    await turn(1)
    await open('Penanak nasi')
    await click('back')
    await phase(2)
    await walk('d', 1333)
    await open('Lemari stok')
    await click('back')
    await walk('a', 1333)
    await walk('s', 1700)
    await turn()
    await open('Etalase')
    await click('back')
    await walk('a', 834)
    await key('ArrowLeft')
    await open('Meja 1')
    await click('back')
    await key('ArrowLeft')
    await phase(3)
    await key('Tab')
    await click('book')
    await click('back')
    await phase(4)
    await key('j')
    await tick(100)
    await snap('journal')
    await click('back')
    await walk('s', 2570)
  } else {
    await walk('d', 834)
    await walk('s', 3650)
  }
  await walk('a', 1234)
  await walk('s', 4100)
  await turn()
  await key('e')
  await tick(500)
  await walk('w', 1050)
  await snap('market-interior')
  await open('Pasar Melati')
  assert.match(await page.locator('.panel').innerText(), /Bu Sari/)
  await click('more-rice')
  await click('more-chicken')
  await click('buy')
  assert.equal(await page.locator('#cash').innerText(), 'Rp4.966.000')
  await turn()
  await walk('w', 1200)
  await key('e')
  await tick(500)
  await walk('w', 2540)
  await walk('d', 1234)
  await walk('w', 3650)
  await walk('a', 834)
  await key('Tab')
  assert.match(await page.locator('.panel').innerText(), /1800 g/)
  await click('back')
  if (guided) await phase(5)
  console.log('Walked to market, bought ingredients and returned')
  await walk('w', 650)
  await walk('d', 1333)
  await open('Lemari stok')
  if (mobile) {
    await click('take-nasi')
    await click('secondary')
    await open('Lemari stok')
  }
  await click('take-nasi')
  await walk('a', 1533)
  await open('Bak cuci')
  await perform(3)
  await walk('d', 233)
  await open('Penanak nasi')
  await click('perform')
  await tick(5300)
  await click('perform')
  await walk('s', 1700)
  await turn()
  await open('Etalase')
  await click('deposit')
  await turn()
  await walk('w', 1850)
  await walk('d', 1350)
  await open('Lemari stok')
  await click('take-ayam')
  await walk('a', 933)
  await open('Meja potong')
  await tick(80)
  await snap('prep')
  await perform(4)
  await walk('d', 417)
  await open('Kompor')
  await click('perform')
  await tick(3000)
  await snap('fry')
  await tick(500)
  await click('perform')
  await tick(2950)
  await click('perform')
  await walk('a', 867)
  await walk('s', 1700)
  await turn()
  await open('Etalase')
  await click('deposit')
  if (guided) {
    await phase(6)
    await key('p')
    await click('prices')
    await click('dashboard')
    await click('toggle')
    await click('back')
    await phase(7)
    await tick(4800)
  }
  await open('Etalase')
  await click('plate-nasi')
  await click('plate-ayam')
  await click('back')
  await snap('meal')
  assert.match(await page.locator('#held').innerText(), /Nasi Putih ×1 \+ Ayam Goreng ×1/)
  console.log('Cooked rice, fried chicken, filled trays and assembled a plate')
  await walk('a', 434)
  await tick(4600)
  await open('Kasir')
  await click('serve')
  await click('pay')
  assert.equal(await page.locator('#cash').innerText(), 'Rp4.983.000')
  if (guided) await phase(8)
  await key('ArrowLeft')
  await tick(6900)
  await snap('customer')
  await tick(5300)
  await walk('w', 433)
  await open('Meja 1')
  await click('clear-0')
  await key('ArrowLeft')
  await walk('w', 1650)
  await walk('a', 1050)
  await open('Bak cuci')
  await click('wash')
  if (guided) await phase(9)
  await key('p')
  assert.match(await page.locator('.panel').innerText(), /-17.000/)
  if (guided) {
    await click('toggle')
    await click('back')
    await phase(10)
    await key('p')
    await click('back')
    await tick(4900)
    await key('p')
    await click('sleep')
    await click('next')
    await page.locator('#journal').waitFor({ timeout: 4000 })
    assert.match(await page.locator('#journal').innerText(), /Target karier/)
    await click('back')
    await tick(150)
    console.log('All ten guided missions complete')
  } else await click('back')
  await key('Escape')
  await click('quit')
  await page.locator('[data-do="continue"]').waitFor()
  await page.reload()
  await page.locator('#splash').waitFor({ state: 'detached' })
  await page.locator('[data-do="continue"]').waitFor()
  await click('continue')
  if (guided) {
    assert.match(await page.locator('#time').innerText(), /Hari 2/)
    assert.match(await page.locator('#chapter').textContent(), /Target karier/)
  }
  assert.equal(await page.locator('#cash').innerText(), 'Rp4.983.000')
  await key('Tab')
  assert.match(await page.locator('.panel').innerText(), /1400 g/)
  console.log('Served, paid, cleaned, washed, verified accounts and reloaded')
}
