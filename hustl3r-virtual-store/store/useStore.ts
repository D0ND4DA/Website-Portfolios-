import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { live } from '@/lib/motion';
import { PRODUCTS, findProduct, type Category, type Product } from '@/data/products';

export type View = 'store' | Category;
export interface CartLine { id: string; size: string; qty: number }

interface State {
  view: View;
  selected: number;
  detail: boolean;
  cartOpen: boolean;
  ready: boolean;
  /** Set when the 3D shop could not be loaded. */
  failed: boolean;
  progress: number;
  cart: CartLine[];
  go: (view: View, selected?: number) => void;
  select: (i: number) => void;
  step: (by: number) => void;
  setDetail: (open: boolean) => void;
  setCartOpen: (open: boolean) => void;
  add: (id: string, size: string) => void;
  setQty: (id: string, size: string, qty: number) => void;
}

const last = (view: View) => (view === 'store' ? 0 : PRODUCTS[view].length - 1);
const clamp = (i: number, max: number) => Math.min(max, Math.max(0, i));

export const useStore = create<State>()(
  persist(
    (set) => ({
      view: 'store', selected: 0, detail: false, cartOpen: false, ready: false, failed: false, progress: 0, cart: [],
      // Walls open on a piece near the middle, so there is something on both sides of it.
      go: (view, selected) => set({ view, selected: clamp(selected ?? Math.floor(last(view) / 2), last(view)), detail: false }),
      select: (i) => { live.turn = 0; set((s) => ({ selected: clamp(i, last(s.view)) })); },
      step: (by) => { live.turn = 0; set((s) => ({ selected: clamp(s.selected + by, last(s.view)) })); },
      setDetail: (detail) => { live.turn = 0; set((s) => ({ detail: detail && s.view !== 'store' })); },
      setCartOpen: (cartOpen) => set({ cartOpen }),
      add: (id, size) => set((s) => {
        const hit = s.cart.some((l) => l.id === id && l.size === size);
        return { cart: hit ? s.cart.map((l) => (l.id === id && l.size === size ? { ...l, qty: l.qty + 1 } : l)) : [...s.cart, { id, size, qty: 1 }] };
      }),
      setQty: (id, size, qty) => set((s) => ({
        cart: qty < 1 ? s.cart.filter((l) => l.id !== id || l.size !== size) : s.cart.map((l) => (l.id === id && l.size === size ? { ...l, qty } : l)),
      })),
    }),
    {
      name: 'hustl3r-cart',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ cart: s.cart }),
      skipHydration: true, // the page is pre-rendered, so the saved cart is read after mount
      merge: (saved, now) => ({ ...now, cart: ((saved as Partial<State>)?.cart ?? []).filter((l) => findProduct(l.id)) }),
    },
  ),
);

export const currentProduct = (s: State): Product | undefined => (s.view === 'store' ? undefined : PRODUCTS[s.view][s.selected]);
export const cartCount = (s: State) => s.cart.reduce((n, l) => n + l.qty, 0);
