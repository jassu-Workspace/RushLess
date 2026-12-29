import { startDemo } from '../local/server.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const web = await chromium.launch({ executablePath: process.env.CHROME_PATH })
const stop = await startDemo(true)
const errors = []
const url = 'http://127.0.0.1:4181'
const by = (page, name) => page.getByRole('button', { name, exact: true }).first()
const click = async (page, name) => by(page, name).click({ timeout: 4300 })
const snap = async (page, name) => {
  await page.waitForTimeout(300)
  return page.screenshot({ path: '.local/screens/' + name + '.png' })
}
const open = async (width, role) => {
  const p = await web.newPage({ viewport: { width, height: 844 }, reducedMotion: 'reduce' })
  p.on('pageerror', (err) => {
    errors.push(err.message)
    console.error(err.message)
  })
  p.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(msg.text())
      console.error(msg.text().slice(0, 120))
    }
  })
  await p.route('**/*', (route) =>
    route.request().url().startsWith(url) || !route.request().url().startsWith('http')
      ? route.continue()
      : route.abort(),
  )
  await p.goto(url)
  await by(p, 'Try the demo').waitFor({ timeout: 8000 })
  await snap(p, 'landing' + width)
  if (role) {
    await click(p, 'Try the demo')
    await click(p, role)
    await p.waitForTimeout(550)
    await snap(p, role)
  }
  return p
}
try {
  const s = await open(390, 'Student')
  const c = await open(1440, 'Annapurna · Counter')
  const k = await open(390, 'Annapurna · Kitchen')
  await click(s, 'Add Puri')
  await click(s, 'Add one Puri')
  await click(s, 'View cart')
  await snap(s, 'cart')
  await click(s, 'Place order · ₹60')
  await s.getByText('Pay by 10:15 AM').waitFor({ timeout: 4000 })
  await snap(s, 'ticket')
  // Supply the rendered student's QR through a simulated camera stream.
  const qr = await s.locator('svg[width="150"]').first().screenshot()
  await c.context().grantPermissions(['camera'])
  await c.evaluate(async (data) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + data
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 480
    const ctx = canvas.getContext('2d')
    navigator.mediaDevices.getUserMedia = async () => {
      const stream = canvas.captureStream(10)
      const paint = () => {
        if (!stream.active) return
        ctx.fillStyle = 'white'
        ctx.fillRect(0, 0, 480, 480)
        ctx.drawImage(img, 70, 70, 340, 340)
        requestAnimationFrame(paint)
      }
      paint()
      return stream
    }
  }, qr.toString('base64'))
  await click(c, 'Refresh')
  await click(c, 'Scan ticket')
  await c.waitForFunction(() => document.querySelector('input')?.value?.length === 36, null, {
    timeout: 8000,
  })
  console.log('PASS: student ticket scanned from a simulated camera')
  await click(c, 'Cash')
  await click(c, 'Confirm Cash')
  await c.getByText('Paid 08:30').waitFor({ timeout: 4000 })
  await click(k, 'Refresh')
  await k
    .getByRole('button', { name: /Start preparing/ })
    .first()
    .waitFor({ timeout: 4000 })
  await snap(k, 'paid')
  for (const label of ['Start preparing', 'Mark ready', 'Call token', 'Confirm collection']) {
    await k
      .getByRole('button', { name: new RegExp(label) })
      .first()
      .click({ timeout: 4000 })
  }
  await k.waitForTimeout(400)
  await click(s, 'Refresh')
  await click(s, 'History')
  await s.getByText('₹60 · Cash').first().waitFor({ timeout: 4000 })
  await snap(s, 'history')
  await click(c, 'Reports')
  await click(c, '7 days')
  await snap(c, 'reports')
  const r = await open(320)
  await r.keyboard.press('Tab')
  assert.ok(await r.evaluate(() => document.activeElement?.getAttribute('role') === 'button'))
  await click(r, 'Register')
  const roll = '26L35A' + String(Math.floor(Math.random() * 10000)).padStart(4, '0')
  const password = crypto.randomUUID()
  await r.getByLabel('VIIT roll number').fill(roll)
  await r.getByLabel('Password', { exact: true }).fill(password)
  await click(r, 'Register')
  await click(r, 'Account')
  await r.getByText(roll, { exact: true }).waitFor({ timeout: 3000 })
  await click(r, 'Sign out')
  await click(r, 'Sign in')
  await r.getByLabel('Roll number or staff email').fill(roll)
  await r.getByLabel('Password', { exact: true }).fill(password)
  await click(r, 'Sign in')
  await click(r, 'Demo clock')
  await click(r, '12:05 PM')
  await click(r, 'Lunch')
  await click(r, 'Add Meals')
  await click(r, 'Add Chicken fried rice')
  await click(r, 'View cart')
  await r.getByText(/Two counters, two payments/).waitFor({ timeout: 4000 })
  await snap(r, 'split')
  await click(r, 'Place order · ₹170')
  await r.getByText('Pay by 12:30 PM').nth(1).waitFor({ timeout: 4000 })
  const fc = await open(440, 'Food Bite · Counter')
  await fc.getByLabel('Find a token').fill('002')
  await click(fc, 'UPI')
  await click(fc, 'Confirm UPI')
  await fc.getByText('Paid 12:05').waitFor({ timeout: 4000 })
  await click(fc, 'Stock')
  await by(fc, 'Edit').click()
  await fc
    .getByLabel(/Total plates today/)
    .first()
    .fill('94')
  await click(fc, 'Save changes')
  await fc.getByText('94 of 94 plates left').first().waitFor({ timeout: 4000 })
  await click(r, 'Refresh')
  await r.getByText('Paid · In queue').waitFor({ timeout: 4000 })
  await click(r, 'Cancel order')
  await click(r, 'Yes, cancel')
  await r.getByText('Cancelled', { exact: true }).waitFor({ timeout: 4000 })
  await snap(r, 'upi')
  console.log(
    'PASS: keyboard focus, registration, login, split tickets, UPI, search, stock and cancellation',
  )
  assert.deepEqual(errors, [])
  console.log('PASS: 3 sessions, puri checkout, cash, kitchen, receipt, reports')
} catch (e) {
  for (const p of web.contexts().flatMap((c) => c.pages()))
    console.log((await p.locator('body').innerText()).slice(0, 440))
  throw e
} finally {
  await web.close()
  await stop()
}
