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
const cap = (main: string, brim = main, more: Record<string, string> = {}) => ({ main, brim, under: brim, button: brim, eyelet: main, band: INK, hole: '#0c0c0d', ...more });

export const LOOKS: Record<string, Look> = {
  'paper-cream': tee('#f2ede2', { tall: 'cp-green' }),
  'crew-slate': { model: 'crew', fabric: 'sweat', colors: knit('#2c3850', '#273248'), print: { art: 'crest', inks: [CREAM, TEAL, '#232d42'] } },
  'paper-brown': tee('#3a281c', { tall: 'cp-orange' }),
  'rose-purple': tee('#1f1256', { back: 'rose-sunset', garden: 'badge-garden' }, { face: 'back', both: true }),
  lemonade: tee('#17181c', { wide: 'cp-lemon' }),
  'rose-orange': tee('#fa620c', { rose: 'rose-garden', garden: 'badge-garden' }, { face: 'back', both: true }),
  'paper-sky': tee('#86b3e0', { tall: 'cp-blue' }),
  'varsity-crew': { model: 'varsity', fabric: 'sweat', colors: knit('#17181c', '#141519'), prints: { chest: 'v-chest', sleeve: 'v-sleeve' } },
  'varsity-jogger': { model: 'jogger', fabric: 'sweat', colors: { main: '#17181c', rib: '#141519', neckseam: '#0f0f10', cord: '#2c2d33', metal: '#3a3a3e' }, prints: { legr: 'v-legr', legl: 'v-legl', gold: 'v-gold' }, clips: true },
  creamsicle: tee('#d3cabb', { tall: 'cp-cream' }),
  'rose-royal': tee('#1f4a9e', { back: 'rose-royal', badge: 'badge' }, { face: 'back', both: true }),
  watermelon: tee('#2b9a49', { wide: 'cp-melon' }),
  'paper-black': tee('#1f2024', { tall: 'cp-grey' }),
  'rose-periwinkle': tee('#6274c4', { back: 'rose-sunset', garden: 'badge-garden' }, { face: 'back', both: true }),
  'sea-to-sea': tee('#17181c', { sea: 'sea' }),

  'cap-blue': { model: 'cap', fabric: 'canvas', colors: cap('#2147a6'), print: { art: 'mono', inks: ['#f5f2ec'] } },
  'cap-red': { model: 'cap', fabric: 'canvas', colors: cap('#ab1f2a'), print: { art: 'mono', inks: ['#f5f2ec'] } },
  'cap-purple': { model: 'cap', fabric: 'canvas', colors: cap('#4b2f7f'), print: { art: 'mono', inks: ['#cdb9ea'] } },
  'cap-white-crest': { model: 'cap', fabric: 'canvas', colors: cap('#f1eee7'), print: { art: 'crest', inks: [NAVY, '#3f8f8a'] } },
  'cap-white': { model: 'cap', fabric: 'canvas', colors: cap('#f1eee7', INK), print: { art: 'mono', inks: [INK] } },
  'cap-green': { model: 'cap', fabric: 'cord', colors: cap('#2d5b3c'), print: { art: 'mono', inks: [CREAM] } },
  'cap-orange': { model: 'cap', fabric: 'canvas', colors: cap('#e8702a', '#4b2f7f'), print: { art: 'mono', inks: ['#4b2f7f'] } },
  'cap-black': { model: 'cap', fabric: 'canvas', colors: cap('#1a1b1e'), print: { art: 'mono', inks: [TEAL] } },

};
