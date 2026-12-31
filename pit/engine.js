// Market simulator and matching engine. No DOM in here, and the whole session
// lives in one plain-JSON object, so it can be saved, resumed and unit tested.

export const TICKS_PER_BAR = 20
export const HISTORY_BARS = 600

const news = (up, down, noise) => ({ up, down, noise })

// Prices are simulated. Tick sizes and point values match the real contracts;
// margins and fees are game values.
export const MARKETS = {
  ES: {
    name: 'S&P 500', tick: 0.25, start: 6820, sd: 2.2, ladder: 0.5, stop: 8, target: 16,
    micro: { sym: 'MES', pv: 5, margin: 150, fee: 0.62 },
    full: { sym: 'ES', pv: 50, margin: 1500, fee: 2.25 },
    news: news(
      ['Retail sales come in hot, stocks bid', 'Pension desks seen buying the close early', 'Jobless claims fall more than expected'],
      ['Regional bank cuts guidance, stocks slip', 'Large seller working in the futures', 'Factory orders miss badly'],
      ['Traders debate where to get lunch', 'Volume runs light ahead of the holiday']),
  },
  NQ: {
    name: 'Nasdaq 100', tick: 0.25, start: 25100, sd: 12, ladder: 2, stop: 40, target: 80,
    micro: { sym: 'MNQ', pv: 2, margin: 250, fee: 0.62 },
    full: { sym: 'NQ', pv: 20, margin: 2500, fee: 2.25 },
    news: news(
      ['Chipmaker raises its forecast, tech rips', 'Cloud spending beats estimates', 'Short covering reported across software'],
      ['Export limits floated for AI chips', 'Megacap phone maker cuts orders', 'Tech fund said to be selling size'],
      ['Analyst repeats old price target', 'Conference keynote runs long, tape shrugs']),
  },
  CL: {
    name: 'Crude oil', tick: 0.01, start: 64.2, sd: 0.06, ladder: 0.01, stop: 0.2, target: 0.4,
    micro: { sym: 'MCL', pv: 100, margin: 120, fee: 0.62 },
    full: { sym: 'CL', pv: 1000, margin: 1200, fee: 2.25 },
    news: news(
      ['Pipeline outage takes supply offline', 'Producers hint at a deeper cut', 'Tanker delays reported in the strait'],
      ['Refinery shuts a unit, crude backs up', 'Producer group may raise output', 'Mild weather trims demand outlook'],
      ['Rig count little changed', 'Oil minister declines to comment']),
  },
  GC: {
    name: 'Gold', tick: 0.1, start: 4215, sd: 1.7, ladder: 0.3, stop: 6, target: 12,
    micro: { sym: 'MGC', pv: 10, margin: 200, fee: 0.62 },
    full: { sym: 'GC', pv: 100, margin: 2000, fee: 2.25 },
    news: news(
      ['Central bank adds to gold reserves', 'Dollar drops to session low', 'Haven buying picks up'],
      ['Real yields push higher, gold heavy', 'Dollar jumps on strong data', 'Large fund trims its gold stake'],
      ['Jewelry demand steady', 'Vault report shows no change']),
  },
}

// Regime weights: how likely each kind of tape is when the market changes mood.
export const TAPES = {
  mixed: { name: 'Mixed', w: { up: 3, down: 3, range: 3, chop: 1 }, vol: 1 },
  trend: { name: 'Trending', w: { up: 5, down: 5, range: 1, chop: 0 }, vol: 1 },
  bull: { name: 'Buyers in charge', w: { up: 6, down: 0.6, range: 2, chop: 0 }, vol: 0.9 },
  bear: { name: 'Sellers in charge', w: { up: 0.6, down: 6, range: 2, chop: 0 }, vol: 1 },
  range: { name: 'Range-bound', w: { up: 0.6, down: 0.6, range: 7, chop: 1 }, vol: 1 },
  wild: { name: 'Wild', w: { up: 3, down: 3, range: 1, chop: 3 }, vol: 1.5 },
}

