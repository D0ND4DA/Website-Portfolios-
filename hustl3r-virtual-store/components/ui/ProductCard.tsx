'use client';

import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, PRODUCTS, colours, madeOf, money, type Product } from '@/data/products';
import { LOOKS } from '@/lib/looks';
import { live } from '@/lib/motion';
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
  const [added, setAdded] = useState(false), [ask, setAsk] = useState(false), [flipped, setFlipped] = useState(false);
  const shake = useAnimationControls();
  const select = useStore((s) => s.select), family = colours(product), made = madeOf(product);

  const submit = () => {
    if (!size) { setAsk(true); void shake.start({ x: [0, -9, 8, -6, 4, 0], transition: { duration: .38 } }); return; }
    add(product.id, size); setAdded(true);
  };
  useEffect(() => { if (!added) return; const t = setTimeout(() => setAdded(false), 9000); return () => clearTimeout(t); }, [added]);

  return (
    <motion.div initial={{ opacity: 0, x: 22 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -22 }} transition={{ duration: .18 }}>
      <h2 id="product-name" className="narrow pr-8 text-[27px] font-extrabold leading-[1.04] sm:pr-0 sm:text-[34px]">{product.name}</h2>
      <p className="mt-2 flex items-baseline justify-between gap-4 text-[15px]"><span className="text-mute">{CATEGORIES.find((c) => c.id === product.category)!.label}</span><span className="text-[19px] font-semibold tabular-nums">{money(product.price)}</span></p>

      <div className="mt-4 flex min-h-9 items-center justify-between gap-3 border-t border-ink pt-3">
        <p className="text-[15px]">{product.colorway}</p>
        {family.length > 1 && (
          <div role="group" aria-label="Colours" className="flex flex-wrap justify-end gap-x-0.5">
            {family.map(({ item, index }) => (
              <button key={item.id} type="button" onClick={() => select(index)} aria-label={item.colorway} aria-pressed={item.id === product.id} className="grid size-8 place-items-center">
                <span className={`size-[22px] rounded-full border border-black/15 ${item.id === product.id ? 'outline-2 outline-offset-2 outline-ink' : ''}`} style={{ background: LOOKS[item.id]?.colors.main }} />
              </button>
            ))}
          </div>
        )}
      </div>
      {LOOKS[product.id]?.both && (
        <button type="button" onClick={() => { live.turn += Math.PI; setFlipped((v) => !v); }} className="mt-1 h-9 text-[15px] font-semibold underline underline-offset-4">{flipped ? 'See the back' : 'See the front'}</button>
      )}
      {made && (
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-5 gap-y-0.5 text-[15px] max-sm:hidden">
          <dt className="text-mute">Made of</dt><dd>{made[0]}</dd><dt className="text-mute">Fit</dt><dd>{made[1]}</dd>
        </dl>
      )}

      <motion.div animate={shake} role="group" aria-label="Select size" className="mt-3 sm:mt-5">
        <p className={`text-[15px] font-semibold ${ask && !size ? 'text-[#b3261e]' : ''}`} role="status">{ask && !size ? 'Select a size first' : 'Select size'}</p>
        <div className={`mt-2 grid ${product.sizes.length > 6 ? 'grid-cols-4 gap-y-2' : 'auto-cols-fr grid-flow-col'}`}>
          {product.sizes.map((s) => (
            <motion.button key={s} type="button" whileTap={{ scale: .92 }} aria-pressed={size === s} onClick={() => { setSize(s); setAdded(false); }}
              className={`relative -ml-px h-12 border text-[15px] font-semibold transition-colors first:ml-0 first:rounded-l-[3px] last:rounded-r-[3px] ${size === s ? 'z-10 border-ink bg-ink text-white' : 'border-[#bdb9b1] bg-white hover:z-10 hover:border-ink'}`}>{s}</motion.button>
          ))}
        </div>
      </motion.div>

      <div className="mt-4 [perspective:700px] sm:mt-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.button key={added ? 'added' : 'add'} type="button" onClick={submit} whileTap={{ scale: .98 }}
            initial={{ rotateX: -85, opacity: .4 }} animate={{ rotateX: 0, opacity: 1 }} exit={{ rotateX: 85, opacity: .4 }} transition={{ duration: .16 }}
            className={`h-14 w-full rounded-[3px] text-[16px] font-semibold text-white ${added ? 'bg-[#1a7f45]' : 'bg-ink'}`}>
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
            initial={{ opacity: 0, x: 60, rotate: 5 }} animate={{ opacity: 1, x: 0, rotate: 0 }} exit={{ opacity: 0, x: 60, rotate: 4 }} transition={{ type: 'spring', stiffness: 190, damping: 17 }}
            style={{ transformOrigin: '50% 0%' }}
            className="absolute z-30 outline-none max-sm:inset-x-0 max-sm:bottom-0 max-sm:bg-white max-sm:shadow-soft sm:tag-shade sm:inset-y-0 sm:right-[clamp(20px,6vw,96px)] sm:my-auto sm:h-fit sm:w-[min(392px,39vw)]">
            {/* the tag's cord, running up out of sight */}
            <svg viewBox="0 0 60 900" className="absolute bottom-[calc(100%-42px)] left-1/2 h-[900px] w-[60px] -translate-x-1/2 max-sm:hidden" aria-hidden="true">
              <path d="M28.500 893C10 868 18 838 29.500 806L31 0M31.500 893C48 868 42 838 29.500 806" fill="none" stroke="#17181b" strokeWidth="1.5" />
            </svg>
            <div className="sm:tag-paper max-h-[calc(100dvh-96px)] overflow-y-auto overflow-x-hidden max-sm:max-h-[58dvh] max-sm:px-5 max-sm:pb-2 max-sm:pt-5 sm:px-8 sm:pb-3 sm:pt-[68px]">
              <AnimatePresence mode="wait" initial={false}><Details key={product.id} product={product} /></AnimatePresence>
            </div>
            <button type="button" onClick={() => setDetail(false)} aria-label="Close" className="absolute right-2 top-2 z-10 grid size-11 place-items-center rounded-full hover:bg-wall sm:right-3 sm:top-8">
              <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-ink stroke-2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" /></svg>
            </button>
          </motion.section>
        </>
      )}
    </AnimatePresence>
  );
}
