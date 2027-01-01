/**
 * How each product is made: which 3D pattern it is cut from, its cloth, and a colour for every part.
 * A product with no entry here is shown from its picture instead (see data/products.ts).
 */
export type Fabric = 'jersey' | 'sweat' | 'fleece' | 'cord' | 'canvas';
export interface Look {
  model: string;
  fabric: Fabric;
  /** Part name -> colour. `main` also covers any part that is not listed. */
  colors: Record<string, string>;
  /** `crest` is the full emblem; `mono` is the HU monogram. Colours: ink, then second ink, then outline. */
  print?: { art: 'crest' | 'mono'; inks: [string, string?, string?] };
  /** 0 is matte cloth, 1 is a sleek shell. */
  shine?: number;
}

const NAVY = '#1c2740', CREAM = '#efe6d2', TEAL = '#5fb3ad', INK = '#17181b', STEEL = '#b9bcc0';
const knit = (main: string, rib: string, more: Record<string, string> = {}) => ({ main, rib, collar: rib, neckseam: rib, ...more });
const zip = { tape: INK, teeth: STEEL, metal: STEEL };
const cap = (main: string, brim = main, more: Record<string, string> = {}) => ({ main, brim, under: brim, button: brim, eyelet: main, band: INK, hole: '#0c0c0d', strap: main, metal: STEEL, ...more });
const bag = (main: string, panel = main, trim = INK) => ({ main, panel, strapmain: panel, strap: trim, piping: trim, tape: trim, teeth: STEEL, metal: STEEL });

