import { LOGO, WORDMARK } from './logo';

type Box = [x: number, y: number, w: number, h: number];
const numbers = (d: string) => (d.match(/-?[\d.]+/g) ?? []).map(Number);
const xs = (d: string) => numbers(d).filter((_, i) => i % 2 === 0), ys = (d: string) => numbers(d).filter((_, i) => i % 2 === 1);

/** The HU letters on their own: the crest shapes that sit inside the laurel. */
const HU = LOGO.crest.split('Z').filter((s) => s && Math.min(...xs(s)) > 190 && Math.max(...xs(s)) < 645).map((s) => s + 'Z').join('');
const bounds = (d: string): Box => { const x = xs(d), y = ys(d), l = Math.min(...x), t = Math.min(...y); return [l, t, Math.max(...x) - l, Math.max(...y) - t]; };
const HU_BOX = bounds(HU);

/** Draws an emblem centred in a w x h canvas. Inks: lettering, then accent, then backing. */
export function drawEmblem(g: CanvasRenderingContext2D, w: number, h: number, art: 'crest' | 'mono', [ink, second = ink, backing]: [string, string?, string?]) {
  const [x, y, bw, bh]: Box = art === 'mono' ? HU_BOX : [26, 118, 772, 740], s = Math.min(w / bw, h / bh) * .9;
  g.save(); g.translate(w / 2, h / 2); g.scale(s, s); g.translate(-x - bw / 2, -y - bh / 2);
  if (art === 'mono') { g.fillStyle = ink; g.fill(new Path2D(HU), 'evenodd'); } else {
    if (backing) { g.fillStyle = backing; g.fill(new Path2D(LOGO.sil)); g.fillStyle = second; g.fill(new Path2D(LOGO.teal), 'evenodd'); }
    g.fillStyle = ink; g.fill(new Path2D(LOGO.crest), 'evenodd');
    g.fillStyle = second; g.fill(new Path2D(WORDMARK), 'evenodd');
  }
  g.restore();
}
