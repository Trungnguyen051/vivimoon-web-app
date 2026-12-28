'use client';
import type { ComponentProps } from 'react';
import { Heart } from '@untitledui/icons';
import { ProductGrid } from '@/components/commerce/product-grid';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { useFavoritesStore } from '@/features/account/favorites-store';

/** The Favorites page's grid: a lens whose heart goes off leaves it at once (the card itself has no Favorites variant), and with none left it says so. */
export function FavoritesGrid({ products, ...grid }: ComponentProps<typeof ProductGrid>) {
  const removed = useFavoritesStore((s) => s.removed);
  const left = products.filter((p) => !removed.has(p.id));
  if (left.length > 0) return <ProductGrid products={left} {...grid} />;
  return (
    <Empty data-arrive>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Heart />
        </EmptyMedia>
        <EmptyTitle>{grid.dict.favorites.empty}</EmptyTitle>
      </EmptyHeader>
    </Empty>
  );
}
