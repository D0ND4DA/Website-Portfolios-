'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { findProduct, money } from '@/data/products';
import { assetUrl } from '@/lib/assetUrl';
import { useStore } from '@/store/useStore';

export function CartDrawer() {
  const { cart, cartOpen, setCartOpen, setQty } = useStore();
  const [demo, setDemo] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const subtotal = cart.reduce((n, l) => n + (findProduct(l.id)?.price ?? 0) * l.qty, 0);

  useEffect(() => { void useStore.persist.rehydrate(); }, []);
  useEffect(() => {
    if (!cartOpen) return;
    setDemo(false);
    const before = document.activeElement as HTMLElement | null, el = panel.current!;
    el.focus({ preventScroll: true });
    const trap = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;
      const all = [...el.querySelectorAll<HTMLElement>('button:not(:disabled)')], i = all.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey ? i <= 0 : i === all.length - 1) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0]?.focus(); }
    };
    el.addEventListener('keydown', trap);
    return () => { el.removeEventListener('keydown', trap); before?.focus?.({ preventScroll: true }); };
  }, [cartOpen]);

  return (
    <AnimatePresence>
      {cartOpen && (
        <>
          <motion.div key="shade" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setCartOpen(false)} className="absolute inset-0 z-40 bg-black/25" />
          <motion.aside key="drawer" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="cart-title"
            initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', stiffness: 320, damping: 36 }}
            className="absolute inset-y-0 right-0 z-50 flex w-[min(430px,100vw)] flex-col bg-white outline-none">
            <div className="flex items-center justify-between py-4 pl-6 pr-4">
              <h2 id="cart-title" className="narrow text-[30px] font-extrabold">Your cart</h2>
              <button type="button" onClick={() => setCartOpen(false)} aria-label="Close cart" className="grid size-11 place-items-center rounded-full hover:bg-wall">
                <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-ink stroke-2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" /></svg>
              </button>
            </div>
            <ul className="flex-1 overflow-y-auto px-6">
              {!cart.length && <li className="py-8 text-mute">Your cart is empty. Pick a wall and choose something.</li>}
              <AnimatePresence initial={false}>
                {cart.map((l) => {
                  const p = findProduct(l.id)!;
                  return (
                    <motion.li key={l.id + l.size} layout exit={{ opacity: 0, x: 40 }} className="flex gap-4 border-t border-[#ebe8e2] py-4">
                      <span className="grid size-24 shrink-0 place-items-center rounded-[3px] bg-wall">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={assetUrl(p.image)} alt="" className="size-[84px] object-contain" /></span>
                      <div className="min-w-0 flex-1">
                        <div className="flex justify-between gap-3"><h3 className="text-[15px] font-semibold leading-snug">{p.name}</h3><p className="text-[15px] font-semibold tabular-nums">{money(p.price * l.qty)}</p></div>
                        <p className="text-[14px] text-mute">{p.colorway}</p>
                        <p className="text-[14px] text-mute">{l.size === 'One size' ? l.size : `Size ${l.size}`}</p>
                        <div className="mt-1.5 flex items-center justify-between">
                          <div className="flex items-center rounded-full border border-[#d8d5cf]">
                            <button type="button" className="size-10 text-lg" aria-label={`One fewer ${p.name}`} onClick={() => setQty(l.id, l.size, l.qty - 1)}>−</button>
                            <span className="min-w-5 text-center text-[15px] font-semibold tabular-nums" aria-label="Quantity">{l.qty}</span>
                            <button type="button" className="size-10 text-lg" aria-label={`One more ${p.name}`} onClick={() => setQty(l.id, l.size, l.qty + 1)}>+</button>
                          </div>
                          <button type="button" className="h-10 px-1 text-[14px] text-mute underline underline-offset-4 hover:text-ink" aria-label={`Remove ${p.name}`} onClick={() => setQty(l.id, l.size, 0)}>Remove</button>
                        </div>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
            <div className="border-t border-[#ebe8e2] p-6">
              <p className="flex justify-between text-[17px] font-bold"><span>Subtotal</span><span className="tabular-nums">{money(subtotal)}</span></p>
              <p className="mt-1 text-[14px] text-mute" role="status">{demo ? 'This is a demo. No order was placed and nothing was charged.' : 'Shipping and taxes are added at checkout.'}</p>
              <button type="button" disabled={!cart.length} onClick={() => setDemo(true)} className="mt-4 h-14 w-full rounded-[3px] bg-ink text-[16px] font-semibold text-white disabled:opacity-35">Checkout</button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
