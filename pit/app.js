import * as E from './engine.js'
import { JACKETS, drawCrowd, drawTrader, fit, throwPaper } from './crowd.js'
import { createChart } from './chart.js'

const $ = (id) => document.getElementById(id)
const all = (q, root = document) => [...root.querySelectorAll(q)]
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const set = (el, text) => { if (el.textContent !== text) el.textContent = text }
const press = (els, on) => els.forEach((b) => b.setAttribute('aria-pressed', String(on(b))))
const cash = (v, d = 0) => `$${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })}`
const signed = (v, d = 0) => (Math.abs(v) < 0.5 / 10 ** d ? cash(0, d) : (v < 0 ? '−' : '+') + cash(v, d))
const reduced = matchMedia('(prefers-reduced-motion: reduce)')

/* ---------- saved progress */

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch { /* private window: play on without saving */ } },
}
const me = Object.assign({ badge: 'YOU', jacket: 0, stars: {}, daily: null, sound: true, tf: 1, ha: false, macd: 2, ma: { v21: true, v72: true, w200: false }, record: { days: 0, trades: 0, wins: 0, best: 0 } }, store.get('thepit.me'))
const saveMe = () => store.set('thepit.me', me)
const totalStars = () => Object.values(me.stars).reduce((a, b) => a + b, 0)

let S = null // the live session
let running = false, speed = 1, acc = 0, lastT = 0, frame = 0, tab = 'orders', coach = -1, banked = false
let ticket = { type: 'market', qty: 1 }
const saveSession = () => store.set('thepit.session', S && !S.over ? S : null)

const fmt = (p) => { const d = S.market === 'GC' ? 1 : 2; return p.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) }
const clock = (bar) => { const m = (((510 + bar) % 1440) + 1440) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` }
const stars = (n) => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[0, 1, 2].map((i) => `<svg viewBox="0 0 24 24" class="${i < n ? 'on' : ''}"><path d="M12 2.6l2.9 6.2 6.7.8-5 4.6 1.4 6.7-6-3.4-6 3.4 1.4-6.7-5-4.6 6.7-.8z"/></svg>`).join('')}</span>`

/* ---------- sound */

let audio
function beep(freq, at = 0, len = 0.09, type = 'triangle', vol = 0.12) {
  if (!me.sound) return
  try {
    audio ||= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at
    o.type = type; o.frequency.value = freq
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len)
  } catch { /* no audio device */ }
}
const sfx = {
  bell: () => [0, 0.28, 0.56].forEach((t) => { beep(1480, t, 0.9, 'sine', 0.13); beep(2217, t, 0.6, 'sine', 0.06) }),
  buy: () => { beep(440); beep(660, 0.06) }, sell: () => { beep(520); beep(350, 0.06) },
  win: () => [523, 659, 784].forEach((f, i) => beep(f, i * 0.07, 0.16)), loss: () => { beep(230, 0, 0.18); beep(170, 0.12, 0.25) },
  news: () => [0, 0.09, 0.18].forEach((t) => beep(980, t, 0.05, 'square', 0.04)),
}

/* ---------- screens */

function show(id) {
  for (const s of ['home', 'play', 'debrief']) $(s).hidden = s !== id
  scrollTo(0, 0)
}
const jacketOf = () => { const j = JACKETS[me.jacket] || JACKETS[0]; return [j.c, j.p, j.c2] }

