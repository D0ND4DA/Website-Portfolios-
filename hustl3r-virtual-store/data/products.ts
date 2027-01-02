export type Category = 'clothing' | 'caps';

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
  { id: 'caps', label: 'Hats' },
];

const APPAREL = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const FITTED = ['7', '7⅛', '7¼', '7⅜', '7½', '7⅝', '7¾', '8'];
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
    ['crew-slate', 'Crest Crewneck', 'Slate Navy/Cream/Teal', 40],
    ['paper-brown', 'Chasing Paper Tee', 'Brown/Burnt Orange', 35, TEE],
    ['rose-purple', 'Rose Tee', 'Purple/Sunset', 35, TEE],
    ['lemonade', 'Lemonade Tee', 'Black/Lemon', 35, TEE],
    ['rose-orange', 'Rose Tee', 'Orange/Red/Green', 35, TEE],
    ['paper-sky', 'Chasing Paper Tee', 'Sky Blue/White', 35, TEE],
    ['varsity-crew', 'Gold Varsity Crewneck', 'Black/Gold/Red', 40],
    ['varsity-jogger', 'Gold Varsity Joggers', 'Black/Gold/Red', 40],
    ['creamsicle', 'Orange Creamsicle Float Tee', 'Sand/Orange', 35, TEE],
    ['rose-royal', 'Rose Tee', 'Royal Blue/Gold', 35, TEE],
    ['watermelon', 'Watermelon Tee', 'Green/White/Red', 35, TEE],
    ['paper-black', 'Chasing Paper Tee', 'Black/Grey/Gold', 35, TEE],
    ['rose-periwinkle', 'Rose Tee', 'Periwinkle/Sunset', 35, TEE],
    ['sea-to-sea', 'Sea to Sea Tee', 'Black/Green', 35, TEE],
  ]),
  caps: line('caps', FITTED, .36, [
    ['cap-blue', 'Monogram Fitted', 'Royal Blue/White', 32],
    ['cap-red', 'Monogram Fitted', 'Varsity Red/White', 32],
    ['cap-purple', 'Monogram Fitted', 'Court Purple/Lilac', 32],
    ['cap-white-crest', 'Crest Fitted', 'White/Full Crest', 36],
    ['cap-white', 'Commencement Fitted', 'White/Black', 34],
    ['cap-green', 'Groundskeeper Fitted', 'Field Green/Cream', 34],
    ['cap-orange', 'Homecoming Two-Tone Fitted', 'Orange/Purple', 38],
    ['cap-black', 'Night Class Fitted', 'Black/Teal', 34],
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
  'Monogram Fitted': ['Cotton twill', 'Fitted, closed back, six panels'],
  'Crest Fitted': ['Cotton twill', 'Fitted, closed back, six panels'],
  'Commencement Fitted': ['Cotton twill, contrast brim', 'Fitted, closed back, six panels'],
  'Groundskeeper Fitted': ['Cotton corduroy', 'Fitted, closed back, six panels'],
  'Homecoming Two-Tone Fitted': ['Cotton twill, contrast brim', 'Fitted, closed back, six panels'],
  'Night Class Fitted': ['Cotton twill', 'Fitted, closed back, six panels'],
};
export const madeOf = (p: Product) => MADE[p.name];

/** The same piece in its other colours, in wall order. */
export const colours = (p: Product) => PRODUCTS[p.category].map((item, index) => ({ item, index })).filter(({ item }) => item.name === p.name);
