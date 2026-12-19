'use client';
import { Checkbox } from '@/components/ui/checkbox';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Droplet, Eye, Info, ListFilter, Wind } from 'lucide-react';
import {
  rxFilterCleared,
  setRxFilterCleared,
  useDefaultRx,
} from '@/features/session/default-rx';
import { formatSph, stepNote } from '@/lib/products/rx-ranges';
import { POWER_GUIDE_SLUG } from './rx-selector';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import {
  LISTING_SORTS,
  listingSortSchema,
  parseRxPair,
  type FilterGroup,
  type FilterGroupId,
  type ListingSort,
} from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { FilterChip } from '@/components/ui/filter-chip';
import { FilterToggle } from '@/components/ui/filter-toggle';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils/cn';
import { CARD_VIEWS, rxPairLabel } from '@/lib/products/plp-card';
import {
  clearFilters,
  clearRx,
  listingHref,
  readListing,
  setRx,
  setSort,
  setView,
  toggleValue,
} from '@/lib/products/listing-url';
import { fill } from '@/lib/i18n/fill';

const COMPARE_ARTICLE = 'silicone-hydrogel-vs-lens-thuong';

/** The Listing the URL holds (`lib/products/listing-url.ts`), and a way to go to an edited one, keeping the scroll. */
function useSetParams() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return {
    params,
    pathname,
    listing: readListing(params),
    navigate(next: URLSearchParams, { replace = false } = {}) {
      router[replace ? 'replace' : 'push'](listingHref(pathname, next), {
        scroll: false,
      });
    },
  };
}

/** A pickable chip. */
function Chip({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1.5 border px-3 py-1.5 text-sm transition-colors',
        pressed
          ? 'border-primary bg-primary/10 text-primary'
          : 'border-border hover:border-foreground/40',
      )}
    >
      {children}
    </button>
  );
}

function CheckRow({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm">
      <Checkbox checked={checked} onChange={onChange} />
      <span>{children}</span>
    </label>
  );
}

function Group({
  value,
  title,
  children,
}: {
  value: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <AccordionItem
      value={value}
      className="border-border border-t py-2 not-last:border-b-0"
    >
      <AccordionTrigger
        className="py-2 text-base font-medium hover:no-underline"
      >
        {title}
      </AccordionTrigger>
      <AccordionContent className="pt-2 pb-4">{children}</AccordionContent>
    </AccordionItem>
  );
}

const SAME = 'same';

function PowerSelect({
  dict,
  eye,
  steps,
  value,
  left,
  onPick,
}: {
  dict: Dictionary;
  eye: 'left' | 'right';
  /** 0, then the powers the Listing read offers. */
  steps: number[];
  value: number | undefined;
  /** The left eye's power, so the right list can offer "Giống mắt trái". */
  left?: number;
  onPick: (sph: number) => void;
}) {
  const t = dict.filters.sidebar.yourRx;
  const label = eye === 'left' ? dict.rx.leftEye : dict.rx.rightEye;
  const offerSame = eye === 'right' && left !== undefined;
  const items: Record<string, string> = Object.fromEntries(
    steps.map((s) => [
      String(s),
      s === 0 ? `${dict.rx.noPower} (${formatSph(0)})` : formatSph(s),
    ]),
  );
  if (offerSame) items[SAME] = `${dict.rx.sameAsLeft} (${formatSph(left)})`;
  // The header states the grid the list is really on, so it can't claim 0.25 where it widens.
  const note = stepNote(steps);
  const step = note.coarse
    ? fill(t.stepCoarse, { fine: note.fine, coarse: note.coarse, below: note.below! })
    : fill(t.step, { fine: note.fine });

  return (
    <div className="min-w-0 space-y-1.5">
      <p className="text-muted-foreground text-xs" aria-hidden>
        {label}
      </p>
      <Select
        value={value === undefined ? null : String(value)}
        onValueChange={(v) => {
          if (v) onPick(v === SAME ? left! : Number(v));
        }}
        items={items}
      >
        <SelectTrigger
          aria-label={label}
          className="w-full tabular-nums"
        >
          <SelectValue placeholder={t.choose} />
        </SelectTrigger>
        <SelectContent
          align="start"
          alignItemWithTrigger={false}
          className="max-h-96 min-w-80 rounded-none p-0"
        >
          <div
            aria-hidden
            className="bg-popover sticky top-0 z-10 flex items-center justify-between gap-3 border-b px-3.5 py-2.5"
          >
            <span className="text-sm font-medium whitespace-nowrap">
              {t.listTitles[eye]}
            </span>
            <span className="text-muted-foreground text-xs whitespace-nowrap">
              {step}
            </span>
          </div>
          {offerSame ? (
            <SelectItem value={SAME} className="rounded-none px-3.5 py-2.5">
              {items[SAME]}
            </SelectItem>
          ) : null}
          {steps.map((s) => (
            <SelectItem
              key={s}
              value={String(s)}
              className="rounded-none px-3.5 py-2.5 tabular-nums"
            >
              {items[String(s)]}
            </SelectItem>
          ))}
          <p
            aria-hidden
            className="bg-popover text-muted-foreground sticky bottom-0 flex items-center gap-1.5 border-t px-3.5 py-2.5 text-xs"
          >
            <Info className="size-3.5" />
            {t.autoNote}
          </p>
        </SelectContent>
      </Select>
    </div>
  );
}

