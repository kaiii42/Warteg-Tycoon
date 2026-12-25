// Render the game's vector emblem at each launcher size.
import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'
const bowl = await readFile('public/bowl.svg', 'utf8')
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' })
try {
  const page = await browser.newPage()
  for (const [name, size] of [
    ['apple-touch-icon', 180],
    ['icon-192', 192],
    ['icon-512', 512],
    ['maskable-512', 512],
  ]) {
    const png = await page.evaluate(
      async ({ bowl, size, mask }) => {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = size
        const c = canvas.getContext('2d')
        c.scale(size / 512, size / 512)
        c.fillStyle = '#124839'
        c.fillRect(0, 0, 512, 512)
        c.translate(256, 256)
        if (mask) c.scale(0.82, 0.82)
        c.fillStyle = '#ffca30'
        c.beginPath()
        c.arc(0, 0, 224, 0, Math.PI * 2)
        c.fill()
        c.strokeStyle = '#fff4d3'
        c.lineWidth = 8
        c.stroke()
        c.lineCap = 'round'
        for (const x of [-46, 0, 46]) {
          c.beginPath()
          c.moveTo(x, -91)
          c.bezierCurveTo(x + 28, -116, x - 24, -130, x, -161)
          c.lineWidth = 14
          c.stroke()
        }
        const image = new Image()
        image.src =
          'data:image/svg+xml,' +
          encodeURIComponent(bowl.replace('<svg ', '<svg width="800" height="496" '))
        await image.decode()
        c.drawImage(image, -217, -104, 434, 269)
        return canvas.toDataURL().split(',')[1]
      },
      { bowl, size, mask: name.startsWith('maskable') },
    )
    await writeFile('public/' + name + '.png', Buffer.from(png, 'base64'))
  }
} finally {
  await browser.close()
}
