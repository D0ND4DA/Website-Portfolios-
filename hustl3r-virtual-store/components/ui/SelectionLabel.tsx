'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { PRODUCTS, money } from '@/data/products';
import { currentProduct, useStore } from '@/store/useStore';

/** The picked product's name under it, and the counter in the corner. */
export function SelectionLabel() {
  const product = useStore(currentProduct), { view, selected, detail } = useStore(), setDetail = useStore((s) => s.setDetail);
  if (view === 'store' || !product) return null;
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 bottom-[96px] z-10 flex justify-center px-6 sm:bottom-[92px]" aria-live="polite">
        <AnimatePresence mode="wait">
          {!detail && (
            <motion.button key={product.id} type="button" onClick={() => setDetail(true)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .16 }}
              className="pointer-events-auto flex min-h-11 items-center gap-3 rounded-[3px] bg-white px-4 text-left text-[15px] font-semibold shadow-soft">{product.name}<span className="font-normal tabular-nums text-mute">{money(product.price)}</span></motion.button>
          )}
        </AnimatePresence>
      </div>
      <p className={`pointer-events-none absolute left-4 top-[92px] z-10 rounded-[3px] bg-white px-2.5 py-1 text-[14px] text-ink sm:bottom-10 sm:left-7 sm:top-auto ${detail ? 'max-sm:hidden' : ''}`}>
        {selected + 1} of {PRODUCTS[view].length} <span className="max-lg:hidden">· drag or pick a view to turn</span>
      </p>
    </>
  );
}