/**
 * "Độ của bạn": a power per eye. Once both are set the grid narrows through `?rx=L,R` and
 * the pair is saved as the shopper's Default Rx (account for a member, device for a guest).
 */
function YourRxFields({ dict, powers }: { dict: Dictionary; powers: number[] }) {
  // 0 is no power for that eye, always offered first (spec #365).
  const steps = [0, ...powers];
  const t = dict.filters.sidebar.yourRx;
  const { params, listing, navigate } = useSetParams();
  const { save } = useDefaultRx();
  const urlRx = listing.query.rx ?? '';
  const [draft, setDraft] = useState<{ left?: number; right?: number }>(
    () => parseRxPair(urlRx) ?? {},
  );
  // Follows the URL when it changes underneath (a clear, the auto-apply, the other copy of this block).
  const [seenRx, setSeenRx] = useState(urlRx);
  if (seenRx !== urlRx) {
    setSeenRx(urlRx);
    setDraft(parseRxPair(urlRx) ?? {});
  }

  const pick = (eye: 'left' | 'right', sph: number) => {
    const next = { ...draft, [eye]: sph };
    setDraft(next);
    if (next.left === undefined || next.right === undefined) return;
    setRxFilterCleared(false);
    const rx = { left: next.left, right: next.right };
    void save(rx);
    navigate(setRx(params, rx));
  };

  return (
    <div className="space-y-3">
      <p className="text-muted-foreground text-xs">{t.subtitle}</p>
      <div className="grid grid-cols-2 gap-2">
        <PowerSelect
          dict={dict}
          eye="left"
          steps={steps}
          value={draft.left}
          onPick={(sph) => pick('left', sph)}
        />
        <PowerSelect
          dict={dict}
          eye="right"
          steps={steps}
          value={draft.right}
          left={draft.left}
          onPick={(sph) => pick('right', sph)}
        />
      </div>
    </div>
  );
}

/**
 * Puts a saved Default Rx on a collection the shopper opens without one. Once the shopper
 * takes it off ("Xoá tất cả", "Xem tất cả"), it stays off for the session. Renders nothing.
 */
export function DefaultRxAutoApply() {
  const { params, listing, navigate } = useSetParams();
  const { defaultRx, ready } = useDefaultRx();
  // A malformed `rx` filters nothing server-side, so it mustn't block the saved Default Rx either.
  const hasRx = listing.query.rx !== undefined;
  const hadRx = useRef(hasRx);

  useEffect(() => {
    if (hadRx.current && !hasRx) setRxFilterCleared(true);
    hadRx.current = hasRx;
    if (!ready || !defaultRx || hasRx || rxFilterCleared()) return;
    navigate(setRx(params, defaultRx, { keepPage: true }), { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, defaultRx?.left, defaultRx?.right, hasRx]);

  return null;
}

/** Mobile: "Nhập độ" beside "Bộ lọc" opens the block as a bottom sheet (Figma M1.1 196:848). */
export function YourRxSheet({ dict, powers }: { dict: Dictionary; powers: number[] }) {
  const t = dict.filters.sidebar.yourRx;
  const locale = usePathname().split('/')[1];
  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button variant="outline" className="h-11 w-full rounded-none" />
        }
      >
        <Eye className="size-4" aria-hidden />
        {t.enter}
      </SheetTrigger>
      <SheetContent
        side="bottom"
        closeLabel={dict.common.close}
        className="gap-0 px-4 pt-6 pb-6"
      >
        <SheetTitle className="mb-3 text-2xl font-semibold tracking-tight">
          {t.title}
        </SheetTitle>
        <YourRxFields dict={dict} powers={powers} />
        <Link
          href={`/${locale}/support/guides/${POWER_GUIDE_SLUG}`}
          className="mt-5 text-sm underline underline-offset-4"
        >
          {t.guide}
        </Link>
      </SheetContent>
    </Sheet>
  );
}

/** Removes the power filter from this listing; the saved Default Rx stays, and isn't re-applied this session. */
function useClearRx() {
  const { params, navigate } = useSetParams();
  return () => {
    setRxFilterCleared(true);
    navigate(clearRx(params));
  };
}

