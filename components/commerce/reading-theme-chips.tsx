import Link from 'next/link';
import { cn } from '@/lib/utils/cn';

/** One chip: a Reading Theme, or the "all" chip that carries no theme at all. */
export type ReadingThemeChip = { id: string; label: string; href: string; active: boolean };

/**
 * The Reading Themes a phone's Knowledge list is narrowed by (`1141:12543`), "Tất cả" first. Links rather than buttons, so
 * narrowing works before hydration and a narrowed list can be shared. The row scrolls sideways, edge to edge.
 * The frame draws the chips at three heights; all are the first two's, 36px with 14px text (spec #499, Departs from Figma row 13).
 *
 * @summary The row of Reading Theme chips that narrows the Knowledge list.
 */
export function ReadingThemeChips({ chips, label }: { chips: ReadingThemeChip[]; label: string }) {
  return (
    <nav aria-label={label}>
      {/* The padding above holds the focus ring, which the scrolling row would cut. */}
      <ul className="-mx-4 -mt-1 flex gap-2 overflow-x-auto px-4 pt-1 pb-2 md:-mx-10 md:px-10">
        {chips.map((chip) => (
          <li key={chip.id} className="shrink-0">
            <Link
              href={chip.href}
              aria-current={chip.active ? 'true' : undefined}
              className={cn(
                'flex h-9 items-center rounded-full px-3.5 text-body-14 outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                chip.active ? 'bg-primary-4 text-white' : 'border border-neutral-5 bg-white text-neutral-1',
              )}
            >
              {chip.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
