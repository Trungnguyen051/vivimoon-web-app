'use client';
import Image, { type StaticImageData } from 'next/image';
import type { ReactNode } from 'react';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { LISTING_SORTS, listingSortSchema, type ListingSort as Sort } from '@/lib/api/schemas/catalog';
import { CARD_VIEWS, type CardView } from '@/lib/products/plp-card';
import { markFiltersHidden, type ListingMarks } from '@/lib/products/listing-marks';
import { setSort, setView } from '@/lib/products/listing-url';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { FilterToggle } from '@/components/ui/filter-toggle';
import { cn } from '@/lib/utils/cn';
import { ListingMarksContext, useListingMarks } from './use-listing-marks';
import { useSetParams } from './use-set-params';
import closeUp from '@/assets/listing/view-close-up.png';
import eye from '@/assets/listing/view-lens.png';
import face from '@/assets/listing/view-model.png';

/** The view's own small picture and its zoom inside the box that clips it, the same at both widths (504:2892, 1116:412); `width` is what the zoom shows at `lg`. */
const VIEW_PICTURES: Record<CardView, { src: StaticImageData; width: number; zoom: string }> = {
  closeUp: { src: closeUp, width: 46, zoom: 'top-[-0.76%] left-[-20.82%] size-[141.64%]' },
  eye: { src: eye, width: 52, zoom: 'top-[-20.02%] left-[-30.85%] size-[161.7%]' },
  face: { src: face, width: 32, zoom: 'inset-0 size-full' },
};

/**
 * The product list's frame below the banner (desktop 1098:70787, 1095:14499): "Ẩn bộ lọc" /
 * "Hiện bộ lọc" above the filter column and the list beside it. Hiding the column is a mark the server reads,
 * not the address (ADR 0036), and holds until the browser is closed; the grid widens from three columns to four.
 * Mobile has no column: its filters open in a sheet from the toolbar.
 *
 * @summary The product list's filter column and list, with the desktop button that hides the column; not for any other page.
 */
export function ListingFrame({ dict, marks, page, pageSize, filters, chips, children }: {
  dict: Dictionary;
  /** The marks the server drew the list from. */
  marks: ListingMarks;
  /** The page served, and the size it was served at: when the size changes, the shopper is moved to the page that holds its first lens. */
  page: number;
  pageSize: number;
  /** The desktop filter column. */
  filters: ReactNode;
  /** The desktop chips, drawn on the button's row above the list (1095:9685). */
  chips?: ReactNode;
  /** The toolbar, the grid and the pagination. */
  children: ReactNode;
}) {
  const listing = useListingMarks(marks, page, pageSize);
  const shown = !listing.shown.filtersHidden;
  return (
    <Collapsible
      open={shown}
      onOpenChange={(open) => listing.press('filtersHidden', !open, () => markFiltersHidden(!open))}
      data-filters={shown ? 'shown' : 'hidden'}
      className="group/listing"
    >
      <div data-arrive className="mb-4 hidden items-start gap-10 lg:flex">
        <div className="w-74 shrink-0">
          <CollapsibleTrigger
            aria-busy={listing.busy === 'filtersHidden'}
            render={<FilterToggle shown={shown} className="aria-busy:cursor-progress aria-busy:opacity-50" />}
          >
            {shown ? dict.filters.hide : dict.filters.show}
          </CollapsibleTrigger>
        </div>
        <div className="min-w-0 flex-1">{chips}</div>
      </div>
      <div className="flex items-start gap-10">
        {/* Sticky below the site header; the column inside scrolls by itself (1095:18643). */}
        <CollapsibleContent render={<aside />} className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] w-74 shrink-0 flex-col lg:flex">{filters}</CollapsibleContent>
        <ListingMarksContext value={listing}>
          <div className="min-w-0 flex-1">{children}</div>
        </ListingMarksContext>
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
  const { listing, navigate } = useSetParams();
  const asked = listing.query.sort;
  return (
    <Select
      value={asked && sorts.includes(asked) ? asked : 'default'}
      onValueChange={(value) => {
        const sort = listingSortSchema.safeParse(value);
        if (sort.success) navigate((latest) => setSort(latest, sort.data));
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
 * @summary The product list's three photo views; for another switch in place use the kit's ToggleGroup.
 */
export function ListingViews({ dict, className }: { dict: Dictionary; className?: string }) {
  const { listing, navigate } = useSetParams();
  return (
    <ToggleGroup
      variant="segmented"
      aria-label={dict.collection.imageView}
      value={[listing.view]}
      onValueChange={([view]) => navigate((latest) => setView(latest, view), { replace: true })}
      className={className}
    >
      {CARD_VIEWS.map((view) => {
        const { src, width, zoom } = VIEW_PICTURES[view];
        return (
          // Three equal buttons, as drawn: the picture's box may not widen its own on a narrow phone.
          <ToggleGroupItem key={view} value={view} className="min-w-0">
            <span className="relative size-6 shrink-0 overflow-hidden rounded-sm lg:size-8 lg:rounded-lg">
              <Image src={src} alt="" width={width} height={width} className={cn('absolute max-w-none', zoom)} />
            </span>
            {dict.collection.views[view]}
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}
