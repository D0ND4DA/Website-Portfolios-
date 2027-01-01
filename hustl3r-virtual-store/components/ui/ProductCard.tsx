'use client';

import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, PRODUCTS, money, type Product } from '@/data/products';
import { currentProduct, useStore } from '@/store/useStore';

function Arrow({ way, disabled }: { way: -1 | 1; disabled: boolean }) {
  const step = useStore((s) => s.step);
  return (
    <motion.button type="button" whileTap={{ scale: .9 }} disabled={disabled} onClick={() => step(way)} aria-label={way < 0 ? 'Previous product' : 'Next product'}
      className="pointer-events-auto grid size-12 place-items-center rounded-full bg-white shadow-soft transition-opacity disabled:opacity-35">
      <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-ink stroke-2" aria-hidden="true"><path d={way < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} strokeLinecap="round" strokeLinejoin="round" /></svg>
    </motion.button>
  );
}

function Details({ product }: { product: Product }) {
  const add = useStore((s) => s.add), setCartOpen = useStore((s) => s.setCartOpen);
  const [size, setSize] = useState(product.sizes.length === 1 ? product.sizes[0] : '');
  const [added, setAdded] = useState(false), [ask, setAsk] = useState(false);
  const shake = useAnimationControls();

  const submit = () => {
    if (!size) { setAsk(true); void shake.start({ x: [0, -9, 8, -6, 4, 0], transition: { duration: .38 } }); return; }
    add(product.id, size); setAdded(true);
  };
  useEffect(() => { if (!added) return; const t = setTimeout(() => setAdded(false), 4000); return () => clearTimeout(t); }, [added]);

  return (
    <motion.div initial={{ opacity: 0, x: 22 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -22 }} transition={{ duration: .18 }}>
      <p className="text-[14px] text-mute">{CATEGORIES.find((c) => c.id === product.category)!.label}</p>
      <h2 id="product-name" className="mt-1 text-[22px] font-bold leading-tight sm:text-[26px]">{product.name}</h2>
      <p className="mt-2 text-[18px] font-semibold tabular-nums">{money(product.price)}</p>
      <p className="mt-0.5 text-[14px] text-mute">{product.colorway}</p>

      <motion.div animate={shake} role="group" aria-label="Select size" className="mt-4 sm:mt-6">
        <p className={`text-[15px] font-semibold ${ask && !size ? 'text-[#b3261e]' : ''}`} role="status">{ask && !size ? 'Select a size first' : 'Select size'}</p>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {product.sizes.map((s) => (
            <motion.button key={s} type="button" whileTap={{ scale: .92 }} aria-pressed={size === s} onClick={() => { setSize(s); setAdded(false); }}
              className={`h-12 rounded-xl border text-[15px] font-semibold transition-colors ${product.sizes.length === 1 ? 'col-span-3' : ''} ${size === s ? 'border-ink bg-ink text-white' : 'border-[#d8d5cf] bg-white hover:border-ink'}`}>{s}</motion.button>
          ))}
        </div>
      </motion.div>

      <div className="mt-4 [perspective:700px] sm:mt-6">
        <AnimatePresence mode="wait" initial={false}>
          <motion.button key={added ? 'added' : 'add'} type="button" onClick={submit} whileTap={{ scale: .98 }}
            initial={{ rotateX: -85, opacity: .4 }} animate={{ rotateX: 0, opacity: 1 }} exit={{ rotateX: 85, opacity: .4 }} transition={{ duration: .16 }}
            className={`h-14 w-full rounded-full text-[16px] font-semibold text-white ${added ? 'bg-[#1a7f45]' : 'bg-ink'}`}>
            {added ? 'Added to cart ✓' : 'Add to Cart'}
          </motion.button>
        </AnimatePresence>
      </div>
      <div className="h-11">
        {added && <motion.button type="button" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} onClick={() => setCartOpen(true)} className="mx-auto block h-11 px-4 text-[15px] font-semibold underline underline-offset-4">View cart →</motion.button>}
      </div>
    </motion.div>
  );
}

export function ProductCard() {
  const product = useStore(currentProduct), { detail, selected, setDetail } = useStore();
  const card = useRef<HTMLElement>(null), open = detail && !!product;

  // Move focus into the card when it opens, and give it back when it closes.
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    card.current?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="arrows" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="pointer-events-none absolute left-0 top-[27%] z-20 flex w-full -translate-y-1/2 justify-between px-4 sm:top-1/2 sm:w-[60%] sm:px-[5%]">
            <Arrow way={-1} disabled={selected === 0} /><Arrow way={1} disabled={selected === PRODUCTS[product.category].length - 1} />
          </motion.div>
          <motion.section key="card" ref={card} tabIndex={-1} role="dialog" aria-labelledby="product-name"
            initial={{ opacity: 0, x: 60, rotateY: -14 }} animate={{ opacity: 1, x: 0, rotateY: 0 }} exit={{ opacity: 0, x: 60 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            style={{ transformPerspective: 1200, transformOrigin: '100% 50%' }}
            className="absolute z-30 overflow-y-auto overflow-x-hidden bg-white shadow-soft outline-none max-sm:inset-x-0 max-sm:bottom-0 max-sm:max-h-[56dvh] max-sm:rounded-t-[26px] max-sm:px-5 max-sm:pb-3 max-sm:pt-5 sm:inset-y-0 sm:right-[clamp(20px,6vw,96px)] sm:my-auto sm:h-fit sm:max-h-[calc(100dvh-48px)] sm:w-[min(372px,38vw)] sm:rounded-[28px] sm:px-8 sm:pb-3 sm:pt-8">
            <button type="button" onClick={() => setDetail(false)} aria-label="Close" className="absolute right-3 top-3 z-10 grid size-11 place-items-center rounded-full hover:bg-wall">
              <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-ink stroke-2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" /></svg>
            </button>
            <AnimatePresence mode="wait" initial={false}><Details key={product.id} product={product} /></AnimatePresence>
          </motion.section>
        </>
      )}
    </AnimatePresence>
  );
}
