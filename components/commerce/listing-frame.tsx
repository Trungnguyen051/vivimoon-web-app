'use client';
import Image from 'next/image';
import { useState, type ReactNode } from 'react';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { LISTING_SORTS, listingSortSchema, type ListingSort as Sort } from '@/lib/api/schemas/catalog';
import { CARD_VIEWS, type CardView } from '@/lib/products/plp-card';
import { setSort, setView } from '@/lib/products/listing-url';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { FilterToggle } from '@/components/ui/filter-toggle';
import { cn } from '@/lib/utils/cn';
import { useSetParams } from './use-set-params';

/** The tab's own small picture, as "View mode" draws it (1095:12358). */
const VIEW_PICTURES: Record<CardView, string> = {
  closeUp: '/images/listing/view-close-up.png',
  eye: '/images/listing/view-lens.png',
  face: '/images/listing/view-model.png',
};

/**
 * The product list's frame below the banner (desktop 1098:70787, 1095:14499): "Ẩn bộ lọc" /
 * "Hiện bộ lọc" above the filter column and the list beside it. Hiding the column is page state,
 * not the address, so a reload shows it again; the grid widens from three columns to four.
 * Mobile has no column: its filters open in a sheet from the toolbar.
 *
 * @summary The product list's filter column and list, with the desktop button that hides the column; not for any other page.
 */
export function ListingFrame({ dict, filters, chips, children }: {
  dict: Dictionary;
  /** The desktop filter column. */
  filters: ReactNode;
  /** The desktop chips, drawn on the button's row above the list (1095:9685). */
  chips?: ReactNode;
  /** The toolbar, the grid and the pagination. */
  children: ReactNode;
}) {
  const [shown, setShown] = useState(true);
  return (
    <Collapsible open={shown} onOpenChange={setShown} data-filters={shown ? 'shown' : 'hidden'} className="group/listing">
      <div className="mb-4 hidden items-start gap-10 lg:flex">
        <div className="w-74 shrink-0">
          <CollapsibleTrigger render={<FilterToggle shown={shown} />}>
            {shown ? dict.filters.hide : dict.filters.show}
          </CollapsibleTrigger>
        </div>
        <div className="min-w-0 flex-1">{chips}</div>
      </div>
      <div className="flex items-start gap-10">
        {/* Sticky below the site header; the column inside scrolls by itself (1095:18643). */}
        <CollapsibleContent render={<aside />} className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] w-74 shrink-0 flex-col lg:flex">{filters}</CollapsibleContent>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </Collapsible>
  );
}

/**
 * The grid's columns: two on mobile, three beside the filter column, four with it hidden. Read by `ListingFrame`'s group.
 * Below `lg` it packs densely: the quiz card takes a whole row after the fourth lens, and the lens after it back-fills.
 */
export const LISTING_GRID_CLASS =
  'gap-x-2 gap-y-4 max-lg:grid-flow-row-dense md:grid-cols-2 lg:grid-cols-3 lg:gap-x-5 lg:gap-y-10 lg:group-data-[filters=hidden]/listing:grid-cols-4';

/**
 * The product list's six sorts in the kit's Select, "Mặc định" first (1253:54208), or the five of the search
 * results' Lens tab. `default` is the list's own order and never written to the address; a sort that is not
 * offered reads as it.
 *
 * @summary The sort dropdown of a list of lenses; for any other choice from a list use the kit's Select.
 */
export function ListingSort({ dict, sorts = LISTING_SORTS, className }: {
  dict: Dictionary;
  /** The sorts offered, in order: the product list's six (`1253:54208`) unless given; Search's Lens tab gives its five (note `1336:33969`). */
  sorts?: readonly Sort[];
  className?: string;
}) {
  const { params, listing, navigate } = useSetParams();
  const asked = listing.query.sort;
  return (
    <Select
      value={asked && sorts.includes(asked) ? asked : 'default'}
      onValueChange={(value) => {
        const sort = listingSortSchema.safeParse(value);
        if (sort.success) navigate(setSort(params, sort.data));
      }}
      items={Object.fromEntries(sorts.map((s) => [s, dict.filters.sorts[s]]))}
    >
      <SelectTrigger aria-label={dict.filters.sort} className={cn('min-w-30 lg:w-60', className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {sorts.map((s) => (
            <SelectItem key={s} value={s}>{dict.filters.sorts[s]}</SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

/**
 * "Cận mắt", "Lens" and "Ảnh mẫu": which picture every card shows (1095:12358, 1125:314). Cận mắt
 * is the default and never written; switching keeps the page, the filters and the sort.
 *
 * @summary The product list's three view tabs; for other tabs use the kit's Tabs.
 */
export function ListingViews({ dict, className }: { dict: Dictionary; className?: string }) {
  const { params, listing, navigate } = useSetParams();
  return (
    <Tabs
      value={listing.view}
      onValueChange={(view: CardView) => navigate(setView(params, view), { replace: true })}
      className={className}
    >
      <TabsList variant="segmented" aria-label={dict.collection.imageView} className="w-full lg:w-fit">
        {CARD_VIEWS.map((view) => (
          <TabsTrigger key={view} value={view}>
            <Image src={VIEW_PICTURES[view]} alt="" width={32} height={32} className="size-6 rounded-sm object-cover lg:size-8 lg:rounded-lg" />
            {dict.collection.views[view]}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
