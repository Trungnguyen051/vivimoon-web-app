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
  products, locale, dict, listId, viewKey, className, images, fourth, firstEager,
}: {
  products: Product[]; locale: Locale; dict: Dictionary; listId: string; className?: string;
  /** What tells two views of one list apart when `listId` does not: the words of a Search. Compared here, never sent to Google. */
  viewKey?: string;
  /** Each card's picture for the chosen view, by product id (the PLP). */
  images?: Record<string, string>;
  /** A tile placed at grid position 4, or last after three lenses or fewer: the PLP's quiz card. */
  fourth?: ReactNode;
  /** The first card's picture loads at once: on a phone it is a first visit's largest paint, and behind a loading screen a lazy one waits for the list to show (#587). */
  firstEager?: boolean;
}) {
  const { track } = useAnalytics();
  // The same list whose lenses only grew or only shrank is the same view (the quiz card's X, a heart taken off, a refresh).
  const viewed = useRef<{ listId: string; viewKey?: string; ids: string[] }>(null);
  useEffect(() => {
    // An emptied list is not remembered: every page would count as grown from it.
    if (products.length === 0) return;
    const last = viewed.current;
    const ids = products.map((p) => p.id);
    viewed.current = { listId, viewKey, ids };
    if (last?.listId === listId && last.viewKey === viewKey && (last.ids.every((id) => ids.includes(id)) || ids.every((id) => last.ids.includes(id)))) return;
    track({ name: 'view_item_list', params: { item_list_id: listId, items: toGa4Items(products.map((p) => ({ product: p }))) } });
  }, [listId, viewKey, products, track]);

  const card = (p: Product) => (
    <ProductCard
      key={p.id}
      product={p}
      locale={locale}
      dict={dict}
      image={images?.[p.id]}
      eager={firstEager && p === products[0]}
      onSelect={() => track({ name: 'select_item', params: { item_list_id: listId, items: toGa4Items([{ product: p }]) } })}
    />
  );

  return (
    <div data-arrive="each" className={cn('grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6', className)}>
      {products.slice(0, 3).map(card)}
      {fourth}
      {products.slice(3).map(card)}
    </div>
  );
}
