'use client';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import Image from 'next/image';
import { useEffect, useId, useRef, useState } from 'react';
import {
  rxFilterCleared,
  useDefaultRx,
  useSaveDefaultRx,
} from '@/features/session/default-rx';
import { sessionFlag, useSessionFlag } from '@/features/session/session-flag';
import { useSessionStore } from '@/features/session/session-store';
import { showToast } from '@/features/toast/toast-store';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import {
  FILTER_GROUP_IDS,
  parseRxPair,
  type FilterGroup,
  type FilterGroupId,
} from '@/lib/api/schemas/catalog';
import type { DefaultRx } from '@/lib/api/schemas/rx';
import type { Locale } from '@/lib/i18n/config';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { FilterChip } from '@/components/ui/filter-chip';
import { FilterToggle } from '@/components/ui/filter-toggle';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { cn } from '@/lib/utils/cn';
import {
  clearFilters,
  readListing,
  setRx,
  toggleValue,
  type FilterKey,
} from '@/lib/products/listing-url';
import { fill } from '@/lib/i18n/fill';
import { listingUnderWay, useSetParams } from './use-set-params';
import { PowerBox } from './power-box';

/** Both eyes at 0: no power, which the address holds as no `rx=`. */
const NO_POWER: DefaultRx = { left: 0, right: 0 };
const isNoPower = (rx: DefaultRx) => rx.left === 0 && rx.right === 0;

/** The power a set of params holds; none (0 / 0) when `rx=` is absent or malformed. */
const powerIn = (params: URLSearchParams) => parseRxPair(params.get('rx') ?? '') ?? NO_POWER;

/** The power the member signed in now has saved; none when they have none. */
const ownPower = () => useSessionStore.getState().user?.defaultRx ?? NO_POWER;

/**
 * Saves a chosen power as the Default Rx (the account for a member, the device for a guest), saying so if it fails. When another
 * member turns out to be signed in, the address gets their own power: the next pick would save the last one's other eye as theirs.
 */
function useSaveRx(dict: Dictionary, navigate: ReturnType<typeof useSetParams>['navigate']) {
  // The answer may come after the address has changed, or after the shopper has left the list.
  const navigateNow = useRef<typeof navigate | null>(null);
  useEffect(() => {
    navigateNow.current = navigate;
    return () => { navigateNow.current = null; };
  });
  const save = useSaveDefaultRx();
  return (rx: DefaultRx) => {
    rxFilterCleared.set(false);
    void save(rx).then((saved) => {
      if (saved === null) navigateNow.current?.((latest) => setRx(latest, ownPower()), { replace: true });
      else if (!saved) showToast('error', dict.filters.sidebar.yourRx.saveFailed);
    });
  };
}

/** The power box on the address: a choice is saved and written to `rx=` at once, back on page 1. */
function AddressPowerBox({ dict, powers, onClose }: { dict: Dictionary; powers: number[]; onClose?: () => void }) {
  const { params, navigate } = useSetParams();
  const saveRx = useSaveRx(dict, navigate);
  return (
    <PowerBox
      dict={dict}
      powers={powers}
      rx={powerIn(params)}
      onPick={(eye) => navigate((latest) => {
        const rx = { ...powerIn(latest), ...eye };
        saveRx(rx);
        return setRx(latest, rx);
      })}
      onClose={onClose}
    />
  );
}

/** Set by the mobile page box's X: the box stays hidden on the page until the visit ends. */
export const pageBoxHidden = sessionFlag('vivimoon-power-box-hidden');

/**
 * The power box on the mobile page, above the toolbar (1253:56250). Its X hides it until the visit
 * ends (session storage); the box at the top of the filter sheet still shows. Hidden from `lg`,
 * where the column carries the box.
 *
 * @summary The product list's power box on a phone's page; on desktop it is in `CollectionFilters`.
 */
