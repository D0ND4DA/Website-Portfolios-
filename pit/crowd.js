// The traders. A blue card in the air is a buyer, a red card a seller; how many
// of each, and how hard they wave, comes straight from the market's order flow.

export const JACKETS = [
  { name: 'Clerk teal', c: '#0b8f86', p: 'plain', stars: 0 },
  { name: 'Navy pinstripe', c: '#22305f', p: 'stripe', c2: '#8fa3e0', stars: 0 },
  { name: 'Orchid', c: '#8c3f9e', p: 'plain', stars: 3 },
  { name: 'Red check', c: '#c8372d', p: 'check', c2: '#ffffff', stars: 6 },
  { name: 'Lime stripe', c: '#7fae1c', p: 'stripe', c2: '#17130a', stars: 10 },
  { name: 'Racing flag', c: '#ffffff', p: 'check', c2: '#17130a', stars: 15 },
  { name: 'Hot pink', c: '#ee4b91', p: 'stripe', c2: '#ffe14a', stars: 20 },
  { name: 'Legend', c: '#17130a', p: 'check', c2: '#f4b91a', stars: 24 },
]
const CROWD = [
  ['#0b8f86', 'plain'], ['#c8502d', 'stripe', '#ffd9a8'], ['#22305f', 'plain'], ['#8c3f9e', 'stripe', '#e3b8ee'], ['#ffffff', 'stripe', '#c8372d'],
  ['#4d8a3a', 'plain'], ['#d9477f', 'plain'], ['#2f7fc1', 'check', '#ffffff'], ['#5a4632', 'stripe', '#d8b98d'], ['#e8e2d2', 'plain'],
]
const SKIN = ['#f3cfae', '#d9a273', '#a86d42', '#7a4a2b', '#f0bd94', '#5c3620']
const HAIR = ['#2a1d14', '#5c3a1e', '#8d8579', '#17130a', '#b0702a', '#d8d2c6']
const hash = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }

/** One trader. (x, y) is the middle of the jacket hem, k the scale. */
export function drawTrader(g, x, y, k, o) {
  g.save()
  g.translate(x, y)
  g.scale(k, k)
  g.lineCap = g.lineJoin = 'round'
  g.strokeStyle = '#17130a'

  const wave = o.wave || 0
  const arm = (sx, ex, ey, hx, hy) => {
    g.beginPath(); g.moveTo(sx, -44); g.quadraticCurveTo(ex, ey, hx, hy)
    g.strokeStyle = '#17130a'; g.lineWidth = 13; g.stroke()
    g.strokeStyle = o.jacket[0]; g.lineWidth = 10; g.stroke()
  }
  const hand = (hx, hy, spread) => {
    g.strokeStyle = o.skin
    g.lineWidth = 3
    for (let i = -1.5; i <= 1.5; i++) { g.beginPath(); g.moveTo(hx + i * 1.6, hy); g.lineTo(hx + i * spread, hy - 11); g.stroke() }
    g.fillStyle = o.skin
    g.beginPath(); g.arc(hx, hy - 1, 5, 0, 7); g.fill()
  }

  // Card hand up, other arm up only when the pit is busy.
  const top = -96 - wave * 7
  if (o.side) {
    arm(17, 32, -62, 24 + wave * 3, top + 14)
    if (o.busy) arm(-17, -34, -58, -27 - wave * 3, -84 + wave * 6)
  } else { arm(17, 25, -30, 19, -12); arm(-17, -25, -30, -19, -12) }

  // Jacket
  g.beginPath()
  g.moveTo(-20, 4); g.lineTo(-22, -40); g.quadraticCurveTo(-21, -51, -9, -52); g.lineTo(9, -52)
  g.quadraticCurveTo(21, -51, 22, -40); g.lineTo(20, 4); g.closePath()
  g.fillStyle = o.jacket[0]; g.fill()
  g.save(); g.clip()
  g.strokeStyle = g.fillStyle = o.jacket[2] || '#fff'
  if (o.jacket[1] === 'stripe') { g.lineWidth = 2; for (let i = -18; i <= 18; i += 6) { g.beginPath(); g.moveTo(i, -54); g.lineTo(i, 6); g.stroke() } }
  if (o.jacket[1] === 'check') for (let i = -4; i < 4; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2 === 0) g.fillRect(i * 6, -54 + j * 6, 6, 6)
  g.restore()
  g.strokeStyle = '#17130a'; g.lineWidth = 1.6; g.stroke()
  // Shirt and tie
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-9, -53); g.lineTo(0, -26); g.lineTo(9, -53); g.fill()
  g.fillStyle = o.tie; g.beginPath(); g.moveTo(-3, -51); g.lineTo(3, -51); g.lineTo(2, -46); g.lineTo(3.5, -33); g.lineTo(0, -27); g.lineTo(-3.5, -33); g.lineTo(-2, -46); g.fill()
  // Badge
  g.fillStyle = '#fff'; g.fillRect(-19, -26, 17, 11)
  g.lineWidth = 1; g.strokeRect(-19, -26, 17, 11)
  if (o.badge) { g.fillStyle = '#17130a'; g.font = '800 9px "Big Shoulders",Impact,sans-serif'; g.textAlign = 'center'; g.fillText(o.badge, -10.5, -17.3) }

  // Head
  g.fillStyle = o.skin; g.fillRect(-4.5, -58, 9, 8)
  g.beginPath(); g.ellipse(0, -68, 11.5, 13.5, 0, 0, 7); g.fill()
  g.fillStyle = o.hair
  g.beginPath(); g.ellipse(0, -73, 12.4, 10.5, 0, Math.PI, 0); g.quadraticCurveTo(6, o.style > 0.5 ? -76 : -80, -12.4, -73); g.fill()
  if (o.style > 0.78) { g.fillRect(-13, -74, 4, 17); g.fillRect(9, -74, 4, 17) }
  g.fillStyle = '#17130a'
  for (const e of [-4.5, 4.5]) { g.beginPath(); g.arc(e, -69, 1.5, 0, 7); g.fill() }
  if (o.style < 0.25) { g.lineWidth = 1.2; g.strokeRect(-8, -72, 6.5, 5.5); g.strokeRect(1.5, -72, 6.5, 5.5) }
  g.lineWidth = 1.8; g.beginPath()
  if (o.mood < 0) { g.arc(0, -57.5, 3.6, Math.PI * 1.15, Math.PI * 1.85); g.stroke() }
  else if (o.side && o.shout) { g.fillStyle = '#6b1a1a'; g.ellipse(0, -61, 3.6, 2.6 + Math.abs(wave) * 2, 0, 0, 7); g.fill() }
  else { g.arc(0, -64, 4, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke() }

  if (o.side) {
    const hx = 24 + wave * 3
    g.save(); g.translate(hx, top + 1); g.rotate(0.12 + wave * 0.12)
    g.fillStyle = o.side > 0 ? '#1546c4' : '#cc1f2d'; g.fillRect(-8, -21, 16, 21)
    g.strokeStyle = '#fff'; g.lineWidth = 1.4
    for (const l of [-16, -11.5, -7]) { g.beginPath(); g.moveTo(-5, l); g.lineTo(5, l); g.stroke() }
    g.restore()
    hand(hx, top + 12, 2.2)
    if (o.busy) hand(-27 - wave * 3, -84 + wave * 6, 3.6)
  } else { hand(19, -8, 1.8); hand(-19, -8, 1.8) }
  g.restore()
}

