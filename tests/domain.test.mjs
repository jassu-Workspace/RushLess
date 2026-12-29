import test from 'node:test'
import assert from 'node:assert/strict'
import { roll, summary } from '../src/domain.ts'
test('VIIT admission and suffix rules', () => {
  for (const y of [24, 25, 26])
    for (const kind of [1, 5])
      assert.equal(roll(' ' + y + 'l3' + kind + 'aabcd '), y + 'L3' + kind + 'AABCD')
  for (const bad of ['24L31B1901', '23L31A1901', '25L32A0000', '26L31A000', '26L31A0a0a'])
    assert.equal(roll(bad), null)
})
test('split amounts stay in paise and separate outlets', () => {
  assert.deepEqual(
    summary([
      { outlet: 'Food Bite', qty: 1, price: 10000 },
      { outlet: 'Annapurna', qty: 2, price: 3000 },
    ]),
    { total: 16000, count: 3, parts: { 'Food Bite': 10000, Annapurna: 6000 } },
  )
})
test('ready alerts only fire on transition to ready', async () => {
  const { newlyReady } = await import('../src/domain.ts')
  assert.deepEqual(newlyReady([{id:'a',state:'Preparing'}], [{id:'a',state:'Ready'}]), ['a'])
  assert.deepEqual(newlyReady([{id:'a',state:'Ready'}], [{id:'a',state:'Ready'}]), [])
  assert.deepEqual(newlyReady([], [{id:'a',state:'Ready'}]), [])
})
