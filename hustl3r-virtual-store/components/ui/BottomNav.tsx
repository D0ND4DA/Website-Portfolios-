'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { CATEGORIES } from '@/data/products';
import { useStore, type View } from '@/store/useStore';

const ITEMS: { id: View; label: string }[] = [{ id: 'store', label: 'Store' }, ...['clothing', 'caps', 'bags', 'shoes'].map((id) => CATEGORIES.find((c) => c.id === id)!)];

export function BottomNav() {
  const view = useStore((s) => s.view), go = useStore((s) => s.go), detail = useStore((s) => s.detail);
  const [info, setInfo] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!info) return;
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setInfo(false); };
    window.addEventListener('pointerdown', close); window.addEventListener('keydown', close);
    return () => { window.removeEventListener('pointerdown', close); window.removeEventListener('keydown', close); };
  }, [info]);

  return (
    <div ref={box} className={`absolute inset-x-0 bottom-[max(18px,env(safe-area-inset-bottom))] z-20 flex justify-center px-2 transition-transform duration-300 sm:bottom-7 ${detail ? 'max-sm:translate-y-28' : ''}`}>
      <AnimatePresence>
        {info && (
          <motion.div id="info" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: .18 }}
            className="absolute bottom-[calc(100%+12px)] w-[min(320px,calc(100vw-32px))] rounded-[3px] bg-white px-5 py-4 text-[15px] leading-snug shadow-soft">
            Drag to look around. Pick a category to shop the wall. Click a product for details, then drag to spin it.
            <p className="mt-3 text-[13px] text-mute">Shoe model © 2021 Shopify, <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>, recoloured.</p>
          </motion.div>
        )}
      </AnimatePresence>
      <nav aria-label="Store sections" className="flex items-center rounded-full bg-white p-1.5 shadow-soft">
        {ITEMS.map(({ id, label }) => (
          <button key={id} type="button" onClick={() => go(id)} aria-current={view === id ? 'page' : undefined}
            className={`relative h-11 rounded-full px-[clamp(9px,2.9vw,20px)] text-[14px] font-semibold transition-colors duration-200 sm:text-[15px] ${view === id ? 'text-white' : 'text-ink hover:text-mute'}`}>
            {view === id && <motion.span layoutId="pill" className="absolute inset-0 rounded-full bg-ink" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <span className="relative">{label}</span>
          </button>
        ))}
        <button type="button" onClick={() => setInfo((v) => !v)} aria-expanded={info} aria-controls="info" aria-label="How this store works" className="ml-0.5 grid size-11 place-items-center rounded-full">
          <span className="grid size-[22px] place-items-center rounded-full border-[1.6px] border-ink text-[13px] font-bold leading-none">i</span>
        </button>
      </nav>
    </div>
  );
}