function home() {
  running = false
  show('home')
  const n = totalStars(), next = E.LEVELS.find((l) => !me.stars[l.id])
  const saved = store.get('thepit.session')
  $('resume').hidden = !(saved?.v === 1)
  if (saved) $('resume').textContent = `Resume ${saved.title}`
  $('next').textContent = next ? (n ? `Play day ${E.LEVELS.indexOf(next) + 1}` : 'Start day 1') : 'Replay Fed day'
  $('next').onclick = () => brief(levelConfig(next || E.LEVELS[7]))
  $('daily').textContent = me.daily?.date === today() ? `Today’s tape: ${signed(me.daily.net)}` : 'Play today’s tape'
  $('starline').textContent = `${n} of 24 stars. Make the target to open the next day.`
  $('days').innerHTML = E.LEVELS.map((l, i) => {
    const locked = i > 0 && !me.stars[E.LEVELS[i - 1].id] && !me.stars[l.id]
    return `<button class="day${l === next ? ' now' : ''}" data-i="${i}" ${locked ? 'disabled' : ''}><b>Day ${i + 1}: ${l.title}</b><span>${E.MARKETS[l.market].name}, ${l.size === 'full' ? 'full size' : 'micro'}</span><span>${locked ? `Opens after day ${i}` : `Make ${cash(l.target)}`}</span>${stars(me.stars[l.id] || 0)}</button>`
  }).join('')
  $('badge').value = me.badge
  $('jackets').innerHTML = JACKETS.map((j, i) => {
    const open = n >= j.stars
    const bg = j.p === 'plain' ? j.c : j.p === 'stripe' ? `repeating-linear-gradient(90deg,${j.c} 0 5px,${j.c2} 5px 7px)` : `repeating-conic-gradient(${j.c} 0 25%,${j.c2} 0 50%) 0 0/12px 12px`
    return `<button data-j="${i}" ${open ? '' : 'disabled'} aria-pressed="${i === me.jacket}" aria-label="${j.name}${open ? '' : `, opens at ${j.stars} stars`}" title="${j.name}${open ? '' : ` (${j.stars} stars)`}" style="background:${bg}">${open ? '' : j.stars}</button>`
  }).join('')
  const r = me.record
  $('record').innerHTML = [['Days traded', r.days], ['Trades', r.trades], ['Win rate', r.trades ? Math.round((r.wins / r.trades) * 100) + '%' : 'None yet'], ['Best day', r.best > 0 ? signed(r.best) : 'None yet']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')
}

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const newSeed = () => Math.floor(Math.random() * 2 ** 31)
const levelConfig = (l) => ({ ...l, mode: 'level', seed: newSeed() })

function dailyConfig() {
  const date = today()
  let h = 2166136261
  for (const c of date) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h = (h ^ (h >>> 13)) >>> 0
  const market = ['ES', 'NQ', 'CL', 'GC'][h % 4]
  return { mode: 'daily', id: date, title: 'Today’s tape', market, size: 'micro', tape: ['mixed', 'trend', 'wild'][(h >>> 4) % 3], bars: 120, account: 5000, loss: 400, max: market === 'CL' ? 8 : 5, seed: h | 0, cal: [{ bar: 60, title: 'Surprise report' }],
    lesson: 'One tape a day, the same for everyone. Your first run is the one that counts.' }
}

let pending
function brief(cfg) {
  pending = cfg
  const m = E.MARKETS[cfg.market], c = m[cfg.size]
  $('b-title').textContent = cfg.title
  $('b-text').textContent = cfg.lesson
  const facts = [['Contract', c.sym], ['One point pays', cash(c.pv)], ['Account', cash(cfg.account)], ['Most contracts', cfg.max]]
  if (cfg.loss) facts.push(['Loss limit', cash(cfg.loss)])
  for (const e of cfg.cal || []) facts.push([e.title, `at ${clock(e.bar)}`])
  $('b-facts').innerHTML = facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')
  $('b-goals').hidden = !cfg.target
  $('b-goals').innerHTML = cfg.target ? `<li>First star: make ${cash(cfg.target)}</li><li>Second: never fall more than ${cash(cfg.loss / 2)} from your high</li><li>Third: protect every trade with a stop</li>` : ''
  $('brief').showModal()
}

/* ---------- playing */

function start(cfg) { enter(E.createSession({ cal: [], ...cfg })); sfx.bell(); go(true) }

function enter(s) {
  S = s
  S.ev = []
  acc = 0; banked = false; ladderMid = null
  const m = E.MARKETS[S.market]
  chart.live()
  ticket = { type: 'market', qty: Math.min(ticket.qty, S.max) }
  $('stopd').value = m.stop; $('targetd').value = m.target
  $('stopd').step = $('targetd').step = $('price').step = m.tick
  $('price').value = ''
  coach = S.id === 'first' && !me.stars.first && S.bar < 5 ? 0 : -1
  $('msg').textContent = ''; $('ticker').textContent = ''
  $('s-title').textContent = S.title
  $('s-goal').textContent = S.target ? `Make ${cash(S.target)} before losing ${cash(S.loss)}` : S.loss ? `Loss limit ${cash(S.loss)}` : `${E.TAPES[S.tape].name} tape, no target`
  $('sym').textContent = E.spec(S).sym
  $('meter').hidden = !S.loss
  show('play')
  syncButtons()
  setTab(getComputedStyle($('ladderbox')).display === 'none' ? 'ladder' : 'orders')
  coachStep()
  paint(true)
}

function go(on) {
  running = on && S && !S.over
  $('pause').textContent = running ? 'Pause' : 'Go'
  $('pause').setAttribute('aria-pressed', String(!running))
  if (!running) saveSession()
}

function syncButtons() {
  press(all('[data-speed]'), (b) => +b.dataset.speed === speed)
  press(all('[data-tf]'), (b) => +b.dataset.tf === me.tf)
  press(all('[data-ma]'), (b) => me.ma[b.dataset.ma])
  press(all('[data-macd]'), (b) => +b.dataset.macd === me.macd)
  press(all('[data-type]'), (b) => b.dataset.type === ticket.type)
  press(all('[data-tab]'), (b) => b.dataset.tab === tab)
  $('ha').setAttribute('aria-pressed', String(me.ha))
  $('sound').setAttribute('aria-pressed', String(me.sound))
  $('sound').textContent = me.sound ? 'Sound on' : 'Sound off'
  $('pricerow').hidden = ticket.type === 'market'
  set($('qty'), String(ticket.qty))
}

const dist = (id, on) => ($(on).checked ? Math.max(0, +$(id).value || 0) : 0)
const bracket = () => ({ stop: dist('stopd', 'useStop'), target: dist('targetd', 'useTarget'), trail: $('trail').checked })

function say(text, bad) { $('msg').textContent = text; $('msg').style.color = bad ? '' : 'var(--ink)' }

function send(side, price, type = ticket.type) {
  if (!S || S.over) return
  if (type !== 'market' && price == null) price = +$('price').value
  const r = E.placeOrder(S, { side, qty: ticket.qty, type, price, bracket: bracket() })
  if (r.error) { say(r.error, true); beep(140, 0, 0.12, 'square', 0.05) }
  else if (r.order) say(`${side > 0 ? 'Buy' : 'Sell'} ${type} resting at ${fmt(r.order.price)}`)
  after()
}
const act = {
  flat() { if (S?.pos || S?.orders.length) { E.flatten(S); after() } },
  rev() { const r = E.reverse(S, bracket()); if (r.error) say(r.error, true); after() },
  be() { say(E.breakEven(S) ? 'Stop moved to your entry price' : 'Break even works once the trade is in profit', !E.stopOf(S)); after() },
  qty(n) { ticket.qty = Math.max(1, Math.min(S.max, n)); syncButtons(); paint(true) },
}
// Orders work while paused too, so events are drained here as well as in the loop.
function after() { drain(); paint(true) }

function drain() {
  const ev = S.ev
  S.ev = []
  for (const e of ev) {
    if (e.type === 'fill') {
      say(`${e.side > 0 ? 'Bought' : 'Sold'} ${e.qty} at ${fmt(e.price)}${['stop', 'trailing stop', 'target', 'margin call', 'loss limit'].includes(e.why) ? ` (${e.why})` : ''}`)
      if (!ev.some((x) => x.type === 'close')) sfx[e.side > 0 ? 'buy' : 'sell']()
    }
    if (e.type === 'close') { sfx[e.pnl > 0 ? 'win' : 'loss'](); if (e.pnl > 0) throwPaper(24) }
    if (e.type === 'reject') say(e.text, true)
    if (e.type === 'margin') say('Margin call: the clerk closed your position', true)
    if (e.type === 'news') { sfx.news(); throwPaper(e.big ? 60 : 14); set($('ticker'), S.wire[0].text); tickerUntil = performance.now() + 7000 }
    if (e.type === 'over') return debrief()
  }
}
let tickerUntil = 0

const chart = createChart($('chart'), {
  clock,
  cancel(id) { E.cancelOrder(S, id); after() },
  move(id, price) { E.moveOrder(S, id, price); if (coach === 1) { coach = 2; coachStep() } },
})

/* ---------- first-day tips */

const TIPS = [
  () => 'Blue cards in the crowd are buyers. When they take over, press Buy to go long one contract.',
  () => 'You are in. The dashed line is your stop. Drag it up or down on the chart to change what you risk.',
  () => 'When you have seen enough, press Flatten to close the trade.',
]
function coachStep() {
  const target = S.target && !banked && S.balance - S.account >= S.target && !S.pos
  const tip = coach >= 0 && coach < 3
  $('coach').hidden = !(tip || target)
  if (target) { $('coachtext').textContent = `Target met: ${signed(S.balance - S.account)}. Bank it now, or keep trading and risk it.`; $('skip').textContent = 'Bank the day' }
  else if (tip) { $('coachtext').textContent = TIPS[coach](); $('skip').textContent = 'Skip tips' }
}
$('skip').onclick = () => {
  if (S.target && S.balance - S.account >= S.target && !S.pos) { E.finish(S, 'banked'); drain() } else { coach = -1; coachStep() }
}
function coachCheck() {
  if (coach === 0 && S.pos) coach = 1
  if (coach === 1 && S.pos && S.bar - S.pos.bar > 14) coach = 2
  if ((coach === 1 || coach === 2) && !S.pos) coach = -1
  coachStep()
}

/* ---------- drawing the panels */

function setTab(t) {
  tab = t
  const lad = $('ladder'), narrow = getComputedStyle($('ladderbox')).display === 'none'
  if (t === 'ladder' && narrow) $('tabbody').replaceChildren(lad)
  else { $('ladderbox').insertBefore(lad, $('ladderbox').lastElementChild); $('tabbody').innerHTML = '' }
  tabHtml = ''
  syncButtons()
  if (S) paint(true)
}
let tabHtml = ''
const list = (html) => { if (html !== tabHtml) { tabHtml = html; $('tabbody').innerHTML = html } }
const news = () => [
  ...S.cal.filter((c) => c.bar > S.bar).map((c) => `<div class="item"><div>${esc(c.title)}<small>Due at ${clock(c.bar)}</small></div></div>`),
  ...S.wire.slice(0, 20).map((n) => `<div class="item"><div class="${n.dir > 0 ? 'up' : n.dir < 0 ? 'down' : ''}">${esc(n.text)}<small>${clock(n.bar)}</small></div></div>`)].join('')

function paint(force) {
  if (!S || $('play').hidden) return
  const pnl = E.openPnl(S), eq = S.balance + pnl, day = eq - S.account
  set($('day'), signed(day)); $('day').className = day > 0.5 ? 'up' : day < -0.5 ? 'down' : ''
  set($('eq'), cash(eq))
  const left = Math.max(0, S.length - S.bar)
  set($('bell'), left >= 60 ? `${Math.floor(left / 60)}h ${left % 60}m` : `${left}m`)
  if (S.loss) {
    $('m-loss').style.width = `${Math.min(50, Math.max(0, (-day / S.loss) * 50))}%`
    $('m-gain').style.width = `${Math.min(50, Math.max(0, (day / (S.target || S.loss)) * 50))}%`
  }
  set($('flow'), `Crowd ${Math.round(50 + S.flow * 50)}% buying`)
  if ($('ticker').textContent && performance.now() > tickerUntil) $('ticker').textContent = ''

  const buy = $('buy').lastElementChild, sell = $('sell').lastElementChild
  const mk = ticket.type === 'market'
  const at = +$('price').value
  // Say what a resting order will really do on each side at the typed price.
  const plan = (side) => {
    if (mk) return fmt(side > 0 ? S.ask : S.bid)
    const above = side > 0 ? at >= S.ask : at > S.bid
    if (ticket.type === 'limit') return above === (side > 0) ? 'fills right away' : `waits at ${fmt(at)}`
    return above === (side > 0) ? `triggers at ${fmt(at)}` : side > 0 ? 'price is too low' : 'price is too high'
  }
  set(buy, plan(1)); set(sell, plan(-1))
  const { pv } = E.spec(S), b = bracket()
  set($('riskS'), b.stop ? `risks ${cash(b.stop * pv * ticket.qty)}` : 'no protection')
  set($('riskT'), b.target ? `makes ${cash(b.target * pv * ticket.qty)}` : 'let it run')
  $('trail').disabled = !b.stop

  const p = S.pos
  $('position').className = p ? (p.side > 0 ? 'long' : 'short') : ''
  const html = p ? `<b class="${pnl >= 0 ? 'up' : 'down'}">${signed(pnl, 2)}</b>${p.side > 0 ? 'Long' : 'Short'} ${p.qty} from ${fmt(p.avg)}` : '<b>Flat</b>No position'
  if ($('posline').dataset.h !== html) { $('posline').dataset.h = html; $('posline').innerHTML = html }
  $('flat').disabled = !p && !S.orders.length
  $('rev').disabled = !p
  $('be').disabled = !p || pnl <= 0

  if (tab === 'orders') {
    list(S.orders.map((o) => `<div class="item"><div><span class="${o.side > 0 ? 'up' : 'down'}">${o.side > 0 ? 'Buy' : 'Sell'} ${o.role ? p?.qty : o.qty}</span> at ${fmt(o.price)}<small>${o.role === 'sl' ? (o.trail ? 'Trailing stop' : 'Stop loss') : o.role === 'tp' ? 'Target' : o.type === 'stop' ? 'Stop entry' : 'Limit entry'}</small></div><button data-cancel="${o.id}">Cancel</button></div>`).join('') + (p && !E.stopOf(S) ? '<div class="item"><span>No stop on this position</span><button data-addstop>Add stop</button></div>' : '') + (p && !E.targetOf(S) ? '<div class="item"><span>No target on this position</span><button data-addtarget>Add target</button></div>' : '')
      || '<p class="empty">No resting orders. Choose Limit or Stop above, or click the ladder.</p>')
  } else if (tab === 'trades') {
    list(S.trades.slice(-30).reverse().map((t) => `<div class="item"><div>${t.side > 0 ? 'Long' : 'Short'} ${t.qty}, ${fmt(t.entry)} to ${fmt(t.exit)}<small>${clock(t.out)}, ${esc(t.why)}</small></div><strong class="${t.pnl > 0 ? 'up' : 'down'}">${signed(t.pnl)}</strong></div>`).join('') || '<p class="empty">Closed trades land here.</p>')
  } else if (tab === 'wire') list(news() || '<p class="empty">The wire is quiet.</p>')
  ladder()
  coachCheck()
  if (force) drawChart()
}

let ladderMid = null, ladderHover = false
const hash = (n) => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v) }
function ladder() {
  const box = $('ladder'), h = box.clientHeight
  if (!h) return
  const step = E.MARKETS[S.market].ladder
  const n = Math.max(9, Math.floor(h / 24)) | 1
  if (box.children.length !== n) box.innerHTML = Array.from({ length: n }, () => '<div class="lv"><button class="b"></button><span></span><button class="s"></button></div>').join('')
  const half = (n - 1) / 2, now = Math.round(S.last / step)
  // Hold still so the rows can be clicked, unless price is about to leave.
  if (ladderMid == null || Math.abs(now - ladderMid) > half * (ladderHover ? 1 : 0.6)) ladderMid = now
  const orders = {}
  for (const o of S.orders) { const k = `${Math.round(o.price / step)}${o.side}`; orders[k] = (orders[k] || 0) + (o.role ? S.pos.qty : o.qty) }
  const avg = S.pos && Math.round(S.pos.avg / step)
  const beat = Math.floor((S.bar * E.TICKS_PER_BAR + S.tickInBar) / 6)
  for (let i = 0; i < n; i++) {
    const row = box.children[i], lv = ladderMid + half - i, price = E.snap(S, lv * step)
    const [b, mid, s] = row.children
    const size = (tilt) => Math.round((14 + 60 * hash(lv + Math.floor(beat / (1 + (lv % 5 + 5) % 5)) * 0.37)) * (1 + tilt * S.flow * 0.6) * (lv % 10 === 0 ? 1.8 : 1))
    const cell = (el, side, live) => {
      const mine = orders[`${lv}${side}`], sz = live ? size(side) : 0
      el.classList.toggle('mine', !!mine)
      set(el, mine ? String(mine) : sz ? String(sz) : '')
      el.style.setProperty('--w', mine ? '0' : `${Math.min(100, sz)}%`)
      el.dataset.p = price
      el.setAttribute('aria-label', `${side > 0 ? 'Buy' : 'Sell'} at ${fmt(price)}`)
    }
    cell(b, 1, price <= S.bid); cell(s, -1, price >= S.ask)
    set(mid, fmt(price))
    mid.className = (lv === now ? 'at ' : '') + (lv === avg ? 'avg' : '')
  }
}

