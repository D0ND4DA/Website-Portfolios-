export type Category = 'clothing' | 'caps' | 'bags' | 'shoes';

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
  { id: 'shoes', label: 'Shoes' },
];

const APPAREL = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const CAP = ['S/M', 'L/XL'];
const SHOE = ['7', '8', '9', '10', '11', '12'];
const ONE = ['One size'];

type Row = [id: string, name: string, colorway: string, price: number, size?: number];
const line = (category: Category, sizes: string[], size: number, rows: Row[]): Product[] =>
  rows.map(([id, name, colorway, price, own]) => ({
    id, name, colorway, price, category, sizes, image: `/products/${id}.png`, size: own ?? size,
  }));

// Order matters: it is the order on each wall, left to right and top to bottom.
export const PRODUCTS: Record<Category, Product[]> = {
  clothing: line('clothing', APPAREL, 1.02, [
    ['tee-white', 'Freshman Tee', 'White/Navy', 34],
    ['crew-slate', 'Crest Crewneck', 'Slate Navy/Cream/Teal', 68],
    ['fullzip-red', 'Varsity Tech Full-Zip Jacket', 'Tough Red/Black/Black', 98.97],
    ['longsleeve-neon', 'Track Meet Long-Sleeve Running Top', 'Neon Green/Forest', 62],
    ['crew-royal', 'Solo Monogram Sweatshirt', 'Royal Blue/White', 64],
    ['puffer-orange', 'Summit Ultralight Down Jacket', 'Bright Orange/Graphite', 185],
    ['hoodie-sky', 'Dorm Pullover Fleece Hoodie', 'Light Blue/Navy', 78],
    ['coach-brown', 'Faculty Corduroy Coaches Jacket', 'Cacao Brown/Cream', 110],
    ['lined-volt', 'Two-a-Days Lined Jacket', 'Black/Volt', 125],
    ['halfzip-green', 'Library Half-Zip Fleece', 'Dark Green/Cream', 74],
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
  shoes: line('shoes', SHOE, .46, [
    ['shoe-court-white', 'Early Shift Runner', 'Chalk/Navy/Gum', 120],
    ['shoe-run-volt', 'Early Shift Runner', 'Volt/Graphite', 120],
    ['shoe-high-red', 'Early Shift Runner', 'Varsity Red/Cream', 120],
    ['shoe-run-blue', 'Early Shift Runner', 'Royal Blue/Orange', 120],
    ['shoe-court-navy', 'Early Shift Runner', 'Navy/Teal/Gum', 120],
    ['shoe-run-pink', 'Early Shift Runner', 'Soft Pink/Rose', 120],
    ['shoe-high-black', 'Early Shift Runner', 'Black/Cream', 120],
    ['shoe-court-green', 'Early Shift Runner', 'Field Green/Cream/Gum', 120],
    ['shoe-run-orange', 'Early Shift Runner', 'Orange/Purple', 120],
  ]),
};

export const ALL = Object.values(PRODUCTS).flat();
export const findProduct = (id: string) => ALL.find((p) => p.id === id);
export const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

/** Cloth and fit, by product name. Placeholder copy: replace it with the real spec before selling. */
const MADE: Record<string, [cloth: string, fit: string]> = {
  'Freshman Tee': ['Midweight cotton jersey', 'Regular, true to size'],
  'Crest Crewneck': ['Brushed-back cotton fleece', 'Relaxed through the body'],
  'Varsity Tech Full-Zip Jacket': ['Smooth double-knit fleece', 'Regular, room for a tee'],
  'Track Meet Long-Sleeve Running Top': ['Light stretch knit', 'Close, built to move'],
  'Solo Monogram Sweatshirt': ['Brushed-back cotton fleece', 'Relaxed through the body'],
  'Summit Ultralight Down Jacket': ['Quilted nylon shell', 'Regular, layers easily'],
  'Dorm Pullover Fleece Hoodie': ['Brushed-back cotton fleece', 'Relaxed, drop shoulder'],
  'Faculty Corduroy Coaches Jacket': ['Cotton corduroy, snap front', 'Boxy, sits at the hip'],
  'Two-a-Days Lined Jacket': ['Woven shell, mesh lining', 'Regular, room for a hoodie'],
  'Library Half-Zip Fleece': ['High-pile fleece', 'Relaxed, stand collar'],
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
  'Early Shift Runner': ['Knit upper, foam sole', 'True to size'],
};
export const madeOf = (p: Product) => MADE[p.name];

/** The same piece in its other colours, in wall order. */
export const colours = (p: Product) => PRODUCTS[p.category].map((item, index) => ({ item, index })).filter(({ item }) => item.name === p.name);