export const LEVELS = [
  { id: 'first', title: 'First day on the floor', market: 'ES', size: 'micro', tape: 'bull', bars: 90, account: 5000, target: 100, loss: 200, max: 3,
    lesson: 'Buyers are in charge this morning. Buy a dip, let the stop do its job, and give the winner room.' },
  { id: 'edges', title: 'Walls of the range', market: 'NQ', size: 'micro', tape: 'range', bars: 110, account: 5000, target: 200, loss: 300, max: 3,
    lesson: 'Price keeps snapping back to the middle. Rest limit orders near the edges instead of chasing.' },
  { id: 'short', title: 'Gold gets heavy', market: 'GC', size: 'micro', tape: 'bear', bars: 110, account: 5000, target: 250, loss: 300, max: 3,
    lesson: 'You can sell first and buy back lower. Sell the bounces while sellers are in charge.' },
  { id: 'barrels', title: 'Inventory morning', market: 'CL', size: 'micro', tape: 'mixed', bars: 120, account: 5000, target: 200, loss: 300, max: 8,
    cal: [{ bar: 45, title: 'Crude inventories' }],
    lesson: 'A report lands mid-session. Spreads widen and stops slip, so decide before it hits whether you want to be in.' },
  { id: 'cpi', title: 'Inflation print', market: 'NQ', size: 'micro', tape: 'trend', bars: 120, account: 8000, target: 500, loss: 500, max: 5,
    cal: [{ bar: 30, title: 'Consumer prices' }],
    lesson: 'The first move often keeps going. Wait for the number, then trade the direction the pit chooses.' },
  { id: 'chop', title: 'Nobody knows anything', market: 'ES', size: 'micro', tape: 'wild', bars: 130, account: 8000, target: 400, loss: 400, max: 6,
    lesson: 'Fast and messy. Trade smaller, use wider stops, and sit out when nothing lines up.' },
  { id: 'big', title: 'Full-size contracts', market: 'ES', size: 'full', tape: 'mixed', bars: 140, account: 25000, target: 2000, loss: 2000, max: 3,
    lesson: 'Same chart, ten times the money. One point is now $50 a contract. Size down until it feels boring.' },
  { id: 'fed', title: 'Fed day', market: 'NQ', size: 'full', tape: 'wild', bars: 150, account: 50000, target: 6000, loss: 5000, max: 3,
    cal: [{ bar: 40, title: 'Rate decision' }, { bar: 70, title: 'Press conference' }],
    lesson: 'Two scheduled shocks in the biggest contract you have traded. Everything you have learned, at once.' },
]

/* ---------- random numbers (state is one integer, so runs can be replayed) */

