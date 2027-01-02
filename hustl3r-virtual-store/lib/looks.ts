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
  /** Finished artwork from /public/prints, by print area. Areas that are not listed stay bare cloth. */
  prints?: Record<string, string>;
  /** Show this side first. `both` says the other side is worth turning round for. */
  face?: 'back'; both?: boolean;
  /** Joggers hang from clips. */
  clips?: boolean;
  /** 0 is matte cloth, 1 is a sleek shell. */
  shine?: number;
}

const NAVY = '#1c2740', CREAM = '#efe6d2', TEAL = '#5fb3ad', INK = '#17181b', STEEL = '#b9bcc0';
const knit = (main: string, rib: string, more: Record<string, string> = {}) => ({ main, rib, collar: rib, neckseam: rib, ...more });
const tee = (shirt: string, prints: Record<string, string>, more: Partial<Look> = {}): Look => ({ model: 'tee', fabric: 'jersey', colors: knit(shirt, shirt), prints, ...more });
const cap = (main: string, brim = main, more: Record<string, string> = {}) => ({ main, brim, under: brim, button: brim, eyelet: main, band: INK, hole: '#0c0c0d', strap: main, metal: STEEL, ...more });
const bag = (main: string, panel = main, trim = INK) => ({ main, panel, strapmain: panel, strap: trim, piping: trim, tape: trim, teeth: STEEL, metal: STEEL });

export const LOOKS: Record<string, Look> = {
  'paper-cream': tee('#f2ede2', { tall: 'cp-green' }),
  'crew-slate': { model: 'crew', fabric: 'sweat', colors: knit('#2c3850', '#273248'), print: { art: 'crest', inks: [CREAM, TEAL, '#232d42'] } },
  'paper-brown': tee('#3a281c', { tall: 'cp-orange' }),
  'rose-purple': tee('#1f1256', { back: 'rose-sunset' }, { face: 'back' }),
  lemonade: tee('#17181c', { wide: 'cp-lemon' }),
  'rose-orange': tee('#fa620c', { rose: 'rose-garden', garden: 'badge-garden' }, { face: 'back', both: true }),
  'paper-sky': tee('#86b3e0', { tall: 'cp-blue' }),
  'varsity-crew': { model: 'varsity', fabric: 'sweat', colors: knit('#17181c', '#141519'), prints: { chest: 'v-chest', sleeve: 'v-sleeve' } },
  'varsity-jogger': { model: 'jogger', fabric: 'sweat', colors: { main: '#17181c', rib: '#141519', neckseam: '#0f0f10', cord: '#1d1e22', metal: '#2b2b2d' }, prints: { leg: 'v-leg', gold: 'v-gold' }, clips: true },
  creamsicle: tee('#d3cabb', { tall: 'cp-cream' }),
  'rose-royal': tee('#1f4a9e', { back: 'rose-royal', badge: 'badge' }, { face: 'back', both: true }),
  watermelon: tee('#2b9a49', { wide: 'cp-melon' }),
  'paper-black': tee('#1f2024', { tall: 'cp-grey' }),
  'rose-periwinkle': tee('#6274c4', { back: 'rose-sunset' }, { face: 'back' }),
  'sea-to-sea': tee('#17181c', { sea: 'sea' }),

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
};
