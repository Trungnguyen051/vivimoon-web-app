'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { LENS_FACETS, facetHref, facetValueHref, type FacetId, type FacetValue, type LensFacet } from '@/lib/products/lens-facets';
import { Swatches, valueLabel } from './facet-value';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';

/** The space between values: colours sit closer, as the panel frames draw them. */
const VALUE_GAP: Record<FacetId, string> = { color: 'gap-4', expiry: 'gap-6', diameter: 'gap-6', accessories: 'gap-6' };
// Colours are drawn at 16px beside their swatches, every other value at 18px.
const VALUE_TEXT: Record<FacetValue['kind'], string> = {
  colour: 'text-body-16', expiry: 'text-body-18', diameter: 'text-body-18', accessory: 'text-body-18',
};

/**
 * Sản phẩm, as the design draws it: four Lens Facets down the left, the active facet's
 * values down the right (#87).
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
export function FacetBrowser({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const [active, setActive] = useState(0);
  // The Lens Facet whose values are fading out, stacked under the new ones, for the crossfade.
  const [leaving, setLeaving] = useState<number | null>(null);
  const facetRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const activeFacet: LensFacet = LENS_FACETS[active];
  const facetDomId = (facet: LensFacet) => `facet-${facet.id}`;

  /** Changing Lens Facet crossfades the values over fast: the old column fades out as the new one fades in. */
  const show = (index: number) => {
    if (index === active) return;
    setLeaving(active);
    setActive(index);
  };

  /** Arrowing moves focus and the panel together, so both input modes see one thing. */
  const onKeyDown = (event: React.KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowDown: active + 1, ArrowUp: active - 1, Home: 0, End: LENS_FACETS.length - 1,
    };
    const next = moves[event.key];
    if (next === undefined) return;

    event.preventDefault();
    const index = Math.max(0, Math.min(LENS_FACETS.length - 1, next));
    show(index);
    facetRefs.current[index]?.focus();
  };

  const valuesClass = (facet: LensFacet) =>
    cn('col-start-3 row-span-2 row-start-1 flex flex-col', VALUE_GAP[facet.id]);

  const values = (facet: LensFacet) =>
    facet.values.map((value) => (
      <li key={value.id}>
        <Link
          href={facetValueHref(value, locale)}
          className={cn('flex items-center gap-2 text-foreground', VALUE_TEXT[value.kind])}
        >
          {valueLabel(value, dict)}
          {value.kind === 'colour' ? <Swatches value={value} /> : null}
        </Link>
      </li>
    ));

  return (
    // Drawn as two columns split by a rule: the groups with "Xem tất cả" under them, and the
    // active group's values. "Xem tất cả" comes last in the document so that Tab goes from the
    // groups straight into the values, as it did before the button was drawn.
    <div className="grid w-[489px] grid-cols-[200px_auto_1fr] grid-rows-[auto_1fr] gap-x-6 gap-y-6">
      <ul className="col-start-1 row-start-1 flex flex-col gap-4" onKeyDown={onKeyDown}>
        {LENS_FACETS.map((facet, index) => {
          const isActive = index === active;
          return (
            <li key={facet.id}>
              <Link
                id={facetDomId(facet)}
                ref={(node) => { facetRefs.current[index] = node; }}
                href={facetHref(locale)}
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
          key={`leaving-${LENS_FACETS[leaving].id}`}
          aria-hidden="true"
          inert
          onTransitionEnd={() => setLeaving(null)}
          className={cn(valuesClass(LENS_FACETS[leaving]), 'opacity-0 transition-opacity duration-fast ease-in-out starting:opacity-100')}
        >
          {values(LENS_FACETS[leaving])}
        </ul>
      )}

      {/* Phụ kiện's opens the accessories list (kit variant 1095:10773), every other group's the lens list. */}
      <Link
        href={activeFacet.id === 'accessories' ? `/${locale}/collection/accessories` : facetHref(locale)}
        className={cn(buttonVariants(), 'col-start-1 row-start-2 self-start justify-self-start')}
      >
        {dict.nav.seeAll}
      </Link>
    </div>
  );
}
