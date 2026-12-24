'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import type { Product } from '@/lib/types';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { ProductCard } from './product-card';
import { useAnalytics } from '@/lib/analytics/use-analytics';
import { toGa4Items } from '@/lib/analytics/events';
import { cn } from '@/lib/utils/cn';

export function ProductGrid({
  products, locale, dict, listId, className, images, fourth,
}: {
  products: Product[]; locale: Locale; dict: Dictionary; listId: string; className?: string;
  /** Each card's picture for the chosen view, by product id (the PLP). */
  images?: Record<string, string>;
  /** A tile placed at grid position 4, or last after three lenses or fewer: the PLP's quiz card. */
  fourth?: ReactNode;
}) {
  const { track } = useAnalytics();
  // A refresh of the page brings the same lenses in a new array: that is not a second view of the list.
  const viewed = useRef('');
  useEffect(() => {
    const view = [listId, ...products.map((p) => p.id)].join();
    if (viewed.current === view) return;
    viewed.current = view;
    track({ name: 'view_item_list', params: { item_list_id: listId, items: toGa4Items(products.map((p) => ({ product: p }))) } });
  }, [listId, products, track]);

  const card = (p: Product) => (
    <ProductCard
      key={p.id}
      product={p}
      locale={locale}
      dict={dict}
      image={images?.[p.id]}
      onSelect={() => track({ name: 'select_item', params: { item_list_id: listId, items: toGa4Items([{ product: p }]) } })}
    />
  );

  return (
    <div className={cn('grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6', className)}>
      {products.slice(0, 3).map(card)}
      {fourth}
      {products.slice(3).map(card)}
    </div>
  );
}