export function PagePowerBox({ dict, powers }: {
  dict: Dictionary;
  /** The powers the Listing read offers the two dropdowns. */
  powers: number[];
}) {
  const [closed, setClosed] = useState(false);
  // Drawn on the server, then hidden on arrival if the shopper closed it earlier in this visit.
  const closedEarlier = useSessionFlag(pageBoxHidden);
  if (closed || closedEarlier) return null;
  return (
    <div data-arrive className="mb-3 lg:hidden">
      <AddressPowerBox
        dict={dict}
        powers={powers}
        onClose={() => {
          pageBoxHidden.set(true);
          // Hidden here even when storage is blocked; then it comes back on the next page.
          setClosed(true);
        }}
      />
    </div>
  );
}

/**
 * Puts a saved Default Rx on a collection the shopper opens without one, keeping the page. Once
 * the power leaves the address, it stays off for the session. Renders nothing.
 */
export function DefaultRxAutoApply() {
  const { listing, navigate } = useSetParams();
  const { defaultRx, ready } = useDefaultRx();
  // A malformed `rx` filters nothing server-side, so it mustn't block the saved Default Rx either.
  const hasRx = listing.query.rx !== undefined;
  const hadRx = useRef(hasRx);

  useEffect(() => {
    if (hadRx.current && !hasRx) rxFilterCleared.set(true);
    hadRx.current = hasRx;
    // A saved 0 / 0 is no power: the address would not change.
    if (!ready || !defaultRx || hasRx || rxFilterCleared.get() || isNoPower(defaultRx)) return;
    // Nor over a power the shopper picked before the saved one was read, whose list is on its way.
    if (readListing(new URLSearchParams(listingUnderWay() ?? '')).query.rx !== undefined) return;
    navigate((latest) => setRx(latest, defaultRx, { keepPage: true }), { replace: true });
    // Not on a Default Rx change: a pick saves it before its own push lands, and putting it back here
    // would replace that push with one that keeps the page. Ready brings the saved one in on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, hasRx]);

  return null;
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
  /** Unique per group, for each radio's and description's id. */
  idBase: string;
}) {
  switch (control) {
    case 'one':
      return (
        <RadioGroup
          aria-label={name} className="gap-3" value={options.find((option) => on(option.id))?.id ?? null}
          onValueChange={toggle}
        >
          {options.map((option) => (
            <div key={option.id} className="flex items-start gap-3">
              <RadioGroupItem
                id={`${idBase}-${option.id}`}
                value={option.id}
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
        </RadioGroup>
      );
    case 'chips':
      return (
        <ToggleGroup multiple aria-label={name} value={options.map((option) => option.id).filter(on)} className="flex-wrap gap-2">
          {options.map((option) => (
            <ToggleGroupItem
              key={option.id}
              value={option.id}
              onPressedChange={() => toggle(option.id)}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-4 bg-white px-4 py-2 text-body-16 text-neutral-1 transition-colors duration-fast ease-out aria-pressed:border-neutral-1 aria-pressed:bg-neutral-1 aria-pressed:text-white"
            >
              {option.image ? (
                <Image src={option.image} alt="" width={16} height={16} className="size-4 rounded-full object-cover" />
              ) : null}
              {option.label[locale]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      );
    case 'checks':
      return (
        <div className="flex flex-col gap-2.5">
        {options.map((option) => (
          <label key={option.id} className="flex cursor-pointer items-center gap-2.5 text-body-16 text-neutral-1">
            <Checkbox checked={on(option.id)} onCheckedChange={() => toggle(option.id)} />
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

type EditParams = (latest: URLSearchParams) => URLSearchParams;

/**
 * A press on an option, on or off as the shopper sees it in `shown`. The latest params may have it already: a second press while the
 * first is on its way asks for the same, and does not take it back.
 */
const press = (shown: URLSearchParams, key: FilterKey, id: string): EditParams => (latest) => {
  const isOn = (params: URLSearchParams) => readListing(params).picked[key].includes(id);
  return isOn(latest) === isOn(shown) ? toggleValue(latest, key, id) : latest;
};

/**
 * The eight groups as collapsible sections, all open (desktop column 1095:11511, sheet 1253:44173).
 * Pure: the picks come in through `params` and every pick goes out through `onEdit`, so the column
 * writes it to the address at once and the sheet holds it until "Áp dụng".
 */
function FilterGroupList({ dict, locale, groups, params, onEdit, anchors }: {
  dict: Dictionary;
  locale: Locale;
  groups: FilterGroup[];
  params: URLSearchParams;
  onEdit: (edit: EditParams) => void;
  /** Each section gets its group's id as an address `#fragment` target (the column only; the sheet is open on top of it, and ids are unique). */
  anchors?: boolean;
}) {
  const picked = readListing(params).picked;
  const shown = withOptions(groups);
  const descriptionId = useId();
  return (
    <Accordion multiple defaultValue={shown.map((g) => g.id)}>
      {shown.map((group) => {
        const name = group.name(dict);
        const on = (id: string) => picked[group.param].includes(id);
        const toggle = (id: string) => onEdit(press(params, group.param, id));
        return (
          // The huge `scroll-margin` makes every scroll the browser or Next does to `#id` stop at the top, for the page and the column alike, so the page never moves; `CollectionFilters` then scrolls the column alone to the section (owner, #436).
          <AccordionItem key={group.id} id={anchors ? group.id : undefined} value={group.id} className={cn('border-t border-neutral-5 py-3 not-last:border-b-0 lg:py-4', anchors && 'scroll-mt-[1000vh]')}>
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
  onEdit: (edit: EditParams) => void;
}) {
  const picked = readListing(params).picked;
  const chips = withOptions(groups).flatMap((group) =>
    picked[group.param].flatMap((id) => {
      const option = group.options.find((o) => o.id === id);
      return option ? [{ key: `${group.id}:${id}`, label: option.label[locale], edit: press(params, group.param, id) }] : [];
    }),
  );
  if (chips.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap lg:items-start lg:gap-4">
      <ul className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-wrap lg:gap-2">
        {chips.map((chip) => (
          <li key={chip.key} className="flex">
            <FilterChip onClick={() => onEdit(chip.edit)} aria-label={fill(dict.collection.removeFilter, { name: chip.label })}>
              {chip.label}
            </FilterChip>
          </li>
        ))}
      </ul>
      <Button variant="link" size="sm" className="lg:text-body-18" onClick={() => onEdit(clearFilters)}>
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
  /** The powers the Listing read offers the power box's dropdowns. */
  powers: number[];
}) {
  const { params, navigate } = useSetParams();
  const column = useRef<HTMLDivElement>(null);
  /**
   * A group's address (`#color`) scrolls this column alone to its section; the page stays at the top
   * (owner, #436). The page never scrolls for it: each section's `scroll-margin` stops that. Run on
   * load, on `hashchange` (a typed hash, Back and Forward), and when Next changes the address without
   * one (a link where only the hash moves), which the Navigation API sees. A frame later, so it runs
   * after the scroll the browser or Next does to the hash.
   * shortcut: without the Navigation API, a link that only moves the hash (the menu link used on the list itself) resets the column to its top (scrollTop 0, not the section), because Next's own scroll stops at the top; a typed hash, a direct load and Back still work, and the page never moves. Drop the check once every supported browser has it.
   */
  useEffect(() => {
    const land = () => requestAnimationFrame(() => {
      const box = column.current;
      const section = location.hash ? document.getElementById(location.hash.slice(1)) : null;
      if (box && section && box.contains(section)) box.scrollTop += section.getBoundingClientRect().top - box.getBoundingClientRect().top;
    });
    const navigation = 'navigation' in window && window.navigation instanceof EventTarget ? window.navigation : null;
    land();
    window.addEventListener('hashchange', land);
    navigation?.addEventListener('currententrychange', land);
    return () => {
      window.removeEventListener('hashchange', land);
      navigation?.removeEventListener('currententrychange', land);
    };
  }, []);
  return (
    // Marked here, not on the frame's `aside`: Base UI stops the animation of its own panel as it mounts.
    <div data-arrive className="flex max-h-full min-h-0 flex-col">
      <div className="mb-4 shrink-0">
        <AddressPowerBox dict={dict} powers={powers} />
      </div>
      {/* The scrollbar shows on hover and while scrolling, as drawn. */}
      <div ref={column} className="min-h-0 overflow-y-auto [scrollbar-color:transparent_transparent] [scrollbar-width:thin] hover:[scrollbar-color:var(--color-neutral-4)_transparent] focus-within:[scrollbar-color:var(--color-neutral-4)_transparent]">
        <FilterGroupList dict={dict} locale={locale} groups={groups} params={params} onEdit={navigate} anchors />
      </div>
    </div>
  );
}

/**
 * Mobile: "Bộ lọc" opens the kit's Drawer (1253:44173, 1253:50001), titled
 * "Bộ lọc": the chips, the power box, the groups, and "Áp dụng" fixed at the bottom (1253:51651).
 * Picks, the power included, are held in the sheet and reach the address only on "Áp dụng",
 * where a changed power is also saved as the Default Rx; X, like every other way to close, drops them, and reopening shows the
 * applied ones.
 *
 * @summary The product list's filters on a phone; on desktop use `CollectionFilters`.
 */
export function CollectionFiltersSheet({ dict, locale, groups, powers }: {
  dict: Dictionary;
  locale: Locale;
  /** The Listing read's filter groups. */
  groups: FilterGroup[];
  /** The powers the Listing read offers the power box's dropdowns. */
  powers: number[];
}) {
  const { params, navigate } = useSetParams();
  const saveRx = useSaveRx(dict, navigate);
  const [open, setOpen] = useState(false);
  // The held picks: the address as it would be. Kept through the closing slide, set afresh on each opening.
  const [held, setHeld] = useState(() => new URLSearchParams(params));
  // A power held for one member is not the next one's.
  const memberId = useSessionStore((s) => s.user?.id);
  const [heldFor, setHeldFor] = useState(memberId);
  if (memberId !== heldFor) {
    setHeldFor(memberId);
    if (heldFor && memberId) setHeld(setRx(held, ownPower()));
  }
  const t = dict.filters.sidebar;
  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (next) setHeld(new URLSearchParams(listingUnderWay() ?? params));
        setOpen(next);
      }}
    >
      <DrawerTrigger render={<FilterToggle className="h-10 gap-1.5 rounded-xl border-neutral-4 px-3" />}>
        {t.title}
      </DrawerTrigger>
      <DrawerContent closeLabel={dict.common.close} className="max-h-[calc(100dvh-5rem)]">
        <DrawerHeader><DrawerTitle className="text-body-20">{t.title}</DrawerTitle></DrawerHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pb-4">
          <FilterChipList dict={dict} locale={locale} groups={groups} params={held} onEdit={setHeld} />
          <PowerBox dict={dict} powers={powers} rx={powerIn(held)} onPick={(eye) => setHeld(setRx(held, { ...powerIn(held), ...eye }))} />
          <FilterGroupList dict={dict} locale={locale} groups={groups} params={held} onEdit={setHeld} />
        </div>
        <div className="shrink-0 bg-white px-4 py-3 shadow-[0_-3px_8px_0_rgb(0_0_0/0.12)]">
          <Button
            size="lg"
            className="h-12 w-full"
            onClick={() => {
              navigate((latest) => {
                if (held.get('rx') !== latest.get('rx')) saveRx(powerIn(held));
                return held;
              });
              setOpen(false);
            }}
          >
            {dict.filters.apply}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
