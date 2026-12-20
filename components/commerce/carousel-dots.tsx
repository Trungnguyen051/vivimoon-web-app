import type { ComponentProps } from 'react';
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
 * @summary A carousel's "go to slide N" dots, the selected one drawn long; for page numbers use `Pagination`.
 */
export function CarouselDots({
  count, selected, onSelect, label, tone, className, ...rest
}: {
  count: number;
  selected: number;
  /** Called with the index of the dot clicked. */
  onSelect: (index: number) => void;
  /** The dictionary's "go to slide" text, holding `{n}` for the slide's number. */
  label: string;
  /** Which carousel's drawing the dots take. */
  tone: keyof typeof TONES;
} & Omit<ComponentProps<'div'>, 'onSelect'>) {
  const { shape, on, off } = TONES[tone];
  return (
    <div className={cn('flex', className)} {...rest}>
      {Array.from({ length: count }, (_, i) => (
        <button
          type="button"
          // A dot is a position, so its index is its identity.
          key={i}
          aria-label={fill(label, { n: i + 1 })}
          aria-current={selected === i}
          onClick={() => onSelect(i)}
          className={cn('rounded-full transition-all duration-base ease-out', shape, selected === i ? on : off)}
        />
      ))}
    </div>
  );
}
