'use client';
import { Checkbox } from '@/components/ui/checkbox';
import { Radio } from '@/components/ui/radio';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { Eye, InfoCircle } from '@untitledui/icons';
import {
  rxFilterCleared,
  setRxFilterCleared,
  useDefaultRx,
} from '@/features/session/default-rx';
import { formatSph, stepNote } from '@/lib/products/rx-ranges';
import { POWER_GUIDE_SLUG } from './rx-selector';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import {
  FILTER_GROUP_IDS,
  parseRxPair,
  type FilterGroup,
  type FilterGroupId,
} from '@/lib/api/schemas/catalog';
import type { Locale } from '@/lib/i18n/config';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
import {
  clearFilters,
  readListing,
  setRx,
  toggleValue,
  type FilterKey,
} from '@/lib/products/listing-url';
import { fill } from '@/lib/i18n/fill';
import { useSetParams } from './use-set-params';
import { usePathname } from 'next/navigation';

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
            <InfoCircle className="size-3.5" />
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

/** How a group's options are picked: one Dòng lens, colour chips, or checkboxes. */
type FilterControl = 'one' | 'chips' | 'checks';

/** Each group's control and its name in the dictionary; a Record, so no group can be left out. */
const GROUP_LOOK: Record<FilterGroupId, { control: FilterControl; name: (dict: Dictionary) => string }> = {
  material: { control: 'one', name: (d) => d.filters.sidebar.lensLine },
  color: { control: 'chips', name: (d) => d.nav.facets.color },
  replacement: { control: 'checks', name: (d) => d.nav.facets.expiry },
  diameter: { control: 'checks', name: (d) => d.filters.sidebar.diameter },
  makeupStyle: { control: 'checks', name: (d) => d.filters.sidebar.makeupStyle },
  series: { control: 'checks', name: (d) => d.filters.sidebar.series },
  occasion: { control: 'checks', name: (d) => d.filters.sidebar.occasion },
  price: { control: 'checks', name: (d) => d.filters.sidebar.price },
};

/**
 * The eight filter groups as the column, the sheet and the chips draw them (spec #365), in the
 * read's order: each group's id, the address param that holds its picks, its control, and its
 * name in the dictionary. Options come from the Listing read; this list holds none.
 */
export const FILTER_GROUPS: readonly { id: FilterGroupId; param: FilterKey; control: FilterControl; name: (dict: Dictionary) => string }[] =
  FILTER_GROUP_IDS.map((id) => ({ id, param: id, ...GROUP_LOOK[id] }));

/** Each described group with the read's options for it; a group the read lists no option for is left out. */
const withOptions = (groups: FilterGroup[]) =>
  FILTER_GROUPS.flatMap((g) => {
    const options = groups.find((r) => r.id === g.id)?.options ?? [];
    return options.length > 0 ? [{ ...g, options }] : [];
  });