function drawChart() {
  const r = chart.draw(S, me)
  if (!r.signs) return
  all('[data-macd]').forEach((b, i) => { b.classList.toggle('pos', r.signs[i] > 0); b.classList.toggle('neg', r.signs[i] < 0) })
  $('live').hidden = !r.panned
}

/* ---------- main loop */

function loop(t) {
  requestAnimationFrame(loop)
  const dt = Math.min(0.1, (t - lastT) / 1000)
  lastT = t
  frame++
  if (!$('home').hidden) {
    if (frame % 2) return
    drawCrowd($('homeCrowd'), { flow: Math.sin(t / 5200) * 0.55, heat: 1.3, t: t / 1000, still: reduced.matches, me: { jacket: jacketOf(), badge: me.badge, side: 1, mood: 1 } })
    const { g, w, h } = fit($('me'))
    drawTrader(g, w / 2 - 4, h - 8, h / 132, { jacket: jacketOf(), badge: me.badge, skin: '#d9a273', hair: '#2a1d14', tie: '#17130a', style: 0.6, side: 1, mood: 1, wave: reduced.matches ? 0 : Math.sin(t / 400) * 0.4 })
    return
  }
  if ($('play').hidden || !S) return
  if (running) {
    acc += dt * 10 * speed
    while (acc >= 1 && !S.over) { acc--; E.tick(S) }
    if (S.ev.length) drain()
    if (S.over) return
  }
  drawChart()
  if (frame % 2 === 0) drawCrowd($('crowd'), { flow: S.flow, heat: running ? E.heatOf(S) : 0.4, t: t / 1000, still: reduced.matches || !running, me: { jacket: jacketOf(), badge: me.badge, side: S.pos?.side || 0, mood: E.openPnl(S) < 0 ? -1 : 1 } })
  if (frame % 6 === 0) paint()
  if (running && frame % 600 === 0) saveSession()
}