/** Fits a canvas to its box at device resolution. Returns the context in CSS pixels. */
export function fit(canvas) {
  const d = Math.min(2, window.devicePixelRatio || 1)
  const w = canvas.clientWidth, h = canvas.clientHeight
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = Math.round(w * d); canvas.height = Math.round(h * d)
  }
  const g = canvas.getContext('2d')
  g.setTransform(d, 0, 0, d, 0, 0)
  g.clearRect(0, 0, w, h)
  return { g, w, h }
}

const paper = []
export function throwPaper(n) {
  for (let i = 0; i < n; i++) paper.push({ x: Math.random(), y: 1, vx: (Math.random() - 0.5) * 0.004, vy: -0.022 - Math.random() * 0.02, r: Math.random() * 6, c: ['#fff', '#1546c4', '#cc1f2d'][i % 3] })
  if (paper.length > 160) paper.splice(0, paper.length - 160)
}

/** o: flow -1..1, heat, t seconds, me {jacket, badge, side, mood}, still */
export function drawCrowd(canvas, o) {
  const { g, w, h } = fit(canvas)
  if (!w) return
  const buyers = 0.5 + o.flow * 0.5
  const rows = 3
  const k = h / 205
  const busy = Math.min(1, 0.35 + o.heat * 0.3)
  for (let r = 0; r < rows; r++) {
    const s = k * (0.86 + r * 0.13)
    const y = h * (0.62 + r * 0.19)
    // Pit steps
    g.fillStyle = ['#e6a80a', '#dc9a00', '#c98900'][r]
    g.fillRect(0, y - 6 * k, w, h)
    const gap = 60 * s
    const n = Math.ceil(w / gap) + 1
    const off = (w - (n - 1) * gap) / 2 + (r % 2 ? gap / 2 : 0)
    for (let i = r % 2 ? -1 : 0; i < n; i++) {
      const id = r * 100 + i + 7
      const x = off + i * gap
      const mine = r === rows - 1 && i === Math.floor((n - 1) / 2) && o.me
      const h1 = hash(id), h2 = hash(id * 3.3), h3 = hash(id * 7.7)
      const wave = o.still ? 0 : Math.sin(o.t * (3 + busy * 7) * (0.8 + h2 * 0.5) + h1 * 6.3) * busy
      if (mine) {
        g.fillStyle = '#17130a'; g.beginPath(); g.ellipse(x, y + 4 * s, 34 * s, 7 * s, 0, 0, 7); g.fill()
        drawTrader(g, x, y, s * 1.2, { jacket: o.me.jacket, badge: o.me.badge, skin: '#d9a273', hair: '#2a1d14', tie: '#17130a', style: 0.6, side: o.me.side, mood: o.me.mood, shout: true, wave })
        continue
      }
      const j = CROWD[Math.floor(h3 * CROWD.length)]
      drawTrader(g, x + (h1 - 0.5) * 12 * s, y + Math.abs(wave) * -3 * s, s, {
        jacket: j, skin: SKIN[Math.floor(h1 * 6)], hair: HAIR[Math.floor(h2 * 6)], tie: h2 > 0.5 ? '#c8372d' : '#22305f', style: h2,
        side: h3 * 7 % 1 < 0.12 + (1 - busy) * 0.25 ? 0 : h1 < buyers ? 1 : -1, busy: busy * 0.8 > h2, shout: h1 * 5 % 1 < busy, wave, mood: 1,
      })
    }
  }
  for (let i = paper.length - 1; i >= 0; i--) {
    const p = paper[i]
    p.x += p.vx; p.y += p.vy; p.vy += 0.0011; p.r += 0.1
    if (p.y > 1.1 || o.still) { paper.splice(i, 1); continue }
    g.save(); g.translate(p.x * w, p.y * h); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-5, -3.5, 10, 7); g.restore()
  }
}
