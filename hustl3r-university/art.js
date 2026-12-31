// 2D artwork: the logo, garments, signs and surface textures, all drawn to canvas.
const INK = { navy: '#1c2943', teal: '#3fc6bf', cream: '#f3ead2', brick: '#9a4a3c' };

function sheet(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}

// Repeatable "random" so the campus looks the same on every visit.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const between = (a, b) => a + (b - a) * rnd();

const logoPaths = Object.fromEntries(Object.entries(LOGO).map(([k, d]) => [k, new Path2D(d)]));

// Draws the crest (and the wordmark, if ink is given) w pixels wide with its top centre at x, y.
function drawLogo(g, x, y, w, ink) {
  const s = w / 763;
  g.save();
  g.translate(x - 411 * s, y - 122 * s);
  g.scale(s, s);
  g.fillStyle = INK.navy; g.fill(logoPaths.sil);
  g.fillStyle = INK.teal; g.fill(logoPaths.teal, 'evenodd');
  g.fillStyle = INK.cream; g.fill(logoPaths.crest, 'evenodd');
  if (ink) { g.fillStyle = ink; g.fill(logoPaths.word, 'evenodd'); g.fill(logoPaths.script, 'evenodd'); }
  g.restore();
}

const svgLogo = (full) =>
  `<path fill="#1c2943" d="${LOGO.sil}"/><path fill="#3fc6bf" fill-rule="evenodd" d="${LOGO.teal}"/>` +
  `<path fill="#f3ead2" fill-rule="evenodd" d="${LOGO.crest}${full ? LOGO.word + LOGO.script : ''}"/>`;
document.querySelectorAll('[data-crest]').forEach((e) => (e.innerHTML = svgLogo(false)));
document.querySelectorAll('[data-lockup]').forEach((e) => (e.innerHTML = svgLogo(true)));