/* ---------- debrief */

let last
function debrief() {
  running = false
  store.set('thepit.session', null)
  all('dialog[open]').forEach((d) => d.close())
  const r = (last = E.report(S))
  sfx.bell()
  const rec = me.record
  rec.days++; rec.trades += r.count; rec.wins += S.trades.filter((t) => t.pnl > 0).length; rec.best = Math.max(rec.best, r.net)
  const level = E.LEVELS.findIndex((l) => l.id === S.id && S.mode === 'level')
  if (level >= 0) me.stars[S.id] = Math.max(me.stars[S.id] || 0, r.stars)
  const counted = S.mode === 'daily' && me.daily?.date !== S.id
  if (counted) me.daily = { date: S.id, net: r.net }
  saveMe()

  show('debrief')
  const won = S.target ? r.stars > 0 : r.net > 0
  $('d-title').textContent = S.over === 'limit' ? 'Walked off the floor' : won ? `Up ${cash(r.net)}` : r.net < -0.5 ? `Down ${cash(r.net)}` : `Even on the day`
  if (S.target && !won && r.net > 0.5) $('d-title').textContent = `Up ${cash(r.net)}, short of the target`
  $('d-sub').textContent = S.over === 'limit' ? `You hit the ${cash(S.loss)} loss limit in ${S.title.toLowerCase()}.` : S.mode === 'daily' ? (counted ? 'That is your official run for today.' : `Practice run. Your official result today is ${signed(me.daily.net)}.`) : won && level >= 0 && level < 7 ? `Day ${level + 2}, ${E.LEVELS[level + 1].title.toLowerCase()}, is open.` : won && level === 7 ? 'You made it through all eight days.' : S.target ? `The target was ${cash(S.target)}.` : `${E.MARKETS[S.market].name}, ${E.TAPES[S.tape].name.toLowerCase()} tape.`
  $('d-goals').innerHTML = r.goals.map((g) => `<div><span class="stars" role="img" aria-label="${g.ok ? 'Earned' : 'Missed'}">${stars(g.ok ? 1 : 0).match(/<svg.*?<\/svg>/)[0]}</span>${esc(g.text)}</div>`).join('')
  const avg = (v) => (v ? cash(v) : 'None')
  $('d-stats').innerHTML = [['Trades', r.count], ['Win rate', r.count ? `${Math.round(r.winRate * 100)}%` : 'None'], ['Average win', avg(r.avgWin)], ['Average loss', avg(r.avgLoss)], ['Profit factor', r.factor === Infinity ? 'No losses' : r.count ? r.factor.toFixed(2) : 'None'], ['Deepest dip', cash(r.maxDd)], ['Fees', cash(r.fees, 2)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')
  $('d-notes').innerHTML = r.notes.map((n) => `<li>${esc(n)}</li>`).join('')
  $('d-trades').innerHTML = S.trades.map((t) => `<div class="tc${t.side < 0 ? ' sh' : ''}"><b class="${t.pnl > 0 ? 'up' : 'down'}">${signed(t.pnl, 2)}</b>${t.side > 0 ? 'Bought' : 'Sold'} ${t.qty} at ${fmt(t.entry)}<br>${t.side > 0 ? 'Sold' : 'Bought'} at ${fmt(t.exit)}, ${esc(t.why)}<br>${clock(t.in)} to ${clock(t.out)}</div>`).join('') || '<p>No trades today.</p>'
  const nextLevel = level >= 0 && won && level < 7
  $('d-next').hidden = !nextLevel
  $('d-next').textContent = `Go to day ${level + 2}`
  $('d-next').onclick = () => brief(levelConfig(E.LEVELS[level + 1]))
  $('d-again').className = nextLevel ? 'line' : 'ink'
  $('d-copy').hidden = S.mode !== 'daily'
  $('d-copy').textContent = 'Copy result'
  curve()
}

function curve() {
  const el = $('d-curve'), w = el.clientWidth, h = 200, c = S.curve.map((v) => v - S.account)
  if (!w) return
  let hi = Math.max(...c, S.target || 0, 10), lo = Math.min(...c, 0)
  const pad = (hi - lo) * 0.12; hi += pad; lo -= pad
  const X = (i) => (i / Math.max(1, c.length - 1)) * w, Y = (v) => ((hi - v) / (hi - lo)) * h
  const pts = c.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' '), z = Y(0).toFixed(1)
  const rule = (v, t) => `<line x1="0" x2="${w}" y1="${Y(v)}" y2="${Y(v)}" stroke="#17130a" stroke-dasharray="${v ? '5 4' : ''}" stroke-opacity=".45"/><text x="0" y="${Y(v) - 6}" font-size="13" fill="#6a6250">${t}</text>`
  el.setAttribute('viewBox', `0 0 ${w} ${h}`)
  el.setAttribute('aria-label', `Equity ended ${signed(c[c.length - 1])}, best ${signed(Math.max(...c))}, worst ${signed(Math.min(...c))}`)
  el.innerHTML = `<clipPath id="ca"><rect width="${w}" height="${z}"/></clipPath><clipPath id="cb"><rect y="${z}" width="${w}" height="${h - z}"/></clipPath>` +
    [['ca', '#1546c4'], ['cb', '#cc1f2d']].map(([id, f]) => `<g clip-path="url(#${id})"><polygon points="0,${z} ${pts} ${w},${z}" fill="${f}" fill-opacity=".22"/><polyline points="${pts}" fill="none" stroke="${f}" stroke-width="2.5"/></g>`).join('') + rule(0, 'Start') + (S.target ? rule(S.target, `Target ${cash(S.target)}`) : '')
}
const curveSize = new ResizeObserver(() => { if (S?.over && !$('debrief').hidden) curve() })
curveSize.observe($('d-curve'))

/* ---------- controls */

$('p-market').innerHTML = Object.entries(E.MARKETS).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('')
$('p-tape').innerHTML = Object.entries(E.TAPES).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('')
$('practice').onsubmit = (e) => {
  e.preventDefault()
  const market = $('p-market').value, size = $('p-size').value, account = +$('p-account').value
  start({ mode: 'practice', title: `${E.MARKETS[market].name} practice`, market, size, tape: $('p-tape').value, bars: +$('p-bars').value, account, max: Math.max(1, Math.min(size === 'full' ? 20 : 50, Math.floor(account / E.MARKETS[market][size].margin))), seed: newSeed() })
}
$('days').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) brief(levelConfig(E.LEVELS[b.dataset.i])) }
$('daily').onclick = () => brief(dailyConfig())
$('resume').onclick = () => { const s = store.get('thepit.session'); if (s) { enter(s); go(false) } }
$('jackets').onclick = (e) => { const b = e.target.closest('[data-j]'); if (b) { me.jacket = +b.dataset.j; saveMe(); press(all('[data-j]'), (x) => x === b) } }
$('badge').oninput = (e) => { me.badge = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3); e.target.value = me.badge; saveMe() }
$('b-go').onclick = () => { $('brief').close(); start(pending) }
$('b-no').onclick = () => $('brief').close()

