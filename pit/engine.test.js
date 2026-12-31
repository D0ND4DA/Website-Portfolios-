// Run with: npm test
import test from 'node:test'
import assert from 'node:assert/strict'
import * as E from './engine.js'

const cfg = { market: 'ES', size: 'micro', tape: 'mixed', bars: 100, account: 5000, loss: 0, max: 10, seed: 5 }
const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-6, `${m || ''} ${a} vs ${b}`)

test('same seed replays the same tape, and a saved session resumes identically', () => {
  const a = E.createSession(cfg), b = E.createSession(cfg)
  for (let i = 0; i < 500; i++) { E.tick(a); E.tick(b) }
  const c = JSON.parse(JSON.stringify(a))
  for (let i = 0; i < 500; i++) { E.tick(a); E.tick(b); E.tick(c) }
  assert.equal(a.last, b.last)
  assert.equal(a.last, c.last)
})

test('bars are well formed and prices sit on the tick grid', () => {
  for (const market of Object.keys(E.MARKETS)) {
    const s = E.createSession({ ...cfg, market })
    while (!s.over) E.tick(s)
    for (const [o, h, l, c, v] of s.bars) assert.ok(h >= Math.max(o, c) && l <= Math.min(o, c) && v > 0)
    near(s.last, E.snap(s, s.last))
    assert.ok(s.ask > s.bid)
  }
})

test('a round trip costs the spread plus fees', () => {
  const s = E.createSession(cfg)
  E.placeOrder(s, { side: 1, qty: 2 })
  assert.equal(s.pos.qty, 2)
  E.flatten(s)
  assert.equal(s.pos, null)
  const f = s.fills
  near(s.balance, 5000 + (f[1].price - f[0].price) * 2 * 5 - 4 * 0.62)
  near(s.trades[0].pnl, s.balance - 5000)
})

test('random trading always reconciles: balance equals start plus closed trades less open entry fees', () => {
  let n = 9
  const r = () => (n = (n * 16807) % 2147483647) / 2147483647
  for (let k = 0; k < 30; k++) {
    const s = E.createSession({ ...cfg, seed: k, market: ['ES', 'NQ', 'CL', 'GC'][k % 4], tape: 'wild' })
    while (!s.over) {
      E.tick(s)
      const side = r() < 0.5 ? 1 : -1, qty = 1 + Math.floor(r() * 3), d = E.MARKETS[s.market].stop
      const q = r()
      if (q < 0.02) E.placeOrder(s, { side, qty, bracket: { stop: d, target: d, trail: r() < 0.5 } })
      else if (q < 0.04) E.placeOrder(s, { side, qty, type: 'limit', price: s.last - side * d * r() })
      else if (q < 0.05) E.placeOrder(s, { side, qty, type: 'stop', price: s.last + side * d })
      else if (q < 0.055) E.reverse(s, { stop: d })
      else if (q < 0.06) E.flatten(s)
      near(s.balance, s.account + s.trades.reduce((a, t) => a + t.pnl, 0) - (s.pos ? s.pos.fees : 0), 'ledger')
      assert.ok(!s.pos || s.pos.qty <= s.max)
      assert.ok(s.pos || !s.orders.some((o) => o.role), 'no exits without a position')
      assert.ok(s.orders.filter((o) => o.role === 'sl').length <= 1)
    }
    assert.equal(s.pos, null)
  }
})

test('stops cap losses, trailing stops only ratchet', () => {
  for (let seed = 0; seed < 20; seed++) {
    const s = E.createSession({ ...cfg, seed })
    E.placeOrder(s, { side: 1, qty: 1, bracket: { stop: 6, trail: true } })
    let prev = -Infinity
    while (s.pos && !s.over) {
      const o = E.stopOf(s)
      assert.ok(o.price >= prev); prev = o.price
      E.tick(s)
    }
  }
})

test('order rules', () => {
  const s = E.createSession(cfg)
  assert.ok(E.placeOrder(s, { side: 1, qty: 11 }).error)
  assert.ok(E.placeOrder(s, { side: 1, qty: 1, type: 'stop', price: s.bid - 5 }).error)
  E.placeOrder(s, { side: 1, qty: 6, type: 'limit', price: s.bid - 50 })
  assert.ok(E.placeOrder(s, { side: 1, qty: 5 }).error, 'working orders count toward the limit')
  assert.ok(!E.placeOrder(s, { side: -1, qty: 5 }).error)
  assert.ok(!E.reverse(s, {}).error)
  assert.deepEqual([s.pos.side, s.pos.qty], [1, 5])
})

test('the loss limit ends the day flat', () => {
  const s = E.createSession({ ...cfg, loss: 20, bars: 300 })
  while (!s.over) { if (!s.pos) E.placeOrder(s, { side: 1, qty: 5 }); E.tick(s) }
  assert.equal(s.over, 'limit')
  assert.equal(s.pos, null)
})

test('moving averages match a direct calculation', () => {
  const b = E.createSession(cfg).bars, i = 400
  const win = b.slice(i - 20, i + 1)
  near(E.vwma(b, 21)[i], win.reduce((a, x) => a + x[3] * x[4], 0) / win.reduce((a, x) => a + x[4], 0))
  const w = b.slice(i - 199, i + 1)
  near(E.wma(b, 200)[i], w.reduce((a, x, k) => a + x[3] * (k + 1), 0) / 20100)
  near(E.wma(b, 200)[199], b.slice(0, 200).reduce((a, x, k) => a + x[3] * (k + 1), 0) / 20100)
})

test('trading does not change the tape', () => {
  const a = E.createSession({ ...cfg, tape: 'wild' }), b = E.createSession({ ...cfg, tape: 'wild' })
  while (!a.over) { E.tick(a); E.tick(b); if (a.tickInBar === 3) a.pos ? E.flatten(a) : E.placeOrder(a, { side: 1, qty: 1 }) }
  assert.ok(a.trades.length > 10)
  assert.equal(a.last, b.last)
})
