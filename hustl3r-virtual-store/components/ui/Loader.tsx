'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '@/store/useStore';
import { Brand } from './Header';

export function Loader() {
  const ready = useStore((s) => s.ready), progress = useStore((s) => s.progress);
  return (
    <AnimatePresence>
      {!ready && (
        <motion.div exit={{ opacity: 0 }} transition={{ duration: .5 }} className="absolute inset-0 z-[60] grid place-content-center justify-items-center bg-wall" role="status" aria-label="Opening the store">
          <Brand className="text-[38px] sm:text-[52px]" />
          <span className="mt-8 block h-[3px] w-44 overflow-hidden rounded-full bg-[#ddd8ce]"><span className="block h-full origin-left bg-ink transition-transform duration-200" style={{ transform: `scaleX(${progress})` }} /></span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
