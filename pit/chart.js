// Candle chart: indicators, draggable order lines, pan and zoom.
import * as E from './engine.js'
import { fit } from './crowd.js'

const BUY = '#1546c4', SELL = '#cc1f2d', INK = '#17130a', MUTE = '#6a6250', RULE = '#eee7d6'
const MACDS = [[8, 22, 9], [12, 30, 12], [72, 200, 12]]
const MAS = [['v21', '#0b8f86'], ['v72', '#c25a00'], ['w200', '#7a3fb0']]
const AXIS = 74, FOOT = 22

/** act: { move(id, price), cancel(id), clock(bar) } */
export function createChart(canvas, act) {
  const view = { zoom: 8, back: 0 }
  let geo = null, hover = null, drag = null, hits = []
  const pointers = new Map()
  let pinch = 0

  function draw(s, opt) {
    const { g, w, h } = fit(canvas)
    if (w < 60 || h < 80) return {}
    g.font = '600 13px "Libre Franklin",sans-serif'
    g.textBaseline = 'middle'
    const plotW = w - AXIS
    const macdH = opt.macd >= 0 ? Math.max(56, h * 0.2) : 0
    const priceH = h - FOOT - macdH
    const raw = E.aggregate(s.bars, opt.tf)
    const bars = opt.ha ? E.heikinAshi(raw) : raw
    const n = bars.length, bw = view.zoom
    const count = Math.ceil(plotW / bw)
    view.back = Math.max(0, Math.min(view.back, n - 20))
    const lead = view.back ? 0 : 3
    const end = n - 1 - Math.round(view.back)
    const first = Math.max(0, end - count + 1)
    const X = (i) => plotW - (end - i + lead + 0.5) * bw

    let hi = -Infinity, lo = Infinity, vmax = 1
    for (let i = first; i <= end; i++) { hi = Math.max(hi, bars[i][1]); lo = Math.min(lo, bars[i][2]); vmax = Math.max(vmax, bars[i][4]) }
    const sd = E.MARKETS[s.market].sd
    // Keep the position and its exits in view when they are reasonably close.
    if (!view.back) for (const p of [...s.orders.map((o) => o.price), s.pos?.avg]) if (p && Math.abs(p - s.last) < sd * 14) { hi = Math.max(hi, p); lo = Math.min(lo, p) }
    const pad = Math.max((hi - lo) * 0.08, sd)
    hi += pad; lo -= pad
    const Y = (p) => 8 + ((hi - p) / (hi - lo)) * (priceH - 16)
    geo = { Y, inv: (y) => hi - ((y - 8) / (priceH - 16)) * (hi - lo), plotW, priceH }
    const dec = s.market === 'CL' ? 2 : s.market === 'GC' ? 1 : 2
    const fmt = (p) => p.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })

    // Grid
    const step = nice((hi - lo) / Math.max(3, priceH / 60))
    g.lineWidth = 1
    for (let p = Math.ceil(lo / step) * step; p < hi; p += step) {
      const y = Math.round(Y(p)) + 0.5
      g.strokeStyle = RULE; g.beginPath(); g.moveTo(0, y); g.lineTo(plotW, y); g.stroke()
      g.fillStyle = MUTE; g.textAlign = 'left'; g.fillText(fmt(p), plotW + 8, y)
    }
    const every = Math.max(1, Math.ceil(90 / bw / 5) * 5)
    g.textAlign = 'center'
    for (let i = first; i <= end; i++) {
      if (i % every) continue
      const x = X(i)
      if (x < 24 || x > plotW - 20) continue
      g.fillStyle = MUTE; g.fillText(act.clock(i * opt.tf - E.HISTORY_BARS), x, h - FOOT / 2)
    }
    // Overnight shading, up to the opening bell
    const open = E.HISTORY_BARS / opt.tf
    if (first < open) { g.fillStyle = '#f4b91a1c'; g.fillRect(0, 0, Math.min(plotW, X(Math.min(open, end + 1)) - bw / 2), h - FOOT) }

    g.save(); g.beginPath(); g.rect(0, 0, plotW, h); g.clip()
    // Volume
    for (let i = first; i <= end; i++) {
      const b = bars[i], v = (b[4] / vmax) * priceH * 0.14
      g.fillStyle = b[3] >= b[0] ? '#1546c42e' : '#cc1f2d2e'
      g.fillRect(X(i) - bw * 0.36, priceH - v, bw * 0.72, v)
    }
    // Candles
    for (let i = first; i <= end; i++) {
      const [o, hh, l, c] = bars[i], x = X(i)
      g.fillStyle = g.strokeStyle = c >= o ? BUY : SELL
      g.beginPath(); g.moveTo(x, Y(hh)); g.lineTo(x, Y(l)); g.stroke()
      g.fillRect(x - bw * 0.36, Math.min(Y(o), Y(c)), Math.max(1, bw * 0.72), Math.max(1, Math.abs(Y(o) - Y(c))))
    }
    // Averages
    const line = (vals, y, color, width = 2) => {
      g.strokeStyle = color; g.lineWidth = width; g.beginPath()
      let pen = false
      for (let i = first; i <= end; i++) { if (vals[i] == null) continue; pen ? g.lineTo(X(i), y(vals[i])) : g.moveTo(X(i), y(vals[i])); pen = true }
      g.stroke(); g.lineWidth = 1
    }
    const calc = { v21: () => E.vwma(bars, 21), v72: () => E.vwma(bars, 72), w200: () => E.wma(bars, 200) }
    g.save(); g.beginPath(); g.rect(0, 0, plotW, priceH); g.clip()
    for (const [id, color] of MAS) if (opt.ma[id]) line(calc[id](), Y, color)
    g.restore()

    // MACD pane; the sign of every MACD is returned for the toolbar lights.
    const all = MACDS.map((m) => E.macd(bars, ...m))
    if (opt.macd >= 0) {
      const m = all[opt.macd]
      // Lines and histogram are scaled separately: the slow MACD sits so far from
      // zero that a shared scale would flatten both.
      let mx = 1e-9, top = -Infinity, low = Infinity
      for (let i = first; i <= end; i++) { mx = Math.max(mx, Math.abs(m[i].hist)); top = Math.max(top, m[i].line, m[i].signal); low = Math.min(low, m[i].line, m[i].signal) }
      const mid = priceH + macdH / 2, HY = (v) => mid - (v / mx) * (macdH / 2 - 6)
      const MY = (v) => priceH + 6 + ((top - v) / (top - low || 1)) * (macdH - 12)
      g.strokeStyle = '#cfc5a9'; g.beginPath(); g.moveTo(0, priceH + 0.5); g.lineTo(plotW, priceH + 0.5); g.stroke()
      for (let i = first; i <= end; i++) { g.fillStyle = m[i].hist >= 0 ? '#1546c480' : '#cc1f2d80'; g.fillRect(X(i) - bw * 0.36, Math.min(mid, HY(m[i].hist)), bw * 0.72, Math.max(1, Math.abs(HY(m[i].hist) - mid))) }
      line(m.map((v) => v.line), MY, INK, 1.5)
      line(m.map((v) => v.signal), MY, '#c25a00', 1.5)
    }

    // Fills
    for (const f of s.fills) {
      const x = X(Math.floor(f.bar / opt.tf)), y = Y(f.price)
      if (x < -10 || x > plotW + 10) continue
      g.fillStyle = f.side > 0 ? BUY : SELL; g.strokeStyle = '#fff'; g.lineWidth = 1.5
      g.beginPath(); g.moveTo(x, y); g.lineTo(x - 7, y + 11 * f.side); g.lineTo(x + 7, y + 11 * f.side); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 1
    }
    // News
    for (const nw of s.wire) {
      const x = X(Math.floor((nw.bar + E.HISTORY_BARS) / opt.tf))
      if (x < 0 || x > plotW) continue
      g.fillStyle = INK; g.fillRect(x - 5, 4, 10, 13); g.fillStyle = '#fff'; g.fillRect(x - 3, 7, 6, 1.5); g.fillRect(x - 3, 10.5, 6, 1.5)
    }
    g.restore()

    const tag = (p, color, text = fmt(p)) => {
      const y = Y(p)
      if (y < 0 || y > priceH) return
      g.fillStyle = color; g.fillRect(plotW, y - 10, AXIS, 20)
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(text, plotW + 8, y + 0.5)
    }
    const hline = (p, color, dash) => { const y = Math.round(Y(p)) + 0.5; g.strokeStyle = color; g.setLineDash(dash); g.beginPath(); g.moveTo(0, y); g.lineTo(plotW, y); g.stroke(); g.setLineDash([]) }

    hline(s.last, '#17130a55', [2, 3])
    tag(s.last, INK)

    // Position and orders
    hits = []
    const { pv } = E.spec(s)
    const label = (p, color, text, id) => {
      const y = Y(p)
      if (y < 0 || y > priceH) return
      hline(p, color, id ? [7, 4] : [])
      const tw = g.measureText(text).width + 16, x = id ? 86 : 8 // orders sit beside the entry label, not on it
      g.fillStyle = color; g.fillRect(x, y - 11, tw, 22)
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(text, x + 8, y + 0.5)
      if (id) {
        g.fillStyle = '#fff'; g.fillRect(x + tw, y - 11, 24, 22); g.strokeStyle = color; g.strokeRect(x + tw, y - 10.5, 24, 21)
        g.beginPath(); g.moveTo(x + tw + 8, y - 4); g.lineTo(x + tw + 16, y + 4); g.moveTo(x + tw + 16, y - 4); g.lineTo(x + tw + 8, y + 4); g.lineWidth = 2; g.stroke(); g.lineWidth = 1
        hits.push({ id, y, x0: x + tw, x1: x + tw + 24 })
      }
      tag(p, color)
    }
    if (s.pos) label(s.pos.avg, INK, `${s.pos.side > 0 ? 'Long' : 'Short'} ${s.pos.qty}`)
    for (const o of s.orders) {
      const color = o.side > 0 ? BUY : SELL
      const cash = o.role && s.pos ? (o.price - s.pos.avg) * s.pos.side * s.pos.qty * pv : 0
      const money = `${cash < 0 ? '−' : '+'}$${Math.abs(cash).toFixed(0)}`
      label(o.price, color, o.role ? `${o.role === 'sl' ? (o.trail ? 'Trailing stop' : 'Stop') : 'Target'} ${money}` : `${o.side > 0 ? 'Buy' : 'Sell'} ${o.qty} ${o.type}`, o.id)
    }

    // Crosshair
    if (hover && !drag && hover.x < plotW && hover.y < priceH) {
      const i = Math.max(first, Math.min(end, Math.round(end - (plotW - hover.x) / bw + lead + 0.5)))
      const b = bars[i], x = X(i)
      g.strokeStyle = '#17130a44'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h - FOOT); g.moveTo(0, hover.y); g.lineTo(plotW, hover.y); g.stroke()
      tag(geo.inv(hover.y), MUTE, fmt(E.snap(s, geo.inv(hover.y))))
      const t = `Open ${fmt(b[0])}  High ${fmt(b[1])}  Low ${fmt(b[2])}  Close ${fmt(b[3])}`
      const tw = g.measureText(t).width
      if (tw < plotW - 20) { g.fillStyle = '#ffffffe6'; g.fillRect(6, 20, tw + 10, 20); g.fillStyle = INK; g.textAlign = 'left'; g.fillText(t, 11, 30) }
    }
    return { signs: all.map((m) => Math.sign(m[n - 1].hist)), panned: view.back > 0 }
  }

  const at = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const near = (p, touch) => hits.filter((q) => Math.abs(q.y - p.y) < (touch ? 18 : 9) && p.x < geo.plotW).sort((a, b) => Math.abs(a.y - p.y) - Math.abs(b.y - p.y))[0]

  canvas.addEventListener('pointerdown', (e) => {
    if (!geo) return
    const p = at(e), touch = e.pointerType !== 'mouse'
    pointers.set(e.pointerId, p)
    canvas.setPointerCapture(e.pointerId)
    if (pointers.size === 2) { drag = null; pinch = spread(); return }
    const line = near(p, touch)
    if (line && p.x >= line.x0 - (touch ? 8 : 0) && p.x <= line.x1 + (touch ? 8 : 0)) { act.cancel(line.id); return }
    drag = line ? { id: line.id } : { x: p.x, back: view.back }
    hover = p
  })
  canvas.addEventListener('pointermove', (e) => {
    const p = at(e)
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, p)
    if (pointers.size === 2) { const d = spread(); zoom(d / pinch); pinch = d; return }
    hover = p
    if (drag?.id) act.move(drag.id, geo.inv(p.y))
    else if (drag) view.back = Math.max(0, drag.back + (p.x - drag.x) / view.zoom)
    else if (geo) canvas.style.cursor = near(p) ? 'ns-resize' : 'crosshair'
  })
  const up = (e) => { pointers.delete(e.pointerId); drag = null; if (e.pointerType !== 'mouse') hover = null }
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('pointerleave', () => { hover = null })
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault()
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) view.back = Math.max(0, view.back - e.deltaX / view.zoom)
    else zoom(Math.exp(-e.deltaY * 0.0015))
  }, { passive: false })
  canvas.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: 5, ArrowRight: -5 }[e.key]
    if (k) { view.back = Math.max(0, view.back + k); e.preventDefault() }
    if (e.key === '+' || e.key === '=') zoom(1.2)
    if (e.key === '-') zoom(1 / 1.2)
  })
  const spread = () => { const [a, b] = [...pointers.values()]; return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }
  const zoom = (f) => { view.zoom = Math.max(2.5, Math.min(26, view.zoom * f)) }

  return { draw, live: () => { view.back = 0 } }
}

function nice(v) {
  const p = 10 ** Math.floor(Math.log10(v)), f = v / p
  return (f < 1.5 ? 1 : f < 3.5 ? 2.5 : f < 7.5 ? 5 : 10) * p
}