$('leave').onclick = () => {
  go(false)
  $('quittext').textContent = S.pos ? 'Your open position will be closed at the market if you end the day.' : `You are ${signed(S.balance - S.account)} on the day.`
  $('quit').showModal()
}
$('q-end').onclick = () => { $('quit').close(); E.finish(S, 'banked'); drain() }
$('q-save').onclick = () => { $('quit').close(); saveSession(); home() }
$('q-stay').onclick = () => { $('quit').close(); go(true) }

$('pause').onclick = () => go(!running)
$('sound').onclick = () => { me.sound = !me.sound; saveMe(); syncButtons() }
$('ha').onclick = () => { me.ha = !me.ha; saveMe(); syncButtons(); drawChart() }
$('live').onclick = () => chart.live()
$('play').addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const d = b.dataset
  if (d.speed) { speed = +d.speed; if (!running) go(true) }
  if (d.tf) { me.tf = +d.tf; chart.live() }
  if (d.ma) me.ma[d.ma] = !me.ma[d.ma]
  if (d.macd) me.macd = me.macd === +d.macd ? -1 : +d.macd
  if (d.tf || d.ma || d.macd) saveMe()
  if (d.type) { ticket.type = d.type; if (d.type !== 'market') $('price').value = E.snap(S, S.last - E.MARKETS[S.market].stop / 2) }
  if (d.tab) return setTab(d.tab)
  if (d.cancel) { E.cancelOrder(S, +d.cancel); after() }
  const dir = S.pos?.side, m = E.MARKETS[S.market]
  if ('addstop' in d) { E.setExit(S, 'sl', (dir > 0 ? S.bid : S.ask) - dir * (+$('stopd').value || m.stop)); after() }
  if ('addtarget' in d) { E.setExit(S, 'tp', (dir > 0 ? S.bid : S.ask) + dir * (+$('targetd').value || m.target)); after() }
  if (d.speed || d.tf || d.ma || d.macd || d.type) { syncButtons(); paint(true) }
  // After a mouse click, drop focus so Space pauses instead of repeating the last order.
  if (e.detail) b.blur()
})
$('ladder').addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const side = b.classList.contains('b') ? 1 : -1, price = +b.dataset.p, step = E.MARKETS[S.market].ladder
  const mine = S.orders.filter((o) => o.side === side && Math.round(o.price / step) === Math.round(price / step))
  if (mine.length) { mine.forEach((o) => E.cancelOrder(S, o.id)); say('Order cancelled'); return after() }
  const beyond = side > 0 ? price > S.ask : price < S.bid
  send(side, price, beyond ? 'stop' : 'limit')
})
$('ladder').onpointerenter = () => { ladderHover = true }
$('ladder').onpointerleave = () => { ladderHover = false }
$('buy').onclick = () => send(1)
$('sell').onclick = () => send(-1)
$('flat').onclick = act.flat
$('rev').onclick = act.rev
$('be').onclick = act.be
$('q-').onclick = () => act.qty(ticket.qty - 1)
$('q+').onclick = () => act.qty(ticket.qty + 1)

