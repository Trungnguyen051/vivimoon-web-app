'use client';
import type { ComponentProps } from 'react';
import { ProductGrid } from '@/components/commerce/product-grid';
import { useFavoritesStore } from '@/features/account/favorites-store';

/** The Favorites page's grid: a lens whose heart goes off leaves it at once (the card itself has no Favorites variant). */
export function FavoritesGrid({ products, ...grid }: ComponentProps<typeof ProductGrid>) {
  const removed = useFavoritesStore((s) => s.removed);
  return <ProductGrid products={products.filter((p) => !removed.has(p.id))} {...grid} />;
}
