'use client';

import { MotionConfig } from 'framer-motion';
import { Stage } from '@/components/store/Stage';
import { BottomNav } from '@/components/ui/BottomNav';
import { CartDrawer } from '@/components/ui/CartDrawer';
import { Header } from '@/components/ui/Header';
import { Loader } from '@/components/ui/Loader';
import { ProductCard } from '@/components/ui/ProductCard';
import { SelectionLabel } from '@/components/ui/SelectionLabel';

export default function Page() {
  return (
    <MotionConfig reducedMotion="user">
      <main className="fixed inset-0 select-none overflow-hidden bg-wall">
        <Stage />
        <Header />
        <SelectionLabel />
        <ProductCard />
        <BottomNav />
        <CartDrawer />
        <Loader />
      </main>
    </MotionConfig>
  );
}