/** One group's options, drawn with the control its description names. */
function GroupOptions({ control, name, options, locale, on, toggle, idBase }: {
  control: FilterControl;
  name: string;
  options: FilterGroup['options'];
  locale: Locale;
  on: (id: string) => boolean;
  toggle: (id: string) => void;
  /** Unique per group, for the radios' name and each description's id. */
  idBase: string;
}) {
  switch (control) {
    case 'one':
      return (
        <div role="radiogroup" aria-label={name} className="flex flex-col gap-3">
          {options.map((option) => (
            <div key={option.id} className="flex items-start gap-3">
              <Radio
                name={idBase}
                id={`${idBase}-${option.id}`}
                checked={on(option.id)}
                onChange={() => toggle(option.id)}
                aria-describedby={option.description ? `${idBase}-${option.id}-d` : undefined}
              />
              <div className="flex min-w-0 flex-col gap-1">
                <label htmlFor={`${idBase}-${option.id}`} className="cursor-pointer text-body-16 text-neutral-1">
                  {option.label[locale]}
                </label>
                {option.description ? (
                  <p id={`${idBase}-${option.id}-d`} className="text-body-14 text-neutral-2">
                    {option.description[locale]}
                  </p>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      );
    case 'chips':
      return (
        <div className="flex flex-wrap gap-2">
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={on(option.id)}
              onClick={() => toggle(option.id)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-body-16 transition-colors duration-fast ease-out focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                on(option.id) ? 'border-neutral-1 bg-neutral-1 text-white' : 'border-neutral-4 bg-white text-neutral-1',
              )}
            >
              {option.image ? (
                <Image src={option.image} alt="" width={16} height={16} className="size-4 rounded-full object-cover" />
              ) : null}
              {option.label[locale]}
            </button>
          ))}
        </div>
      );
    case 'checks':
      return (
        <div className="flex flex-col gap-2.5">
        {options.map((option) => (
          <label key={option.id} className="flex cursor-pointer items-center gap-2.5 text-body-16 text-neutral-1">
            <Checkbox checked={on(option.id)} onChange={() => toggle(option.id)} />
            {option.label[locale]}
          </label>
        ))}
      </div>
      );
    default: {
      const unknown: never = control;
      throw new Error(`no control ${String(unknown)}`);
    }
  }
}

/**
 * The eight groups as collapsible sections, all open (desktop column 1095:11511, sheet 1253:44173).
 * Pure: the picks come in through `params` and every pick goes out through `onEdit`, so the column
 * writes it to the address at once and the sheet holds it until "Áp dụng".
 */
function FilterGroupList({ dict, locale, groups, params, onEdit }: {
  dict: Dictionary;
  locale: Locale;
  groups: FilterGroup[];
  params: URLSearchParams;
  onEdit: (next: URLSearchParams) => void;
}) {
  const picked = readListing(params).picked;
  const shown = withOptions(groups);
  const descriptionId = useId();
  return (
    <Accordion multiple defaultValue={shown.map((g) => g.id)}>
      {shown.map((group) => {
        const name = group.name(dict);
        const on = (id: string) => picked[group.param].includes(id);
        const toggle = (id: string) => onEdit(toggleValue(params, group.param, id));
        return (
          <AccordionItem key={group.id} value={group.id} className="border-t border-neutral-5 py-3 not-last:border-b-0 lg:py-4">
            <AccordionTrigger className="py-0 text-body-16 hover:no-underline lg:text-body-18 **:data-[slot=accordion-trigger-icon]:size-6 **:data-[slot=accordion-trigger-icon]:text-neutral-1">
              {name}
            </AccordionTrigger>
            <AccordionContent className="pt-3 pb-0">
              <GroupOptions control={group.control} name={name} options={group.options} locale={locale} on={on} toggle={toggle} idBase={`${descriptionId}-${group.id}`} />
            </AccordionContent>
          </AccordionItem>
        );
      })}
    </Accordion>
  );
}

/**
 * One chip per picked value, in group order, labelled from the read, each removing its value;
 * then "Xoá lọc", which removes every filter and nothing else. Nothing when nothing is picked.
 * An id the read does not list gets no chip. The power is never a chip.
 */
function FilterChipList({ dict, locale, groups, params, onEdit }: {
  dict: Dictionary;
  locale: Locale;
  groups: FilterGroup[];
  params: URLSearchParams;
  onEdit: (next: URLSearchParams) => void;
}) {
  const picked = readListing(params).picked;
  const chips = withOptions(groups).flatMap((group) =>
    picked[group.param].flatMap((id) => {
      const option = group.options.find((o) => o.id === id);
      return option ? [{ key: `${group.id}:${id}`, label: option.label[locale], next: () => toggleValue(params, group.param, id) }] : [];
    }),
  );
  if (chips.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap lg:items-start lg:gap-4">
      <ul className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-wrap lg:gap-2">
        {chips.map((chip) => (
          <li key={chip.key} className="flex">
            <FilterChip onClick={() => onEdit(chip.next())} aria-label={fill(dict.collection.removeFilter, { name: chip.label })}>
              {chip.label}
            </FilterChip>
          </li>
        ))}
      </ul>
      <Button variant="link" size="sm" className="lg:text-body-18" onClick={() => onEdit(clearFilters(params))}>
        {dict.filters.clearFilters}
      </Button>
    </div>
  );
}

/**
 * Desktop: the chips of the filters in the address, with "Xoá lọc", on the "Ẩn bộ lọc" row
 * (1095:9685, 1095:10845). Each X and "Xoá lọc" go to the address at once.
 *
 * @summary The product list's applied-filter chips on desktop; on a phone the chips are inside `CollectionFiltersSheet`.
 */
export function ActiveFilters({ dict, locale, groups }: {
  dict: Dictionary;
  locale: Locale;
  /** The Listing read's filter groups: each chip is labelled from them, and an id they do not list gets none. */
  groups: FilterGroup[];
}) {
  const { params, navigate } = useSetParams();
  return <FilterChipList dict={dict} locale={locale} groups={groups} params={params} onEdit={navigate} />;
}

/**
 * The desktop filter column (1095:10530, 1095:11511): the power box pinned at its top, then the
 * eight groups, which scroll by themselves inside the sticky column (1095:18643, 1095:18640).
 * A pick goes to the address at once, back on page 1.
 *
 * @summary The product list's desktop filter column; on a phone use `CollectionFiltersSheet`.
 */
export function CollectionFilters({ dict, locale, groups, powers }: {
  dict: Dictionary;
  locale: Locale;
  /** The Listing read's filter groups. */
  groups: FilterGroup[];
  /** The powers the Listing read offers the "Độ của bạn" dropdowns. */
  powers: number[];
}) {
  const { params, navigate } = useSetParams();
  const rxTitleId = useId();
  return (
    <div className="flex max-h-full min-h-0 flex-col">
      {/* The power box keeps its earlier look until its own ticket restyles it. */}
      <section aria-labelledby={rxTitleId} className="mb-4 shrink-0 space-y-3 rounded-lg border border-neutral-5 bg-primary-2 p-4">
        <h3 id={rxTitleId} className="flex items-center gap-2 text-body-16">
          <Eye className="size-5" aria-hidden />
          {dict.filters.sidebar.yourRx.title}
        </h3>
        <YourRxFields dict={dict} powers={powers} />
      </section>
      {/* The scrollbar shows on hover and while scrolling, as drawn. */}
      <div className="min-h-0 overflow-y-auto [scrollbar-color:transparent_transparent] [scrollbar-width:thin] hover:[scrollbar-color:var(--color-neutral-4)_transparent] focus-within:[scrollbar-color:var(--color-neutral-4)_transparent]">
        <FilterGroupList dict={dict} locale={locale} groups={groups} params={params} onEdit={navigate} />
      </div>
    </div>
  );
}

/**
 * Mobile: "Bộ lọc" opens the kit's Sheet from the bottom (1253:44173, 1253:50001), titled
 * "Bộ lọc": the chips, the groups, and "Áp dụng" fixed at the bottom. Picks are held in the
 * sheet and reach the address only on "Áp dụng"; X drops them, and reopening shows the applied ones.
 *
 * @summary The product list's filters on a phone; on desktop use `CollectionFilters`.
 */
export function CollectionFiltersSheet({ dict, locale, groups }: {
  dict: Dictionary;
  locale: Locale;
  /** The Listing read's filter groups. */
  groups: FilterGroup[];
}) {
  const { params, navigate } = useSetParams();
  const [open, setOpen] = useState(false);
  // The held picks: the address as it would be. Kept through the closing slide, set afresh on each opening.
  const [held, setHeld] = useState(() => new URLSearchParams(params));
  const t = dict.filters.sidebar;
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (next) setHeld(new URLSearchParams(params));
        setOpen(next);
      }}
    >
      <SheetTrigger render={<FilterToggle className="h-10 gap-1.5 rounded-xl border-neutral-4 px-3" />}>
        {t.title}
      </SheetTrigger>
      <SheetContent side="bottom" closeLabel={dict.common.close} className="max-h-[calc(100dvh-5rem)] gap-0 rounded-t-3xl">
        <SheetTitle className="shrink-0 p-4 pr-12 text-body-20">{t.title}</SheetTitle>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 pb-4">
          <FilterChipList dict={dict} locale={locale} groups={groups} params={held} onEdit={setHeld} />
          <FilterGroupList dict={dict} locale={locale} groups={groups} params={held} onEdit={setHeld} />
        </div>
        <div className="shrink-0 bg-white px-4 py-3 shadow-[0_-3px_8px_0_rgb(0_0_0/0.12)]">
          <Button
            size="lg"
            className="h-12 w-full"
            onClick={() => {
              navigate(held);
              setOpen(false);
            }}
          >
            {dict.filters.apply}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
