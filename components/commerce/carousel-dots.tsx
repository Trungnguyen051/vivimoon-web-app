import { fill } from '@/lib/i18n/fill';
import { cn } from '@/lib/utils/cn';

/** Each carousel's drawn dots: every dot's height, then the selected and the other dots' width and colour. */
const TONES = {
  /** Over a photo (HeroCarousel). */
  hero: { shape: 'h-1 lg:h-2', on: 'w-6 bg-white lg:w-11', off: 'w-1 bg-white/40 lg:w-2' },
  /** On the featured lens's cream (FeaturedLensCarousel). */
  featured: { shape: 'h-1.5 lg:h-2', on: 'w-10 bg-neutral-1 lg:w-11', off: 'w-1.5 bg-primary-3 lg:w-2' },
  /** Between the VIVIMOON TV arrows (TvCarousel) and a product page section's (SectionCarousel). */
  tv: { shape: 'h-2', on: 'w-10 bg-neutral-1', off: 'w-2 bg-neutral-4' },
} as const;

/**
 * Each dot's press area, unseen, 24px high. It is 24px wide too where there is room: outward for the first and the last dot, and over the
 * selected one, which has nowhere to go, for the dots beside it. Between other dots there is none: they stand 10 to 16px apart.
 */
const PRESS_AREA = 'relative before:absolute before:top-1/2 before:-z-10 before:h-6 before:-translate-y-1/2 aria-[current=true]:-z-20';
const pressSide = (i: number, count: number, selected: number) => {
  if (i === selected) return 'before:inset-x-0';
  if (i === 0 || (i === selected + 1 && i < count - 1)) return 'before:right-0 before:w-6';
  if (i === count - 1 || i === selected - 1) return 'before:left-0 before:w-6';
  return 'before:-inset-x-0.5';
};

/**
 * @summary A carousel's "go to slide N" dots, the selected one drawn long; for page numbers use `Pagination`.
 */
export function CarouselDots({
  count, selected, onSelect, label, tone, className,
}: {
  count: number;
  selected: number;
  /** Called with the index of the dot clicked. */
  onSelect: (index: number) => void;
  /** The dictionary's "go to slide" text, holding `{n}` for the slide's number. */
  label: string;
  /** Which carousel's drawing the dots take. */
  tone: keyof typeof TONES;
  className?: string;
}) {
  const { shape, on, off } = TONES[tone];
  return (
    <div className={cn('isolate flex', className)}>
      {Array.from({ length: count }, (_, i) => (
        <button
          type="button"
          // A dot is a position, so its index is its identity.
          key={i}
          aria-label={fill(label, { n: i + 1 })}
          aria-current={selected === i}
          onClick={() => onSelect(i)}
          className={cn('rounded-full transition-all duration-base ease-out', PRESS_AREA, pressSide(i, count, selected), shape, selected === i ? on : off)}
        />
      ))}
    </div>
  );
}
