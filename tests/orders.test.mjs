import assert from 'node:assert/strict'
import { openDB } from '../local/postgres.mjs'
async function exercise() {
  const db = await openDB().catch((e) => {
    throw e ?? new Error('Postgres failed to start')
  })
  try {
    const [a, b, c, k, f] = db.users
    const call = db.rpc
    const snap = (user) => call(user, 'read')
    const cart = (id, price, slot = 600, request = crypto.randomUUID()) => ({
      day: db.day,
      slot,
      request,
      lines: [{ id, price, qty: 1 }],
    })
    assert.equal((await snap(a)).menu.length, 23)
    const full = await snap(a)
    const domain = await db.pool.query('select public.rush_student_domain() as name')
    assert.equal(domain.rows[0].name, 'students.rushless.invalid')
    const canRead = await db.pool.query(
      "select has_function_privilege('anon','public.rush_student_domain()','EXECUTE') as ok",
    )
    assert.equal(canRead.rows[0].ok, true)
    const outsider = crypto.randomUUID()
    await db.pool.query("insert into auth.users values($1,'26l31a0000@other.example')", [outsider])
    await assert.rejects(snap(outsider), /No campus account/)
    await db.pool.query(
      "update auth.users set email='26l31a0000@students.rushless.invalid',email_confirmed_at=null where id=$1",
      [outsider],
    )
    await assert.rejects(snap(outsider), /No campus account/)
    await assert.rejects(call(a, 'stock', { id: 1, role: 'counter', supply: 50, rev: 0 }))
    await assert.rejects(call(a, 'clock', { minute: 300 }))
    assert.equal(full.role, 'student')
    assert.equal(full.roll, '26L31A9900')
    assert.equal((await snap(c)).roll, null)
    assert.deepEqual(full.reports, [])
    assert.deepEqual(
      full.menu.map((d) => d.prices),
      [
        { 2: 3000 },
        { 4: 2000, 5: 2500, 6: 3000 },
        { 1: 2500 },
        { 3: 2000, 4: 2500, 5: 3000 },
        { 3: 2000, 4: 2500, 5: 3000 },
        { 1: 3000 },
        { 1: 3000 },
        { 3: 2500, 4: 3000 },
        ...[70, 70, 80, 100, 160, 180, 220, 60, 120, 120, 40, 50, 50, 60, 70].map((n) => ({
          1: n * 100,
        })),
      ],
    )
    assert.deepEqual(
      ['Tiffins', 'Lunch', 'Snacks'].map((s) => full.menu.filter((d) => d.service === s).length),
      [8, 7, 8],
    )
    assert.equal(full.menu.filter((d) => d.outlet === 'Annapurna').length, 9)
    for (const minute of [
      449, 450, 490, 491, 596, 640, 641, 699, 700, 730, 731, 780, 781, 840, 841, 870, 1030, 1031,
    ]) {
      await db.clock(minute)
      const slots = (await snap(a)).slots
      for (const [service, slot, start, end] of [
        ['Tiffins', 495, 450, 490],
        ['Tiffins', 600, 450, 595],
        ['Tiffins', 0, 480, 640],
        ['Lunch', 735, 700, 730],
        ['Lunch', 785, 700, 780],
        ['Lunch', 0, 735, 840],
        ['Snacks', 870, 840, 869],
        ['Snacks', 0, 870, 1030],
      ]) {
        assert.equal(
          slots.some((o) => o.service === service && o.slot === slot),
          minute >= start && minute <= end,
        )
      }
      if (minute === 840) assert.equal(slots.find((o) => o.service === 'Lunch').deadline, 845)
    }
    await db.clock(510)
    await assert.rejects(call(c, 'stock', { id: 8, supply: 8, rev: 0 }))
    await assert.rejects(call(f, 'stock', { id: 1, supply: 8, rev: 0 }))
    await assert.rejects(call(k, 'stock', { id: 1, supply: 8, rev: 0 }))
    await assert.rejects(call(c, 'stock', { id: 1, supply: -1, rev: 0 }))
    await call(c, 'stock', { id: 1, supply: 5, rev: 0 })
    await assert.rejects(call(c, 'stock', { id: 1, supply: 8, rev: 0 }))
    await assert.rejects(call(a, 'book', cart(1, 3000)))
    await assert.rejects(call(a, 'book', { ...cart(0, 3000), day: '2000-01-01' }))
    await assert.rejects(call(a, 'book', { ...cart(0, 3000), lines: [{ id: 0, price: 3000, qty: -1 }] }))
    const privileges = await db.pool.query(
      "select has_schema_privilege('authenticated','rush','USAGE') as private, has_function_privilege('anon','public.rush(text,jsonb)','EXECUTE') as anon,has_table_privilege('authenticated','public.rush_updates','UPDATE') as signal",
    )
    assert.deepEqual(privileges.rows[0], { private: false, anon: false, signal: false })
    console.log('PASS: access controls, 23 dishes, eight pickup choices, invalid orders and stale stock')
    await assert.rejects(call(a, 'stock', { id: 0, supply: 9, rev: 0 }))
    await call(c, 'stock', { id: 0, supply: 1, rev: 0 })
    const attempt = cart(0, 3000)
    const pair = await Promise.allSettled([call(a, 'book', attempt), call(b, 'book', cart(0, 3000))])
    assert.equal(pair.filter((x) => x.status === 'fulfilled').length, 1)
    const win = pair[0].status === 'fulfilled' ? a : b
    const ticket = (await snap(win)).orders[0]
    assert.equal(ticket.token, 1)
    assert.equal((await snap(f)).orders.length, 0)
    if (win === a) await call(a, 'book', attempt)
    assert.equal((await snap(c)).orders.length, 1)
    await assert.rejects(call(f, 'pay', { id: ticket.id, method: 'Cash' }))
    await call(win, 'cancel', { id: ticket.id })
    await assert.rejects(call(win, 'cancel', { id: ticket.id }))
    assert.equal((await snap(a)).menu[0].left, 1)
    await assert.rejects(call(a, 'book', cart(0, 1)))
    await assert.rejects(call(a, 'book', cart(0, 3000, 495)))
    const immediate = cart(1, 2500, 0)
    await Promise.all([call(a, 'book', immediate), call(a, 'book', immediate)])
    assert.equal((await snap(a)).menu[1].left, 0)
    await assert.rejects(call(c, 'stock', { id: 1, supply: 4, rev: 1 }))
    const idli = (await snap(a)).orders.find((o) => o.slot === 0)
    await assert.rejects(call(b, 'cancel', { id: idli.id }))
    await assert.rejects(call(k, 'advance', { id: idli.id, step: 'Preparing' }))
    await db.pool.query("update demo_clock set moment=$1::date+time '08:45'", [db.day])
    const [payment] = await Promise.allSettled([
      call(c, 'pay', { id: idli.id, method: 'UPI' }),
      db.pool.query('select rush.maintenance()'),
    ])
    assert.equal(payment.status, 'rejected')
    assert.equal((await snap(a)).menu[1].left, 5)
    console.log('PASS: last serving, idempotent retry, payment versus expiry, and release')
    await call(a, 'book', cart(0, 3000))
    await db.clock(616)
    assert.equal((await snap(a)).menu[0].left, 1)
    await db.clock(732)
    const lunch = cart(8, 7000, 785)
    lunch.lines.push({ id: 11, price: 10000, qty: 1 })
    await call(a, 'book', lunch)
    await call(a, 'book', lunch)
    const orders = (await snap(a)).orders.filter((o) => o.service === 'Lunch')
    assert.deepEqual(orders.map((o) => o.token).sort(), [1, 2])
    const m = orders.find((o) => o.outlet === 'Annapurna')
    await call(b, 'book', cart(8, 7000, 785))
    const other = (await snap(b)).orders.find((o) => o.service === 'Lunch')
    const pay = (o) => call(c, 'pay', { id: o.id, method: 'UPI' })
    await pay(other)
    await pay(m)
    await assert.rejects(pay(m))
    assert.equal((await snap(k)).orders[0].id, other.id)
    await assert.rejects(call(k, 'advance', { id: m.id, step: 'Preparing' }))
    await assert.rejects(call(k, 'advance', { id: other.id, step: 'Ready' }))
    await assert.rejects(call(a, 'cancel', { id: m.id }))
    const invalid = cart(8, 7000, 785)
    invalid.lines.push({ id: 9, price: 1, qty: 1 })
    const before = (await snap(b)).menu[8].left
    await assert.rejects(call(b, 'book', invalid))
    assert.equal((await snap(b)).menu[8].left, before)
    const concurrent = await Promise.all([
      call(a, 'book', cart(8, 7000, 785)),
      call(b, 'book', cart(9, 7000, 785)),
    ])
    const ids = concurrent.flatMap((s) =>
      s.orders.filter((o) => o.service === 'Lunch').map((o) => o.token),
    )
    assert.deepEqual(ids.sort(), [1, 2, 3, 4, 5])
    // A paid no-show must not prevent another student collecting after both were called.
    const first = await call(b, 'book', cart(10, 8000, 785))
    const second = await call(a, 'book', cart(10, 8000, 785))
    const pairBite = [first, second].map((s) => s.orders.find((o) => o.lines[0].id === 10))
    for (const o of pairBite) await call(f, 'pay', { id: o.id, method: 'Cash' })
    const advance = (o, step) => call(db.users[5], 'advance', { id: o.id, step })
    await assert.rejects(advance(pairBite[1], 'Preparing'))
    for (const o of pairBite) for (const step of ['Preparing', 'Ready', 'Called']) await advance(o, step)
    await advance(pairBite[1], 'Completed')
    for (const step of ['Preparing', 'Ready', 'Called', 'Completed'])
      await call(k, 'advance', { id: other.id, step })
    await assert.rejects(call(k, 'advance', { id: other.id, step: 'Completed' }))
    await db.clock(870)
    await call(b, 'book', cart(15, 6000, 0))
    const snack = (await snap(b)).orders.find((o) => o.service === 'Snacks')
    assert.equal(snack.token, 1)
    await db.pool.query('update rush.orders set token=998 where id=$1', [snack.id])
    await call(a, 'book', cart(16, 12000, 0))
    await assert.rejects(call(b, 'book', cart(15, 6000, 0)), /No more tokens/)
    console.log(
      'PASS: lunch split, shared sequence race, payment FIFO, duplicate rejection, resets and token cap',
    )
    await db.clock(1320)
    await db.clock(1321)
    assert.equal((await snap(a)).orders.length, 0)
    assert.equal((await snap(a)).history.length, 1)
    assert.equal((await snap(a)).history[0].outlet, 'Food Bite')
    const h = (await snap(b)).history
    assert.equal(h.length, 1)
    assert.ok(!('token' in h[0]))
    const report = (await snap(c)).reports[0]
    assert.equal(report.revenue, 14000)
    assert.equal(report.missed, 1)
    assert.deepEqual(report.demand, { Meals: 2 })
    assert.equal(report.cash, 0)
    assert.equal(report.collected, 1)
    await db.clock(1440 + 510)
    const tomorrow = await snap(c)
    assert.ok(tomorrow.menu.every((d) => d.left === 0))
    assert.equal(tomorrow.reports[0].revenue, 0)
    assert.equal(tomorrow.reports[1].revenue, 14000)
    assert.equal((await snap(b)).history.length, 1)
    console.log('PASS: close twice, revenue, missed pickup, history, weekly totals and stock reset')
  } finally {
    await db.stop()
  }
}
exercise().then(
  () => console.log('PASS: transaction tests'),
  (err) => {
    console.error(err)
    process.exit(1)
  },
)