/** "Đang lọc:" — every applied filter as a removable chip, the Default Rx first (Figma 70:622). */
export function ActiveFilters({
  dict,
  locale,
  groups,
}: {
  dict: Dictionary;
  locale: Locale;
  /** The Listing read's filter groups: each chip is labelled from them, and an id they do not list gets none. */
  groups: FilterGroup[];
}) {
  const { params, listing, navigate } = useSetParams();
  const removeRx = useClearRx();
  const c = dict.collection;

  const chips: { id: string; label: string; remove: () => void }[] = [];
  const rx = rxPairLabel(listing.query.rx, dict);
  if (rx) chips.push({ id: 'rx', label: fill(c.rx.chip, { rx }), remove: removeRx });
  for (const group of groups) {
    for (const value of listing.picked[group.id]) {
      const option = group.options.find((o) => o.id === value);
      if (!option) continue;
      chips.push({
        id: `${group.id}:${value}`,
        label: option.label[locale],
        remove: () => navigate(toggleValue(params, group.id, value)),
      });
    }
  }
  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted-foreground">{c.filtering}</span>
      {chips.map((chip) => (
        <FilterChip
          key={chip.id}
          onClick={chip.remove}
          aria-label={fill(c.removeFilter, { name: chip.label })}
        >
          {chip.label}
        </FilterChip>
      ))}
    </div>
  );
}

/** How each group's options are drawn: the current look, fed from the read. The restyle is the filters ticket's. */
const CONTROL: Record<FilterGroupId, 'line' | 'chips' | 'checks'> = {
  material: 'line',
  color: 'chips',
  replacement: 'checks',
  diameter: 'chips',
  makeupStyle: 'chips',
  series: 'checks',
  occasion: 'chips',
  price: 'chips',
};

/**
 * The collection's filter sidebar (Figma PLP 55:2): one collapsible group per filter group the
 * Listing read returns, its options in the read's order, all state in the URL so a filtered page
 * is shareable. Within a group, picks add to a set (Dòng lens holds one); across groups they narrow.
 */