export const LOOKS: Record<string, Look> = {
  'tee-white': { model: 'tee', fabric: 'jersey', colors: knit('#f3f0ea', '#f3f0ea', { collar: NAVY, neckseam: NAVY }), print: { art: 'crest', inks: [NAVY, NAVY] } },
  'crew-slate': { model: 'crew', fabric: 'sweat', colors: knit('#2c3850', '#273248'), print: { art: 'crest', inks: [CREAM, TEAL, '#232d42'] } },
  'fullzip-red': { model: 'fullzip', fabric: 'sweat', colors: knit('#b3202b', INK, zip), print: { art: 'mono', inks: [INK] } },
  'longsleeve-neon': { model: 'run', fabric: 'jersey', colors: knit('#9fe03a', '#1f4d33'), print: { art: 'mono', inks: ['#1f4d33'] }, shine: .25 },
  'crew-royal': { model: 'crew-mono', fabric: 'sweat', colors: knit('#2147a6', '#1d3f95'), print: { art: 'mono', inks: ['#f5f2ec'] } },
  'puffer-orange': { model: 'puffer', fabric: 'canvas', colors: knit('#ee6a1c', '#ee6a1c', { collarmain: '#33363b', ...zip, tape: '#33363b' }), print: { art: 'mono', inks: ['#33363b'] }, shine: .75 },
  'hoodie-sky': { model: 'hoodie', fabric: 'sweat', colors: knit('#9dbfdd', '#93b6d6', { cord: NAVY, metal: STEEL }), print: { art: 'crest', inks: [NAVY, NAVY] } },
  'coach-brown': { model: 'coach', fabric: 'cord', colors: { main: '#6b4731', collarmain: '#6b4731', neckseam: '#4f3322', snap: CREAM }, print: { art: 'mono', inks: [CREAM] } },
  'lined-volt': { model: 'windrunner', fabric: 'canvas', colors: { main: '#1d1e21', collarmain: '#c8e233', neckseam: '#c8e233', tape: '#c8e233', teeth: '#2b2c30', metal: '#c8e233' }, print: { art: 'mono', inks: ['#c8e233'] }, shine: .5 },
  'halfzip-green': { model: 'halfzip', fabric: 'fleece', colors: { main: '#21472f', rib: '#1c3d28', collarmain: '#21472f', neckseam: CREAM, tape: CREAM, teeth: STEEL, metal: STEEL }, print: { art: 'mono', inks: [CREAM] } },

  'cap-blue': { model: 'cap', fabric: 'canvas', colors: cap('#2147a6'), print: { art: 'mono', inks: ['#f5f2ec'] } },
  'cap-red': { model: 'cap', fabric: 'canvas', colors: cap('#ab1f2a'), print: { art: 'mono', inks: ['#f5f2ec'] } },
  'cap-purple': { model: 'cap', fabric: 'canvas', colors: cap('#4b2f7f'), print: { art: 'mono', inks: ['#cdb9ea'] } },
  'cap-white-crest': { model: 'cap', fabric: 'canvas', colors: cap('#f1eee7'), print: { art: 'crest', inks: [NAVY, '#3f8f8a'] } },
  'cap-white': { model: 'cap', fabric: 'canvas', colors: cap('#f1eee7', INK), print: { art: 'mono', inks: [INK] } },
  'cap-green': { model: 'cap', fabric: 'cord', colors: cap('#2d5b3c'), print: { art: 'mono', inks: [CREAM] } },
  'cap-orange': { model: 'cap', fabric: 'canvas', colors: cap('#e8702a', '#4b2f7f'), print: { art: 'mono', inks: ['#4b2f7f'] } },
  'cap-black': { model: 'cap', fabric: 'canvas', colors: cap('#1a1b1e'), print: { art: 'mono', inks: [TEAL] } },

  'cross-teal': { model: 'cross', fabric: 'canvas', colors: bag('#3f8f8a', '#3f8f8a', NAVY), print: { art: 'mono', inks: [NAVY] }, shine: .3 },
  'cross-black': { model: 'cross', fabric: 'canvas', colors: bag('#1d1e21', '#1d1e21', '#2a2b2f'), print: { art: 'mono', inks: ['#f5f2ec'] }, shine: .3 },
  'cross-orange': { model: 'cross', fabric: 'canvas', colors: bag('#e8702a', '#e8702a', '#ece7dc'), print: { art: 'mono', inks: ['#f5f2ec'] }, shine: .3 },
  'pack-volt': { model: 'pack', fabric: 'canvas', colors: bag('#bfd92f', '#bfd92f', '#33363b'), print: { art: 'mono', inks: ['#33363b'] }, shine: .3 },
  'pack-blue': { model: 'pack', fabric: 'canvas', colors: bag('#2a55b8', '#2a55b8', NAVY), print: { art: 'mono', inks: ['#f5f2ec'] }, shine: .3 },
  'pack-coral': { model: 'pack', fabric: 'canvas', colors: bag('#ee7560', '#ee7560', '#8c3527'), print: { art: 'mono', inks: ['#8c3527'] }, shine: .3 },
  'pack-pink': { model: 'pack', fabric: 'canvas', colors: bag('#eebac3', '#eebac3', '#6b2f4c'), print: { art: 'mono', inks: ['#6b2f4c'] }, shine: .3 },
  'pack-white': { model: 'pack', fabric: 'canvas', colors: bag('#f0ece4', '#f0ece4', NAVY), print: { art: 'crest', inks: [NAVY, '#3f8f8a'] }, shine: .3 },
  'duffel-red': { model: 'duffel', fabric: 'canvas', colors: bag('#a81e29', '#a81e29', INK), print: { art: 'mono', inks: ['#f5f2ec'] }, shine: .3 },

  // Shoes carry their colours in a painted texture: /models/{product id}.jpg
  // `main` here is only the swatch on the product card.
  ...Object.fromEntries(Object.entries({
    'shoe-court-white': '#e9e6df', 'shoe-run-volt': '#c3e02a', 'shoe-high-red': '#b81f2c', 'shoe-run-blue': '#1f46a8', 'shoe-court-navy': '#1d2b49',
    'shoe-run-pink': '#e9b3bd', 'shoe-high-black': '#1f2023', 'shoe-court-green': '#2c6a45', 'shoe-run-orange': '#e8702a',
  }).map(([id, main]) => [id, { model: 'shoe', fabric: 'jersey', colors: { main } } as Look])),
};