function drawGarment({ kind, color, ink }) {
  return sheet(900, 900, (g) => {
    const tee = kind === 'tee';
    const body = new Path2D('M322 92C360 128 540 128 578 92L668 128C690 300 684 560 690 826C560 846 340 846 210 826C216 560 210 300 232 128Z');
    const arm = tee
      ? 'M236 126C180 152 130 220 92 330L206 392C222 350 232 320 236 290Z'
      : 'M236 126C170 158 142 250 122 400C104 540 84 660 74 776L168 792C186 680 208 560 232 430Z';
    const left = new Path2D(arm);
    const right = new Path2D();
    right.addPath(left, new DOMMatrix([-1, 0, 0, 1, 900, 0]));
    const all = new Path2D(); all.addPath(left); all.addPath(right); all.addPath(body);

    if (kind === 'hoodie') { // hood behind the shoulders
      g.fillStyle = color; g.beginPath(); g.ellipse(450, 104, 150, 84, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(16,24,44,.42)'; g.beginPath(); g.ellipse(450, 112, 104, 56, 0, 0, 7); g.fill();
    } else {
      g.fillStyle = color; g.beginPath(); g.ellipse(450, 98, 130, 26, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(16,24,44,.5)'; g.beginPath(); g.ellipse(450, 100, 112, 18, 0, 0, 7); g.fill();
    }
    g.fillStyle = color; g.fill(left); g.fill(right);
    g.save(); g.clip(all);
    // sleeves sit a shade darker than the body
    g.fillStyle = 'rgba(16,24,44,.16)'; g.fill(left); g.fill(right);
    g.fillStyle = color; g.fill(body);
    const fold = (d, w, a, light) => {
      g.strokeStyle = light ? `rgba(255,248,226,${a})` : `rgba(12,20,40,${a})`;
      g.lineWidth = w; g.lineCap = 'round'; g.filter = 'blur(9px)'; g.stroke(new Path2D(d)); g.filter = 'none';
    };
    fold('M232 300C250 480 236 640 226 800', 30, .28); fold('M668 300C652 480 664 640 676 800', 34, .34);
    fold('M300 700C330 740 320 780 340 830', 16, .22); fold('M560 690C540 740 566 780 552 830', 18, .22);
    fold('M250 170C300 230 300 260 290 330', 14, .16); fold('M640 170C600 230 604 270 616 340', 14, .2);
    fold('M330 720C356 770 350 790 368 830', 9, .2, 1); fold('M270 180C290 300 280 460 270 620', 16, .13, 1);
    if (!tee) {
      fold('M150 420C176 470 178 520 160 600', 16, .26); fold('M748 420C724 470 722 520 742 600', 18, .3);
      g.strokeStyle = 'rgba(12,20,40,.22)'; g.lineWidth = 3; // ribbed hem and cuffs
      for (let x = 214; x < 690; x += 11) { g.beginPath(); g.moveTo(x, 778); g.lineTo(x, 850); g.stroke(); }
      for (let i = 0; i < 9; i++) for (const m of [1, -1]) {
        const x = 80 + i * 11; g.beginPath();
        g.moveTo(450 + m * (x + 5 - 450), 728 + i * 1.6); g.lineTo(450 + m * (x - 450), 800); g.stroke();
      }
      g.lineWidth = 4; g.strokeStyle = 'rgba(12,20,40,.34)';
      g.stroke(new Path2D('M200 772C340 790 560 790 700 772'));
    } else {
      g.lineWidth = 3; g.strokeStyle = 'rgba(12,20,40,.3)';
      g.stroke(new Path2D('M200 804C340 824 560 824 700 804'));
    }
    g.lineWidth = 4; g.strokeStyle = 'rgba(12,20,40,.36)';
    g.stroke(new Path2D('M232 128C212 250 226 350 228 470M668 128C688 250 674 350 672 470'));
    g.restore();
    // collar
    g.strokeStyle = color; g.lineWidth = 26; g.stroke(new Path2D('M322 92C360 146 540 146 578 92'));
    g.strokeStyle = 'rgba(12,20,40,.34)'; g.lineWidth = 3;
    g.stroke(new Path2D('M312 100C352 162 548 162 588 100M334 86C372 128 528 128 566 86'));

    if (kind === 'hoodie') {
      g.strokeStyle = 'rgba(12,20,40,.4)'; g.lineWidth = 4;
      g.stroke(new Path2D('M312 770L330 660H570L588 770'));
      g.strokeStyle = INK.teal; g.lineWidth = 8; g.lineCap = 'round';
      g.stroke(new Path2D('M398 140C394 170 402 186 396 214M502 140C506 170 498 186 506 220'));
    }
    drawLogo(g, 450, kind === 'hoodie' ? 236 : 208, kind === 'hoodie' ? 340 : 372, ink);
    // clothespins
    for (const x of [300, 600]) {
      g.fillStyle = '#e0b98a'; g.fillRect(x - 9, 50, 18, 74);
      g.fillStyle = 'rgba(12,20,40,.45)'; g.fillRect(x - 1.5, 50, 3, 74); g.fillRect(x - 9, 78, 18, 5);
    }
  });
}

const brickTile = (base, w = 256, h = 256) => sheet(w, h, (g) => bricks(g, 0, 0, w, h, base, 32, 12.8));

function bricks(g, x0, y0, w, h, tones, bw, bh) {
  g.fillStyle = '#6d3a36'; g.fillRect(x0, y0, w, h);
  let row = 0;
  for (let y = y0; y < y0 + h; y += bh, row++) for (let x = x0 - (row % 2 ? bw / 2 : 0); x < x0 + w; x += bw) {
    g.fillStyle = tones[(rnd() * tones.length) | 0];
    g.fillRect(x + .7, y + .7, bw - 1.4, bh - 1.4);
  }
}
const WALL = ['#9a4a3c', '#a35243', '#91443a', '#8a4038', '#a85a48', '#97493d'];
const PAVE = ['#b06a56', '#a86250', '#b97762', '#9f5b4c', '#b57059'];

// A Georgian front: brick, white sash windows, stone band. Sizes in metres.
function drawFacade(w, h, { gap = 0, cols, rows = 2 }) {
  const s = 2048 / w;
  return sheet(2048, Math.round(h * s), (g, W, H) => {
    bricks(g, 0, 0, W, H, WALL, s * .3, s * .115);
    g.fillStyle = INK.cream;
    g.fillRect(0, H - s * .9, W, s * .9); g.fillRect(0, H * .5 - s * .12, W, s * .24);
    g.fillStyle = 'rgba(28,41,67,.22)';
    g.fillRect(0, 0, W, s * .7); g.fillRect(0, H * .5 + s * .12, W, s * .12);
    const cell = w / cols, fh = (h - .9) / rows;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = (c + .5) * cell; if (Math.abs(x - w / 2) < gap) continue;
      const ww = 1.35, wh = fh * .58, X = (x - ww / 2) * s, Y = (r * fh + fh * .24) * s;
      g.fillStyle = INK.cream; g.fillRect(X - s * .16, Y - s * .3, (ww + .32) * s, (wh + .46) * s);
      g.fillStyle = 'rgba(28,41,67,.3)'; g.fillRect(X - s * .16, Y + (wh + .16) * s, (ww + .32) * s, s * .1);
      const lit = rnd() < .16;
      const p = g.createLinearGradient(0, Y, 0, Y + wh * s);
      p.addColorStop(0, lit ? '#ffdca0' : '#31486b'); p.addColorStop(1, lit ? '#f6b878' : '#5f8f9f');
      g.fillStyle = p; g.fillRect(X, Y, ww * s, wh * s);
      g.fillStyle = INK.cream;
      for (let i = 1; i < 3; i++) g.fillRect(X + (i * ww * s) / 3 - s * .025, Y, s * .05, wh * s);
      for (let i = 1; i < 4; i++) g.fillRect(X, Y + (i * wh * s) / 4 - s * (i === 2 ? .045 : .025), ww * s, s * (i === 2 ? .09 : .05));
    }
  });
}

// Arched iron sign over the gates.
const drawArch = () => sheet(2048, 640, (g) => {
  const cx = 1024, cy = 1500, r = 1230, a = .80;
  g.lineCap = 'butt';
  const arc = (rad, w, c, k = a) => { g.beginPath(); g.arc(cx, cy, rad, -Math.PI / 2 - k, -Math.PI / 2 + k); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
  arc(r + 46, 212, INK.teal); arc(r + 46, 190, INK.navy);
  g.fillStyle = INK.cream; g.font = '142px Bevan, Georgia, serif'; g.textAlign = 'center';
  const t = 'HUSTL3R UNIVERSITY', sp = 7;
  const total = [...t].reduce((s, c) => s + g.measureText(c).width + sp, -sp);
  let u = -total / 2;
  for (const c of t) {
    const w = g.measureText(c).width;
    g.save(); g.translate(cx, cy); g.rotate((u + w / 2) / (r + 46)); g.fillText(c, 0, -r + 2); g.restore();
    u += w + sp;
  }
});

const drawSign = (text, w, h, size, bg, fg) => sheet(w, h, (g) => {
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
  g.fillStyle = fg; g.font = `${size}px Bevan, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, h * .53);
});

const drawBanner = (bg, ink) => sheet(256, 560, (g, w, h) => {
  g.fillStyle = bg; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(w / 2, h - 70); g.lineTo(0, h); g.fill();
  g.fillStyle = ink; g.fillRect(0, 24, w, 10); drawLogo(g, w / 2, 130, 214, ink);
});

const drawLeaves = () => sheet(256, 256, (g) => {
  for (let i = 0; i < 46; i++) {
    const a = rnd() * 6.3, r = Math.sqrt(rnd()) * 100;
    g.save(); g.translate(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); g.rotate(rnd() * 6.3);
    const v = 175 + rnd() * 80 | 0; g.fillStyle = `rgb(${v},${v},${v})`;
    g.beginPath(); g.ellipse(0, 0, between(15, 25), between(7, 11), 0, 0, 7); g.fill(); g.restore();
  }
});

const drawGrass = () => sheet(512, 512, (g) => {
  g.fillStyle = '#47796a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) {
    g.strokeStyle = ['#3c6b60', '#548a74', '#417264', '#619878'][(rnd() * 4) | 0]; g.lineWidth = 1.6;
    const x = rnd() * 512, y = rnd() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + between(-4, 4), y - between(4, 11)); g.stroke();
  }
});

const drawTreeline = () => sheet(2048, 256, (g) => {
  g.fillStyle = '#fff';
  for (let i = 0; i < 150; i++) {
    const x = rnd() * 2048, r = between(30, 68), y = 256 - between(20, 100);
    for (const o of [-2048, 0, 2048]) { g.beginPath(); g.arc(x + o, y, r, 0, 7); g.fill(); g.fillRect(x + o - r, y, 2 * r, 256); }
  }
});

const drawGlow = () => sheet(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,225,170,1)'); r.addColorStop(.25, 'rgba(255,200,130,.45)'); r.addColorStop(1, 'rgba(255,190,120,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});
