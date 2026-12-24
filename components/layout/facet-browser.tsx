'use client';
import { useRef, useState, type MouseEvent } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { ProductMenu, ProductMenuGroup } from '@/lib/api/schemas/catalog';
import { Swatch, menuGroupHref, menuValueHref, menuValueId, swatchOf } from './facet-value';
import { browserMarks, markFiltersHidden } from '@/lib/products/listing-marks';
import { productListPath } from '@/lib/products/listing-url';
import { isPlainClick } from '@/lib/utils/plain-click';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';

/** The space between values: colours sit closer, as the panel frames draw them. */
const VALUE_GAP: Record<ProductMenuGroup['id'], string> = { color: 'gap-4', expiry: 'gap-6', diameter: 'gap-6', accessories: 'gap-6' };
// Colours are drawn at 16px beside their swatches, every other value at 18px.
const VALUE_TEXT: Record<ProductMenuGroup['id'], string> = {
  color: 'text-body-16', expiry: 'text-body-18', diameter: 'text-body-18', accessories: 'text-body-18',
};

/**
 * Sản phẩm, as the design draws it: four Lens Facets down the left, the active facet's
 * values down the right (#87). The groups and their values are the catalog's product-menu
 * read, which the shell reads on the server (spec #365).
 *
 * The old menu listed five collection names — how Vivimoon groups its stock, not what a
 * shopper came to decide. This answers the questions they actually arrive with.
 *
 * One DOM serves pointer and keyboard. A separate flattened structure for keyboard users
 * was rejected as two things that can drift, so hovering and arrowing do the same thing:
 * make a facet active and swap the column beside it. Màu sắc is active on open — a panel
 * that waits to be aimed at is useless before you aim.
 *
 * The facets are links as well as a switcher, which is why this is not a `tablist`:
 * `role="tab"` would override the link semantics and stop announcing that they navigate.
 * `aria-current="true"` says which one is showing — "current within a set" is exactly
 * what it means — and the values list is named by the facet it belongs to, so moving into
 * it says whose values these are rather than leaving colour to carry that alone.
 */
export function FacetBrowser({ locale, dict, menu, seeAllHref }: { locale: Locale; dict: Dictionary; menu: ProductMenu; seeAllHref: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const facets: ProductMenuGroup[] = menu.groups;
  const [active, setActive] = useState(0);
  // The Lens Facet whose values are fading out, stacked under the new ones, for the crossfade.
  const [leaving, setLeaving] = useState<number | null>(null);
  const facetRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const activeFacet = facets[active];
  const facetDomId = (facet: ProductMenuGroup) => `facet-${facet.id}`;

  /** Changing Lens Facet crossfades the values over fast: the old column fades out as the new one fades in. */
  const show = (index: number) => {
    if (index === active) return;
    setLeaving(active);
    setActive(index);
  };

  /** A lens group's name leads to a section of the filter column, which the list leaves out while the filters are hidden (ADR 0036). */
  const showFilters = (event: MouseEvent) => {
    // A click that opens another tab leaves this list as it is.
    const stale = isPlainClick(event) && browserMarks().filtersHidden && pathname === productListPath(locale);
    markFiltersHidden(false);
    // On the list itself only the hash may move, which asks the server for nothing. After the link's own navigation: Next drops a
    // refresh sent before one. Without a connection a failed refresh would load the page anew; the list asks once there is one.
    if (stale && navigator.onLine) queueMicrotask(() => router.refresh());
  };

  /** Arrowing moves focus and the panel together, so both input modes see one thing. */
  const onKeyDown = (event: React.KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: facets.length - 1,
    };
    const next = moves[event.key];
    if (next === undefined) return;

    event.preventDefault();
    const index = Math.max(0, Math.min(facets.length - 1, next));
    show(index);
    facetRefs.current[index]?.focus();
  };

  const valuesClass = (facet: ProductMenuGroup) =>
    cn('col-start-3 row-span-2 row-start-1 flex flex-col', VALUE_GAP[facet.id]);

  const values = (facet: ProductMenuGroup) =>
    facet.values.map((value) => {
      const swatch = swatchOf(value);
      return (
        <li key={menuValueId(value)}>
          <Link href={menuValueHref(value, locale)} prefetch={false} className={cn('flex items-center gap-2 text-foreground', VALUE_TEXT[facet.id])}>
            {value.label[locale]}
            {swatch ? <Swatch src={swatch} /> : null}
          </Link>
        </li>
      );
    });

  return (
    // Drawn as two columns split by a rule: the groups with "Xem tất cả" under them, and the
    // active group's values. "Xem tất cả" comes last in the document so that Tab goes from the
    // groups straight into the values, as it did before the button was drawn.
    <div className="grid w-[489px] grid-cols-[200px_auto_1fr] grid-rows-[auto_1fr] gap-x-6 gap-y-6">
      <ul className="col-start-1 row-start-1 flex flex-col gap-4" onKeyDown={onKeyDown}>
        {facets.map((facet, index) => {
          const isActive = index === active;
          return (
            <li key={facet.id}>
              <Link
                id={facetDomId(facet)}
                ref={(node) => { facetRefs.current[index] = node; }}
                href={menuGroupHref(facet.id, locale)}
                prefetch={false}
                onClick={facet.id === 'accessories' ? undefined : showFilters}
                aria-current={isActive ? 'true' : undefined}
                // Roving tabindex: one stop for the whole column, then Tab moves on into
                // the values of whichever facet that stop left showing.
                tabIndex={isActive ? 0 : -1}
                onMouseEnter={() => show(index)}
                onFocus={() => show(index)}
                className={cn(
                  'flex items-center gap-2 text-body-16 transition-colors duration-fast ease-out',
                  isActive ? 'text-primary-4' : 'text-foreground',
                )}
              >
                {dict.nav.facets[facet.id]}
                {isActive ? <ArrowRight className="size-6" aria-hidden="true" /> : null}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="col-start-2 row-span-2 row-start-1 w-px bg-border" aria-hidden="true" />

      {/* Both columns share one grid cell. Keyed on the Lens Facet, so each change mounts a
          fresh column that fades in, while the one it replaces fades out and then goes. The
          leaving one comes second, so Tab from the Lens Facets reaches the live values first. */}
      <ul
        key={activeFacet.id}
        aria-labelledby={facetDomId(activeFacet)}
        className={cn(valuesClass(activeFacet), 'transition-opacity duration-fast ease-out starting:opacity-0')}
      >
        {values(activeFacet)}
      </ul>
      {leaving === null || leaving === active ? null : (
        <ul
          key={`leaving-${facets[leaving].id}`}
          aria-hidden="true"
          inert
          onTransitionEnd={() => setLeaving(null)}
          className={cn(valuesClass(facets[leaving]), 'opacity-0 transition-opacity duration-fast ease-in-out starting:opacity-100')}
        >
          {values(facets[leaving])}
        </ul>
      )}

      {/* Products Home, the Sản phẩm item's own address, under every group, Phụ kiện's included (spec #436 A1). */}
      <Link
        href={seeAllHref}
        className={cn(buttonVariants(), 'col-start-1 row-start-2 self-start justify-self-start')}
      >
        {dict.nav.seeAll}
      </Link>
    </div>
  );
}
