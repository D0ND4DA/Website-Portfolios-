export type Category = 'clothing' | 'caps' | 'bags' | 'shoes';

export interface Product {
  id: string;
  name: string;
  colorway: string;
  category: Category;
  price: number;
  sizes: string[];
  /** Square transparent PNG in /public. Replace the file, keep the name, and it appears in the store. */
  image: string;
  /** Width of the square image in the room, in metres. */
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
  caps: line('caps', CAP, .54, [
    ['cap-blue', 'Monogram Cap', 'Royal Blue/White', 32],
    ['cap-red', 'Monogram Cap', 'Varsity Red/White', 32],
    ['cap-purple', 'Monogram Cap', 'Court Purple/Lilac', 32],
    ['cap-white-crest', 'Crest Cap', 'White/Full Crest', 36],
    ['cap-white', 'Commencement Cap', 'White/Black', 34],
    ['cap-green', 'Groundskeeper Cap', 'Field Green/Cream', 34],
    ['cap-orange', 'Homecoming Two-Tone Cap', 'Orange/Purple', 38],
    ['cap-black', 'Night Class Cap', 'Black/Teal', 34],
  ]),
  bags: line('bags', ONE, .7, [
    ['cross-teal', 'Hall Pass Crossbody', 'Teal/Navy', 38, .62],
    ['cross-black', 'Hall Pass Crossbody', 'Black/White', 38, .62],
    ['cross-orange', 'Hall Pass Crossbody', 'Orange/White', 38, .62],
    ['pack-volt', 'Commuter Backpack', 'Volt/Graphite', 84],
    ['pack-blue', 'Commuter Backpack', 'Campus Blue/Navy', 84],
    ['pack-coral', 'Commuter Backpack', 'Coral/Brick', 84],
    ['pack-pink', 'Commuter Backpack', 'Soft Pink/Plum', 84],
    ['pack-white', 'Crest Backpack', 'White/Full Crest', 92],
    ['duffel-red', 'Away Game Duffel', 'Varsity Red/Black', 96, .78],
  ]),
  shoes: line('shoes', SHOE, .6, [
    ['shoe-court-white', 'Quad Low', 'White/Navy/Gum', 95],
    ['shoe-run-volt', 'Early Shift Runner', 'Volt/Graphite', 120],
    ['shoe-high-red', 'Drumline High', 'White/Varsity Red', 130],
    ['shoe-run-blue', 'Early Shift Runner', 'Royal Blue/Orange', 120],
    ['shoe-court-navy', 'Quad Low', 'Navy/Teal/Gum', 95],
    ['shoe-run-pink', 'Early Shift Runner', 'Soft Pink/Rose', 120],
    ['shoe-high-black', 'Drumline High', 'Black/White', 130],
    ['shoe-court-green', 'Quad Low', 'White/Field Green/Gum', 95],
    ['shoe-run-orange', 'Early Shift Runner', 'Orange/Purple', 120],
  ]),
};

export const ALL = Object.values(PRODUCTS).flat();
export const findProduct = (id: string) => ALL.find((p) => p.id === id);
export const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