$('d-again').onclick = () => {
  const { market, size, tape, bars, length, account, target, loss, max, cal, mode, id, title } = S
  start({ market, size, tape, bars: length ?? bars, account, target, loss, max, cal, mode, id, title, seed: mode === 'daily' ? dailyConfig().seed : newSeed() })
}
$('d-home').onclick = home
$('d-copy').onclick = async () => {
  try { await navigator.clipboard.writeText(`The Pit, ${S.id}: ${signed(last.net)} in ${last.count} trades, ${Math.round(last.winRate * 100)}% winners`); $('d-copy').textContent = 'Copied' } catch { $('d-copy').textContent = 'Copy was blocked' }
}

addEventListener('keydown', (e) => {
  if ($('play').hidden || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
  if (e.target.matches('input:not([type=checkbox]),select')) { if (e.key === 'Enter' || e.key === 'Escape') e.target.blur(); return }
  const k = e.key.toLowerCase()
  if (k === ' ') { if (e.target.closest('button,input')) return; e.preventDefault(); go(!running) }
  else if (k === 'b') send(1)
  else if (k === 's') send(-1)
  else if (k === 'f') act.flat()
  else if (k === 'r' && S.pos) act.rev()
  else if (k === 'e' && S.pos) act.be()
  else if (k === 'escape') { E.cancelEntries(S); after() }
  else if (/^[1-9]$/.test(k)) act.qty(+k)
})
document.addEventListener('visibilitychange', () => { if (document.hidden && running) go(false) })
addEventListener('pagehide', () => { if (S && !$('play').hidden) saveSession() })
addEventListener('resize', () => { if (!$('play').hidden && S) setTab(getComputedStyle($('ladderbox')).display !== 'none' && tab === 'ladder' ? 'orders' : tab) })

function boot(data) {
  if (data?.session?.v === 1) { enter(data.session); go(false) } else home()
  requestAnimationFrame(loop)
}
const hot = window.claude?.hot
hot?.snapshot?.(() => ({ session: S && !S.over && !$('play').hidden ? S : null }))
hot?.ready ? hot.ready(boot) : boot(hot?.data)
