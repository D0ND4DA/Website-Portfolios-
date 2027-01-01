'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { LOGO, WORDMARK } from '@/lib/logo';
import { cartCount, useStore } from '@/store/useStore';

export function Brand({ className = '' }: { className?: string }) {
  return (
    <span className={`flex flex-col items-center ${className}`}>
      <span className="flex items-center gap-2">
        <svg viewBox="26 118 772 646" className="h-[1.9em]" aria-hidden="true"><path d={LOGO.crest} fillRule="evenodd" /></svg>
        <svg viewBox="220 766 436 74" className="h-[1.05em]" role="img" aria-label="HUSTL3R"><path d={WORDMARK} fillRule="evenodd" /></svg>
      </span>
      <span className="mt-1 text-[13px] font-medium">Virtual store</span>
    </span>
  );
}

export function Header() {
  const count = useStore(cartCount);
  const go = useStore((s) => s.go), inRoom = useStore((s) => s.view === 'store'), setCartOpen = useStore((s) => s.setCartOpen);
  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex justify-center pt-4 sm:pt-5">
      <h1 className={`transition-opacity duration-500 ${inRoom ? 'pointer-events-none opacity-0' : ''}`}><button type="button" onClick={() => go('store')} aria-label="HUSTL3R Virtual Store, back to the room" tabIndex={inRoom ? -1 : 0} className={`rounded px-2 py-1 text-[18px] sm:text-[20px] ${inRoom ? '' : 'pointer-events-auto'}`}><Brand /></button></h1>
      <button type="button" onClick={() => setCartOpen(true)} aria-label={`Open cart, ${count} ${count === 1 ? 'item' : 'items'}`}
        className="pointer-events-auto absolute right-4 top-4 grid size-12 place-items-center rounded-full bg-white shadow-soft sm:right-7 sm:top-5">
        <svg viewBox="0 0 24 24" className="size-[22px] fill-none stroke-ink stroke-[1.7]" aria-hidden="true"><path d="M5 8h14l1 12H4L5 8ZM8.5 10V7a3.5 3.5 0 0 1 7 0v3" strokeLinejoin="round" strokeLinecap="round" /></svg>
        <AnimatePresence>
          {count > 0 && (
            <motion.span key={count} initial={{ scale: .3 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 600, damping: 14 }}
              className="absolute -right-1 -top-1 grid h-[22px] min-w-[22px] place-items-center rounded-full bg-ink px-1.5 text-xs font-bold text-white">{count}</motion.span>
          )}
        </AnimatePresence>
      </button>
    </header>
  );
}