export function CollectionFilters({
  dict,
  locale,
  groups,
  powers,
  showRx = true,
}: {
  dict: Dictionary;
  locale: Locale;
  /** The Listing read's filter groups. */
  groups: FilterGroup[];
  /** The powers the Listing read offers the "Độ của bạn" dropdowns. */
  powers: number[];
  showRx?: boolean;
}) {
  const t = dict.filters.sidebar;
  const facets = dict.nav.facets;
  const { params, listing, navigate } = useSetParams();
  const rxTitleId = useId();
  const titles: Record<FilterGroupId, string> = {
    material: t.lensLine,
    color: facets.color,
    replacement: facets.expiry,
    diameter: t.diameter,
    makeupStyle: t.makeupStyle,
    series: t.series,
    occasion: t.occasion,
    price: t.price,
  };

  const toggle = (key: FilterGroupId, value: string) =>
    navigate(toggleValue(params, key, value));

  return (
    <div>
      <div className="flex items-center justify-between pb-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <ListFilter className="size-5" aria-hidden />
          {t.title}
        </h2>
        {listing.isFiltered ? (
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground text-sm underline underline-offset-4"
            onClick={() => navigate(clearFilters(params))}
          >
            {t.clearAll}
          </button>
        ) : null}
      </div>

      {/* On mobile the block lives in its own "Nhập độ" sheet (194:431), not inside "Bộ lọc". */}
      {showRx ? (
        <section
          aria-labelledby={rxTitleId}
          className="bg-primary/5 mb-4 space-y-3 p-4"
        >
          <h3
            id={rxTitleId}
            className="flex items-center gap-2 text-base font-semibold"
          >
            <Eye className="size-5" aria-hidden />
            {t.yourRx.title}
          </h3>
          <YourRxFields dict={dict} powers={powers} />
        </section>
      ) : null}

      <Accordion multiple defaultValue={groups.map((g) => g.id)}>
        {/* A group the read lists no option for is left out whole, title included. */}
        {groups.filter((g) => g.options.length > 0).map((group) => {
          const picked = listing.picked[group.id];
          const control = CONTROL[group.id];
          return (
            <Group key={group.id} value={group.id} title={titles[group.id]}>
              {control === 'line' ? (
                <div className="space-y-3">
                  {group.options.map((option) => {
                    const checked = picked.includes(option.id);
                    const Icon = option.id === 'moisture' ? Droplet : Wind;
                    return (
                      <label
                        key={option.id}
                        className={cn(
                          'flex cursor-pointer items-start gap-2.5 border p-3 transition-colors',
                          checked
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:border-foreground/40',
                        )}
                      >
                        <Checkbox
                          checked={checked}
                          onChange={() => toggle(group.id, option.id)}
                          className="mt-0.5"
                        />
                        <span className="space-y-1">
                          <span className="flex items-center gap-1.5 text-sm font-semibold">
                            <Icon className="text-primary size-4" aria-hidden />
                            {option.label[locale]}
                          </span>
                          {option.description ? (
                            <span className="text-muted-foreground block text-xs">
                              {option.description[locale]}
                            </span>
                          ) : null}
                        </span>
                      </label>
                    );
                  })}
                  <Link
                    href={`/${locale}/articles/${COMPARE_ARTICLE}`}
                    className="inline-block text-xs underline underline-offset-4"
                  >
                    {t.compareLines}
                  </Link>
                </div>
              ) : control === 'checks' ? (
                <div className="space-y-2.5">
                  {group.options.map((option) => (
                    <CheckRow
                      key={option.id}
                      checked={picked.includes(option.id)}
                      onChange={() => toggle(group.id, option.id)}
                    >
                      {option.label[locale]}
                    </CheckRow>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {group.options.map((option) => (
                    <Chip
                      key={option.id}
                      pressed={picked.includes(option.id)}
                      onClick={() => toggle(group.id, option.id)}
                    >
                      {option.image ? (
                        <Image src={option.image} alt="" width={14} height={14} className="ring-border size-3.5 rounded-full object-cover ring-1" />
                      ) : null}
                      {option.label[locale]}
                    </Chip>
                  ))}
                </div>
              )}
            </Group>
          );
        })}
      </Accordion>
    </div>
  );
}

/** "Sắp xếp: …" above the grid. `default` is the Listing's own order and never written to the URL. */
export function CollectionSort({ dict }: { dict: Dictionary }) {
  const { params, listing, navigate } = useSetParams();
  const label = (sort: ListingSort) =>
    fill(dict.filters.sidebar.sortBy, { sort: dict.filters.sorts[sort] });

  return (
    <Select
      value={listing.query.sort ?? 'default'}
      onValueChange={(value) => {
        const sort = listingSortSchema.safeParse(value);
        if (sort.success) navigate(setSort(params, sort.data));
      }}
      // Base UI reads the trigger's text from `items`, so the chosen sort reads "Sắp xếp: …".
      items={Object.fromEntries(LISTING_SORTS.map((s) => [s, label(s)]))}
    >
      <SelectTrigger
        variant="underline"
        aria-label={dict.filters.sort}
        className="min-w-44"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {LISTING_SORTS.map((s) => (
            <SelectItem key={s} value={s}>
              {dict.filters.sorts[s]}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

/** Mobile: "Bộ lọc" opens the same groups in a sheet (Figma PLP 194:431). */
export function CollectionFiltersSheet({
  dict,
  locale,
  groups,
}: {
  dict: Dictionary;
  locale: Locale;
  /** The Listing read's filter groups. */
  groups: FilterGroup[];
}) {
  return (
    <Sheet>
      <SheetTrigger
        render={
          <FilterToggle className="w-full justify-center" />
        }
      >
        {dict.filters.sidebar.title}
      </SheetTrigger>
      <SheetContent
        side="left"
        closeLabel={dict.common.close}
        className="w-full max-w-sm overflow-y-auto p-4 pt-12"
      >
        <SheetTitle className="sr-only">
          {dict.filters.sidebar.title}
        </SheetTitle>
        <CollectionFilters dict={dict} locale={locale} groups={groups} powers={[]} showRx={false} />
      </SheetContent>
    </Sheet>
  );
}

/**
 * "Xem ảnh: Vân lens / Người mẫu / Cận mắt" switches every card's photo (Figma 55:231, 194:471).
 * Kept in `?view=` so a shared link shows the same photos; the paging stays. Người mẫu is the default.
 */
export function CollectionImageView({ dict, className }: { dict: Dictionary; className?: string }) {
  const { params, listing, navigate } = useSetParams();
  const current = listing.view;
  return (
    <div role="group" aria-label={dict.collection.imageView} className={cn('flex items-center gap-2 lg:gap-3', className)}>
      <span className="text-[11px] text-muted-foreground lg:text-sm" aria-hidden>{dict.collection.imageView}</span>
      <div className="flex gap-1.5 lg:gap-0 lg:border lg:border-border">
        {CARD_VIEWS.map((view) => (
          <button
            key={view}
            type="button"
            aria-pressed={current === view}
            onClick={() => navigate(setView(params, view), { replace: true })}
            className={cn(
              'border px-2.5 py-1 text-[11px] whitespace-nowrap transition-colors lg:border-0 lg:px-3.5 lg:py-2 lg:text-sm',
              current === view ? 'border-foreground bg-foreground text-background' : 'border-border hover:bg-muted',
            )}
          >
            {dict.viewer.tabs[view]}
          </button>
        ))}
      </div>
    </div>
  );
}
