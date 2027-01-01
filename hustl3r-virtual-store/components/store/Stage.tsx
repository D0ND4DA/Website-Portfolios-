'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef } from 'react';
import { PRODUCTS } from '@/data/products';
import { YAW_LIMIT, ZONES } from '@/lib/layout';
import { live } from '@/lib/motion';
import { useStore } from '@/store/useStore';

const StoreCanvas = dynamic(() => import('./StoreCanvas').then((m) => m.StoreCanvas), { ssr: false });

/** Turns drags, wheels and keys into looking around (room) or moving along a wall (category). */
export function Stage() {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current!;
    let x = 0, t = 0, speed = 0, from = 0, down = false, wheelTimer = 0;
    const S = useStore.getState;
    const end = () => { const { view } = S(); return view === 'store' ? 0 : PRODUCTS[view].length - 1; };
    const scrollTo = (v: number) => {
      live.scroll = Math.min(end() + .35, Math.max(-.35, v));
      const i = Math.min(end(), Math.max(0, Math.round(live.scroll)));
      if (i !== S().selected) S().select(i);
    };
    const perPiece = () => Math.min(190, Math.max(96, el.clientWidth * .13));
    const look = (dx: number) => { live.yaw = Math.min(YAW_LIMIT[1] + .08, Math.max(YAW_LIMIT[0] - .08, live.yaw + dx)); };

    const press = (e: PointerEvent) => {
      if (e.button) return;
      down = true; x = from = e.clientX; t = e.timeStamp; speed = 0; live.touched = true; live.yawSpeed = 0;
    };
    const move = (e: PointerEvent) => {
      if (!down) return;
      if (!live.dragging && Math.abs(e.clientX - from) < 5) return;
      live.dragging = true;
      const dx = e.clientX - x, dt = Math.max(8, e.timeStamp - t) / 1000;
      x = e.clientX; t = e.timeStamp; speed = speed * .6 + (dx / dt) * .4;
      const { view, detail } = S();
      if (view === 'store') look((dx / el.clientWidth) * 1.5);
      else if (detail) live.turn += dx * .009;
      else scrollTo(live.scroll - dx / perPiece());
    };
    const release = (e: PointerEvent) => {
      if (!down) return;
      down = false;
      if (!live.dragging) return;
      if (e.timeStamp - t > 90) speed = 0;
      const { view, detail } = S();
      if (view === 'store') live.yawSpeed = (speed / el.clientWidth) * 1.5;
      else if (!detail) S().select(Math.round(live.scroll - (speed * .16) / perPiece()));
      // the click that follows a drag must not count as picking something
      setTimeout(() => { live.dragging = false; }, 0);
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault(); live.touched = true;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, { view, detail, cartOpen } = S();
      if (cartOpen || detail) return;
      if (view === 'store') { look(-d * .0011); return; }
      live.dragging = true; scrollTo(live.scroll + d * .0055);
      clearTimeout(wheelTimer); wheelTimer = window.setTimeout(() => { live.dragging = false; }, 140);
    };
    const key = (e: KeyboardEvent) => {
      const s = S();
      if (e.key === 'Escape') { if (s.cartOpen) s.setCartOpen(false); else if (s.detail) s.setDetail(false); else if (s.view !== 'store') s.go('store'); return; }
      if (s.cartOpen || e.altKey || e.ctrlKey || e.metaKey) return;
      const way = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (s.view === 'store') { if (way) { live.touched = true; live.yawSpeed = -way * 1.5; } return; }
      const row = ZONES[s.view].columns < PRODUCTS[s.view].length ? ZONES[s.view].columns : 0;
      if (way) s.step(way);
      else if (row && e.key === 'ArrowDown' && s.selected + row <= end()) s.step(row);
      else if (row && e.key === 'ArrowUp' && s.selected - row >= 0) s.step(-row);
      else if (e.key === 'Enter' && !s.detail) {
        // the menu button just used still has focus; Enter should open the piece, not press it again
        const control = (e.target as HTMLElement).closest('button, a, input');
        if (!control || control.getAttribute('aria-current')) { e.preventDefault(); s.setDetail(true); }
      }
    };

    el.addEventListener('pointerdown', press);
    el.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('keydown', key);
    return () => {
      el.removeEventListener('pointerdown', press); el.removeEventListener('wheel', wheel);
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release); window.removeEventListener('keydown', key); clearTimeout(wheelTimer);
    };
  }, []);

  return <div ref={box} className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing" aria-hidden="true"><StoreCanvas /></div>;
}
