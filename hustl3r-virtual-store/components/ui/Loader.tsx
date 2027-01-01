'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '@/store/useStore';
import { Brand } from './Header';

export function Loader() {
  const ready = useStore((s) => s.ready), progress = useStore((s) => s.progress), failed = useStore((s) => s.failed);
  return (
    <AnimatePresence>
      {!ready && (
        <motion.div exit={{ opacity: 0 }} transition={{ duration: .5 }} className="absolute inset-0 z-[60] grid place-content-center justify-items-center bg-wall" role="status" aria-label="Opening the store">
          <Brand className="text-[38px] sm:text-[52px]" />
          {failed
            ? <p className="mt-8 max-w-[34ch] text-center text-[15px]">The store didn’t load. Check your connection, then <button type="button" className="font-semibold underline underline-offset-4" onClick={() => location.reload()}>try again</button>.</p>
            : <span className="mt-8 block h-[2px] w-44 overflow-hidden rounded-full bg-[#ddd8ce]"><span className="block h-full origin-left bg-ink transition-transform duration-200" style={{ transform: `scaleX(${progress})` }} /></span>}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