function rnd(s) {
  s.rng = (s.rng + 0x6d2b79f5) | 0
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const gauss = (s) => Math.sqrt(-2 * Math.log(1 - rnd(s))) * Math.cos(2 * Math.PI * rnd(s))
const pick = (s, a) => a[Math.floor(rnd(s) * a.length)]
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export const snap = (s, p) => {
  const t = MARKETS[s.market].tick
  return +(Math.round(p / t) * t).toFixed(2)
}
export const spec = (s) => MARKETS[s.market][s.size]

/* ---------- session */

/** cfg: market, size, tape, bars, account, target, loss, max, seed, cal, mode, id, title */
export function createSession(cfg) {
  const m = MARKETS[cfg.market]
  const s = {
    v: 1, mode: 'practice', id: '', title: '', target: 0, loss: 0, cal: [], ...cfg,
    rng: cfg.seed | 0, slipRng: { rng: ~cfg.seed }, x: m.start, volx: 1, shock: 0, flow: 0, push: 0, pushLeft: 0, jump: 0, jumpLeft: 0,
    reg: null, bars: [], tickInBar: 0, bar: -HISTORY_BARS, length: cfg.bars,
    bid: m.start, ask: m.start + m.tick, last: m.start,
    balance: cfg.account, pos: null, orders: [], nextId: 1, trades: [], fills: [], wire: [],
    curve: [cfg.account], peak: cfg.account, maxDd: 0, fees: 0, over: null, ev: [],
    addedToLoser: 0,
  }
  while (s.bar < 0) marketTick(s, true)
  // A fresh mood at the open, taken from the day's own tape.
  s.reg = null
  s.shock = 0
  return s
}

function newRegime(s) {
  const w = TAPES[s.tape].w
  let r = rnd(s) * Object.values(w).reduce((a, b) => a + b, 0)
  let type = 'range'
  for (const k in w) { r -= w[k]; if (r < 0) { type = k; break } }
  s.reg = { type, left: 14 + Math.floor(rnd(s) * 30), anchor: s.x }
}

function marketTick(s, warm = false) {
  const m = MARKETS[s.market]
  if (s.tickInBar === 0) {
    s.bars.push([s.last, s.last, s.last, s.last, 0])
    if (!s.reg || --s.reg.left <= 0) newRegime(s)
    if (!warm) headlines(s)
    s.volx = clamp(s.volx * Math.exp(0.09 * gauss(s) - 0.06 * Math.log(s.volx)), 0.5, 2)
    s.shock *= 0.86
    if (s.pushLeft > 0) s.pushLeft--
  }
  const sd = m.sd * TAPES[s.tape].vol * s.volx * (1 + s.shock) * (s.reg.type === 'chop' ? 1.35 : 1)
  let lean = 0
  if (s.reg.type === 'up') lean = 1
  else if (s.reg.type === 'down') lean = -1
  else if (s.reg.type === 'range') lean = clamp((s.reg.anchor - s.x) / (m.sd * 3.5), -1.3, 1.3)
  if (s.pushLeft > 0) lean += s.push
  s.flow = clamp(s.flow + 0.03 * (lean * 0.5 - s.flow) + 0.07 * gauss(s), -1, 1)

  let dx = (sd * lean * 0.26) / TICKS_PER_BAR + (sd * 0.94 * gauss(s)) / Math.sqrt(TICKS_PER_BAR)
  if (s.jumpLeft > 0) { dx += s.jump; s.jumpLeft-- }
  s.x = Math.max(m.tick * 50, s.x + dx)

  const heat = heatOf(s)
  const spread = 1 + (heat > 1.8 ? 1 : 0) + (s.jumpLeft > 0 ? 3 : 0)
  s.bid = snap(s, s.x - m.tick / 2)
  s.ask = snap(s, s.bid + spread * m.tick)
  s.last = rnd(s) < 0.5 + s.flow * 0.3 ? s.ask : s.bid

  const b = s.bars[s.bars.length - 1]
  if (s.tickInBar === 0 && s.bars.length === 1) b[0] = b[1] = b[2] = s.last
  b[1] = Math.max(b[1], s.last)
  b[2] = Math.min(b[2], s.last)
  b[3] = s.last
  b[4] += Math.round((20 + 60 * rnd(s)) * (0.6 + heat * 0.6 + Math.abs(dx / sd) * 1.2))

  if (++s.tickInBar === TICKS_PER_BAR) { s.tickInBar = 0; s.bar++ }
}

/** How agitated the market is; 1 is an ordinary bar. */
export const heatOf = (s) => s.volx * (1 + s.shock) * TAPES[s.tape].vol

function headlines(s) {
  const m = MARKETS[s.market]
  const due = s.cal.find((c) => c.bar === s.bar)
  if (due) {
    const up = rnd(s) < 0.5
    hit(s, up, 5 + rnd(s) * 4, 2.2)
    s.wire.unshift({ bar: s.bar, dir: up ? 1 : -1, big: true, text: `${due.title}: ${up ? 'better' : 'worse'} than feared, ${/^(CL|GC)$/.test(s.market) ? m.name.toLowerCase() : m.name} ${up ? 'jumps' : 'drops'}` })
    s.ev.push({ type: 'news', big: true })
    return
  }
  if (s.bar < 6 || s.cal.some((c) => Math.abs(c.bar - s.bar) < 8)) return
  if (rnd(s) < 1 / 32) {
    const r = rnd(s)
    if (r < 0.3) s.wire.unshift({ bar: s.bar, dir: 0, text: pick(s, m.news.noise) })
    else {
      const up = r < 0.65
      hit(s, up, 1.5 + rnd(s) * 2, 0.8)
      s.wire.unshift({ bar: s.bar, dir: up ? 1 : -1, text: pick(s, up ? m.news.up : m.news.down) })
    }
    s.ev.push({ type: 'news' })
  }
}

function hit(s, up, sds, shock) {
  const dir = up ? 1 : -1
  s.jumpLeft = 6
  s.jump = (dir * sds * MARKETS[s.market].sd) / 6
  s.shock = shock
  // The first move usually carries on, sometimes it is faded.
  s.push = dir * (rnd(s) < 0.72 ? 1.1 : -1)
  s.pushLeft = 12
  s.reg = { type: 'range', left: 13, anchor: s.x + dir * sds * MARKETS[s.market].sd }
}

/* ---------- account */

export const openPnl = (s) =>
  s.pos ? (s.pos.side > 0 ? s.bid - s.pos.avg : s.pos.avg - s.ask) * s.pos.qty * spec(s).pv : 0
export const equity = (s) => s.balance + openPnl(s)
export const stopOf = (s) => s.orders.find((o) => o.role === 'sl')
export const targetOf = (s) => s.orders.find((o) => o.role === 'tp')

/** Largest position that could result if every working entry on one side filled. */
function worstCase(s, side, qty) {
  const held = s.pos ? s.pos.side * s.pos.qty : 0
  const working = s.orders.filter((o) => !o.role && o.side === side).reduce((a, o) => a + o.qty, 0)
  return Math.abs(held + side * (working + qty))
}

/** Returns an error sentence, or null when the order is allowed. */
export function checkOrder(s, side, qty) {
  if (s.over) return 'The session is closed.'
  if (!(qty >= 1) || qty % 1) return 'Quantity must be a whole number of at least 1.'
  const held = s.pos ? s.pos.side * s.pos.qty : 0
  const worst = worstCase(s, side, qty)
  if (worst <= Math.abs(held)) return null
  if (worst > s.max) return `The limit today is ${s.max} contracts, counting working orders.`
  if (worst * spec(s).margin > equity(s)) return `Not enough margin. Each contract needs $${spec(s).margin}.`
  return null
}

/**
 * type: market | limit | stop. bracket: {stop, target, trail} as distances in
 * points, attached to the position when the entry fills.
 */
export function placeOrder(s, { side, qty, type = 'market', price, bracket = {} }) {
  const err = checkOrder(s, side, qty)
  if (err) return { error: err }
  if (type === 'market') {
    fill(s, side, qty, marketPrice(s, side), bracket, 'market')
    return {}
  }
  price = snap(s, price)
  if (!(price > 0)) return { error: 'Enter a price for this order.' }
  if (type === 'stop' && (side > 0 ? price <= s.ask : price >= s.bid))
    return { error: side > 0 ? 'A buy stop goes above the market.' : 'A sell stop goes below the market.' }
  if (type === 'limit' && (side > 0 ? price >= s.ask : price <= s.bid)) {
    // Marketable limit: fills now, at the quote or better than the limit.
    fill(s, side, qty, side > 0 ? s.ask : s.bid, bracket, 'limit')
    return {}
  }
  const o = { id: s.nextId++, side, qty, type, price, bracket }
  s.orders.push(o)
  s.ev.push({ type: 'order' })
  return { order: o }
}

export function cancelOrder(s, id) {
  s.orders = s.orders.filter((o) => o.id !== id)
}
export function cancelEntries(s) {
  s.orders = s.orders.filter((o) => o.role)
}

/** Moves a working order, keeping it on the correct side of the market. */
export function moveOrder(s, id, price) {
  const o = s.orders.find((q) => q.id === id)
  if (!o) return
  const t = MARKETS[s.market].tick
  const above = o.type === 'stop' ? o.side > 0 : o.side < 0
  o.price = snap(s, above ? Math.max(price, s.ask + t) : Math.min(price, s.bid - t))
  if (o.trail) o.trail = Math.max(t, Math.abs(o.price - (s.pos.side > 0 ? s.bid : s.ask)))
}

export function setExit(s, role, price, trail = 0) {
  if (!s.pos) return
  let o = s.orders.find((q) => q.role === role)
  if (!o) {
    o = { id: s.nextId++, role, side: -s.pos.side, type: role === 'sl' ? 'stop' : 'limit', price }
    s.orders.push(o)
  }
  if (role === 'sl') { o.trail = trail; s.pos.hadStop = true }
  moveOrder(s, o.id, price)
}

/** Stop to entry. Only possible once the trade is in profit. */
export function breakEven(s) {
  if (!s.pos || openPnl(s) <= 0) return false
  setExit(s, 'sl', s.pos.avg)
  return true
}

export function flatten(s, why = 'flatten') {
  cancelEntries(s)
  if (s.pos) fill(s, -s.pos.side, s.pos.qty, marketPrice(s, -s.pos.side), {}, why)
}

export function reverse(s, bracket) {
  if (!s.pos) return { error: 'There is no position to reverse.' }
  const { side, qty } = s.pos
  // Margin is judged on the new position alone, because the old one closes first.
  if (qty * spec(s).margin > equity(s)) return { error: 'Not enough margin to reverse.' }
  cancelEntries(s)
  fill(s, -side, qty * 2, marketPrice(s, -side), bracket, 'market')
  return {}
}

// Slippage has its own random stream, so trading never changes the tape itself.
function marketPrice(s, side) {
  const heat = heatOf(s)
  const slip = heat > 1.5 ? Math.floor(rnd(s.slipRng) * heat * 1.5) : 0
  return snap(s, (side > 0 ? s.ask : s.bid) + side * slip * MARKETS[s.market].tick)
}

function fill(s, side, qty, price, bracket, why) {
  const { pv, fee } = spec(s)
  s.balance -= fee * qty
  s.fees += fee * qty
  s.fills.push({ bar: s.bars.length - 1, side, qty, price })
  s.ev.push({ type: 'fill', side, qty, price, why })
  let left = qty

  if (s.pos && s.pos.side !== side) {
    const p = s.pos
    const n = Math.min(left, p.qty)
    const gross = (price - p.avg) * p.side * n * pv
    const entryFee = (p.fees * n) / p.qty
    s.balance += gross
    p.qty -= n
    p.fees -= entryFee
    left -= n
    const pnl = gross - entryFee - fee * n
    s.trades.push({ side: p.side, qty: n, entry: p.avg, exit: price, pnl, in: p.bar, out: s.bar, tin: p.t, tout: clock(s), why, stop: p.hadStop, worst: p.worst * n * pv, best: p.best * n * pv })
    s.ev.push({ type: 'close', pnl, why })
    if (!p.qty) { s.pos = null; s.orders = s.orders.filter((o) => !o.role) }
  }

  if (left > 0) {
    if (s.pos) {
      const p = s.pos
      if (openPnl(s) < 0) s.addedToLoser++
      p.avg = (p.avg * p.qty + price * left) / (p.qty + left)
      p.qty += left
      p.fees += fee * left
    } else {
      s.pos = { side, qty: left, avg: price, bar: s.bar, t: clock(s), fees: fee * left, worst: 0, best: 0, hadStop: false }
    }
    if (bracket.stop > 0 && !stopOf(s)) setExit(s, 'sl', price - side * bracket.stop, bracket.trail ? bracket.stop : 0)
    if (bracket.target > 0 && !targetOf(s)) setExit(s, 'tp', price + side * bracket.target)
  }
}

const clock = (s) => s.bar * TICKS_PER_BAR + s.tickInBar

function matchOrders(s) {
  for (const o of [...s.orders]) {
    if (!s.orders.includes(o)) continue // cancelled by an earlier fill this tick
    if (o.trail && s.pos) {
      const best = snap(s, s.pos.side > 0 ? s.bid - o.trail : s.ask + o.trail)
      if (s.pos.side > 0 ? best > o.price : best < o.price) o.price = best
    }
    const buy = o.side > 0
    const hitIt = o.type === 'limit'
      ? (buy ? s.ask <= o.price : s.bid >= o.price)
      : (buy ? s.ask >= o.price : s.bid <= o.price)
    if (!hitIt) continue
    const qty = o.role ? s.pos.qty : o.qty
    cancelOrder(s, o.id)
    if (!o.role) {
      const err = checkOrder(s, o.side, qty)
      if (err) { s.ev.push({ type: 'reject', text: err }); continue }
    }
    const price = o.type === 'limit' ? o.price : marketPrice(s, o.side)
    fill(s, o.side, qty, price, o.bracket || {}, o.role === 'sl' ? (o.trail ? 'trailing stop' : 'stop') : o.role === 'tp' ? 'target' : o.type)
  }
}

/** Advance the market by one tick and settle everything that depends on it. */
export function tick(s) {
  if (s.over) return
  marketTick(s)
  matchOrders(s)
  if (s.pos) {
    const d = s.pos.side > 0 ? s.bid - s.pos.avg : s.pos.avg - s.ask
    s.pos.worst = Math.min(s.pos.worst, d)
    s.pos.best = Math.max(s.pos.best, d)
  }
  let eq = equity(s)
  s.peak = Math.max(s.peak, eq)
  s.maxDd = Math.max(s.maxDd, s.peak - eq)
  if (s.tickInBar === 0) s.curve.push(+eq.toFixed(2))

  if (s.loss && eq <= s.account - s.loss) finish(s, 'limit')
  else if (s.pos && eq < s.pos.qty * spec(s).margin * 0.5) {
    s.ev.push({ type: 'margin' })
    flatten(s, 'margin call')
  }
  if (!s.over && s.bar >= s.length) finish(s, 'bell')
}

export function finish(s, why) {
  if (s.over) return
  flatten(s, why === 'limit' ? 'loss limit' : 'closing bell')
  s.orders = []
  s.over = why
  s.curve.push(+s.balance.toFixed(2))
  s.ev.push({ type: 'over', why })
}

/* ---------- debrief */

export function report(s) {
  const t = s.trades
  const wins = t.filter((x) => x.pnl > 0)
  const losses = t.filter((x) => x.pnl <= 0)
  const sum = (a, f = (x) => x.pnl) => a.reduce((n, x) => n + f(x), 0)
  const net = s.balance - s.account
  const avgWin = wins.length ? sum(wins) / wins.length : 0
  const avgLoss = losses.length ? -sum(losses) / losses.length : 0
  const holdW = wins.length ? sum(wins, (x) => x.tout - x.tin) / wins.length : 0
  const holdL = losses.length ? sum(losses, (x) => x.tout - x.tin) / losses.length : 0
  const goals = s.target ? [
    { text: `Make $${s.target}`, ok: net >= s.target },
    { text: `Never fall more than $${s.loss / 2} from your high`, ok: net >= s.target && s.maxDd <= s.loss / 2 },
    { text: 'Protect every trade with a stop', ok: net >= s.target && t.every((x) => x.stop) },
  ] : []

  const notes = []
  const bare = t.filter((x) => !x.stop).length
  if (!t.length) notes.push('You did not trade. Sitting out is a real decision, but it will not make the target.')
  if (s.over === 'limit') notes.push('The loss limit closed your day. Risking a quarter of it per trade gives you four tries instead of one.')
  if (bare) notes.push(`${bare} of ${t.length} trades had no stop. One bad headline can undo a morning of good ones.`)
  if (wins.length && losses.length && avgLoss > avgWin * 1.2) notes.push(`Your average loss was ${(avgLoss / avgWin).toFixed(1)} times your average win. Move targets further out or stops closer in.`)
  if (wins.length && losses.length && holdL > holdW * 1.5) notes.push('You held losers longer than winners. Try the opposite tomorrow.')
  if (s.addedToLoser) notes.push(`You added to a losing position ${s.addedToLoser === 1 ? 'once' : s.addedToLoser + ' times'}. That grows the trades that are already wrong.`)
  if (s.fees > Math.abs(net + s.fees) * 0.3 && t.length > 5) notes.push(`Fees came to $${s.fees.toFixed(0)}. Fewer, better trades would keep more of it.`)
  const gave = t.filter((x) => x.pnl <= 0 && x.best > avgLoss && avgLoss > 0).length
  if (gave) notes.push(`${gave === 1 ? 'One loser was' : gave + ' losers were'} well in profit first. A trailing stop or a break-even stop would have saved ${gave === 1 ? 'it' : 'them'}.`)
  if (!notes.length) notes.push(net > 0 && net >= s.target
    ? 'Clean day: stops in place, losses kept small. Do it again.'
    : 'Your stops were in place and your losses stayed small. What was missing is one bigger winner, so let the next good trade run.')

  return {
    net, goals, notes: notes.slice(0, 4),
    stars: goals.filter((g) => g.ok).length,
    count: t.length, winRate: t.length ? wins.length / t.length : 0,
    factor: losses.length ? sum(wins) / -sum(losses) : wins.length ? Infinity : 0,
    avgWin, avgLoss, maxDd: s.maxDd, fees: s.fees,
  }
}

/* ---------- chart maths */

/** Groups 1-minute bars; rows are [open, high, low, close, volume]. */
export function aggregate(bars, n) {
  if (n === 1) return bars
  const out = []
  for (let i = 0; i < bars.length; i += n) {
    const g = bars.slice(i, i + n)
    out.push([g[0][0], Math.max(...g.map((b) => b[1])), Math.min(...g.map((b) => b[2])), g[g.length - 1][3], g.reduce((a, b) => a + b[4], 0)])
  }
  return out
}

export function heikinAshi(bars) {
  const out = []
  let o = 0, c = 0
  bars.forEach((b, i) => {
    const close = (b[0] + b[1] + b[2] + b[3]) / 4
    const open = i ? (o + c) / 2 : (b[0] + b[3]) / 2
    o = open; c = close
    out.push([open, Math.max(b[1], open, close), Math.min(b[2], open, close), close, b[4]])
  })
  return out
}

export function vwma(bars, n) {
  let pv = 0, v = 0
  return bars.map((b, i) => {
    pv += b[3] * b[4]; v += b[4]
    if (i >= n) { pv -= bars[i - n][3] * bars[i - n][4]; v -= bars[i - n][4] }
    return i >= n - 1 && v ? pv / v : null
  })
}

export function wma(bars, n) {
  const d = (n * (n + 1)) / 2
  let sum = 0, weighted = 0
  return bars.map((b, i) => {
    weighted += n * b[3] - sum
    sum += b[3]
    if (i < n) { // still filling: compute directly once full
      if (i < n - 1) { weighted = 0; return null }
      weighted = 0
      for (let k = 0; k < n; k++) weighted += (k + 1) * bars[i - n + 1 + k][3]
      return weighted / d
    }
    sum -= bars[i - n][3]
    return weighted / d
  })
}

/** EMA oscillator with an SMA signal line, matching trading/indicator_strategy.py. */
export function macd(bars, fast, slow, signal) {
  let f = 0, w = 0
  const line = bars.map((b, i) => {
    f = i ? f + (2 / (fast + 1)) * (b[3] - f) : b[3]
    w = i ? w + (2 / (slow + 1)) * (b[3] - w) : b[3]
    return f - w
  })
  let sum = 0
  return line.map((v, i) => {
    sum += v
    if (i >= signal) sum -= line[i - signal]
    const sig = sum / Math.min(i + 1, signal)
    return { line: v, signal: sig, hist: v - sig }
  })
}
