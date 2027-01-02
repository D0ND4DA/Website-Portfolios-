export type Category = 'clothing' | 'caps' | 'bags';

export interface Product {
  id: string;
  name: string;
  colorway: string;
  category: Category;
  price: number;
  sizes: string[];
  /** Square transparent PNG in /public, used in the cart. Products without a 3D look (lib/looks.ts) are shown in the store from this picture too. */
  image: string;
  /** Width in the room, in metres, before it is picked. */
  size: number;
}

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: 'clothing', label: 'Clothing' },
  { id: 'caps', label: 'Caps' },
  { id: 'bags', label: 'Bags' },
];

const APPAREL = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const CAP = ['S/M', 'L/XL'];
const ONE = ['One size'];
const TEE = .89; // tees are cut slimmer than the sweats

type Row = [id: string, name: string, colorway: string, price: number, size?: number];
const line = (category: Category, sizes: string[], size: number, rows: Row[]): Product[] =>
  rows.map(([id, name, colorway, price, own]) => ({
    id, name, colorway, price, category, sizes, image: `/products/${id}.png`, size: own ?? size,
  }));

// Order matters: it is the order on each wall, left to right and top to bottom.
export const PRODUCTS: Record<Category, Product[]> = {
  clothing: line('clothing', APPAREL, 1.02, [
    ['paper-cream', 'Chasing Paper Tee', 'Cream/Forest/Gold', 35, TEE],
    ['crew-slate', 'Crest Crewneck', 'Slate Navy/Cream/Teal', 68],
    ['paper-brown', 'Chasing Paper Tee', 'Brown/Burnt Orange', 35, TEE],
    ['rose-purple', 'Rose Tee', 'Purple/Sunset', 35, TEE],
    ['lemonade', 'Lemonade Tee', 'Black/Lemon', 35, TEE],
    ['rose-orange', 'Rose Tee', 'Orange/Red/Green', 35, TEE],
    ['paper-sky', 'Chasing Paper Tee', 'Sky Blue/White', 35, TEE],
    ['varsity-crew', 'Gold Varsity Crewneck', 'Black/Gold/Red', 68],
    ['varsity-jogger', 'Gold Varsity Joggers', 'Black/Gold/Red', 58],
    ['creamsicle', 'Orange Creamsicle Float Tee', 'Sand/Orange', 35, TEE],
    ['rose-royal', 'Rose Tee', 'Royal Blue/Gold', 35, TEE],
    ['watermelon', 'Watermelon Tee', 'Green/White/Red', 35, TEE],
    ['paper-black', 'Chasing Paper Tee', 'Black/Grey/Gold', 35, TEE],
    ['rose-periwinkle', 'Rose Tee', 'Periwinkle/Sunset', 35, TEE],
    ['sea-to-sea', 'Sea to Sea Tee', 'Black/Green', 35, TEE],
  ]),
  caps: line('caps', CAP, .36, [
    ['cap-blue', 'Monogram Cap', 'Royal Blue/White', 32],
    ['cap-red', 'Monogram Cap', 'Varsity Red/White', 32],
    ['cap-purple', 'Monogram Cap', 'Court Purple/Lilac', 32],
    ['cap-white-crest', 'Crest Cap', 'White/Full Crest', 36],
    ['cap-white', 'Commencement Cap', 'White/Black', 34],
    ['cap-green', 'Groundskeeper Cap', 'Field Green/Cream', 34],
    ['cap-orange', 'Homecoming Two-Tone Cap', 'Orange/Purple', 38],
    ['cap-black', 'Night Class Cap', 'Black/Teal', 34],
  ]),
  bags: line('bags', ONE, .6, [
    ['cross-teal', 'Hall Pass Crossbody', 'Teal/Navy', 38, .5],
    ['cross-black', 'Hall Pass Crossbody', 'Black/White', 38, .5],
    ['cross-orange', 'Hall Pass Crossbody', 'Orange/White', 38, .5],
    ['pack-volt', 'Commuter Backpack', 'Volt/Graphite', 84],
    ['pack-blue', 'Commuter Backpack', 'Campus Blue/Navy', 84],
    ['pack-coral', 'Commuter Backpack', 'Coral/Brick', 84],
    ['pack-pink', 'Commuter Backpack', 'Soft Pink/Plum', 84],
    ['pack-white', 'Crest Backpack', 'White/Full Crest', 92],
    ['duffel-red', 'Away Game Duffel', 'Varsity Red/Black', 96, .7],
  ]),
};

export const ALL = Object.values(PRODUCTS).flat();
export const findProduct = (id: string) => ALL.find((p) => p.id === id);
export const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

/** Cloth and fit, by product name. Placeholder copy: replace it with the real spec before selling. */
const MADE: Record<string, [cloth: string, fit: string]> = {
  'Chasing Paper Tee': ['Cotton jersey', 'Regular, set-in sleeve'],
  'Lemonade Tee': ['Cotton jersey', 'Regular, set-in sleeve'],
  'Orange Creamsicle Float Tee': ['Cotton jersey', 'Regular, set-in sleeve'],
  'Watermelon Tee': ['Cotton jersey', 'Regular, set-in sleeve'],
  'Rose Tee': ['Cotton jersey, back print', 'Regular, set-in sleeve'],
  'Sea to Sea Tee': ['Cotton jersey', 'Regular, set-in sleeve'],
  'Crest Crewneck': ['Brushed-back cotton fleece', 'Relaxed through the body'],
  'Gold Varsity Crewneck': ['Brushed-back cotton fleece', 'Relaxed through the body'],
  'Gold Varsity Joggers': ['Brushed-back cotton fleece', 'Relaxed, ribbed cuff'],
  'Monogram Cap': ['Cotton twill', 'Six panels, adjustable strap'],
  'Crest Cap': ['Cotton twill', 'Six panels, adjustable strap'],
  'Commencement Cap': ['Cotton twill, contrast brim', 'Six panels, adjustable strap'],
  'Groundskeeper Cap': ['Cotton corduroy', 'Six panels, adjustable strap'],
  'Homecoming Two-Tone Cap': ['Cotton twill, contrast brim', 'Six panels, adjustable strap'],
  'Night Class Cap': ['Cotton twill', 'Six panels, adjustable strap'],
  'Hall Pass Crossbody': ['Coated canvas', 'Phone, keys, wallet'],
  'Commuter Backpack': ['Coated canvas', 'Fits a 15-inch laptop'],
  'Crest Backpack': ['Coated canvas', 'Fits a 15-inch laptop'],
  'Away Game Duffel': ['Coated canvas', 'Weekend size, carry-on'],
};
export const madeOf = (p: Product) => MADE[p.name];

/** The same piece in its other colours, in wall order. */
export const colours = (p: Product) => PRODUCTS[p.category].map((item, index) => ({ item, index })).filter(({ item }) => item.name === p.name);
