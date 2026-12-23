'use client';

import { createContext, useContext, useEffect, useReducer, type ComponentProps, type KeyboardEvent } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from '@untitledui/icons';
import { cn } from '@/lib/utils/cn';

type Embla = ReturnType<typeof useEmblaCarousel>;

const CarouselContext = createContext<{ setViewport: Embla[0]; api: Embla[1] } | null>(null);

function useCarouselContext() {
  const context = useContext(CarouselContext);
  if (!context) throw new Error('A carousel part must be inside a Carousel');
  return context;
}

/**
 * Where the carousel around this part stands: `count` stops (0 before it has measured, and while Embla is off), the `selected` one,
 * whether it can go each way, and `scrollTo`. For the parts a carousel draws itself, as its dots.
 */
export function useCarousel() {
  const { api } = useCarouselContext();
  // Read at render: `Carousel` renders again at every event that changes these.
  const on = api?.internalEngine().options.active ? api : undefined;
  return {
    count: on?.scrollSnapList().length ?? 0,
    selected: on?.selectedScrollSnap() ?? 0,
    canScrollPrev: on?.canScrollPrev() ?? false,
    canScrollNext: on?.canScrollNext() ?? false,
    scrollPrev: () => on?.scrollPrev(),
    scrollNext: () => on?.scrollNext(),
    scrollTo: (index: number) => on?.scrollTo(index),
  };
}

/** What moves by the arrow keys itself: a film seeks, a field moves its cursor or its choice. */
const OWN_ARROW_KEYS = 'video, input, select, textarea';

/**
 * A named row of slides that arrows, dots, the left and right arrow keys and a finger move (shadcn's carousel on Embla, #456). Give it
 * `aria-label` or `aria-labelledby`; inside go `CarouselContent` with a `CarouselItem` per slide, then `CarouselPrevious` and
 * `CarouselNext`. For a page section that is a swipe row on a phone use `SectionCarousel`; for lens cards, `CollectionCarousel`.
 *
 * @summary A named carousel, moved by its arrows, the arrow keys and a finger.
 */
export function Carousel({ opts, ...props }: Omit<ComponentProps<'section'>, 'onKeyDown'> & {
  /** Embla's options: `loop`, `align`, and `active` or `breakpoints` to leave the row to the browser at some widths. */
  opts?: Parameters<typeof useEmblaCarousel>[0];
}) {
  // Embla moves the slides by script, which the global reduced-motion rule cannot reach: there they change place at once.
  const [setViewport, api] = useEmblaCarousel({ ...opts, breakpoints: { ...opts?.breakpoints, '(prefers-reduced-motion: reduce)': { duration: 0 } } });
  const [, changed] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (!api) return;
    api.on('select', changed).on('reInit', changed);
    return () => { api.off('select', changed).off('reInit', changed); };
  }, [api]);

  // shadcn listens on the way down, before a slide's contents. Here they come first, and a pop-up opened from a slide, a child
  // in React but not in the page, keeps all its keys. While Embla is off the browser scrolls the row by the keys itself.
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const target = event.target as Element;
    if (!api?.internalEngine().options.active || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!event.currentTarget.contains(target) || target.closest(OWN_ARROW_KEYS)) return;
    if (event.key === 'ArrowLeft') api.scrollPrev();
    else if (event.key === 'ArrowRight') api.scrollNext();
    else return;
    event.preventDefault();
  };

  return (
    <CarouselContext value={{ setViewport, api }}>
      <section data-slot="carousel" aria-roledescription="carousel" {...props} onKeyDown={onKeyDown} />
    </CarouselContext>
  );
}

/** @summary The window the slides move behind, around their row. */
export function CarouselContent({ className, rowClassName, children, ...props }: ComponentProps<'div'> & {
  /** Classes for the row of slides inside: its gap. `className` is the window's. */
  rowClassName?: string;
}) {
  const { setViewport } = useCarouselContext();
  return (
    <div ref={setViewport} data-slot="carousel-content" className={cn('overflow-hidden', className)} {...props}>
      <div className={cn('flex', rowClassName)}>{children}</div>
    </div>
  );
}

/** One slide, as wide as its class says. Its `aria-label` is what the slide shows, or its place ("1/4"). @summary One named slide. */
export function CarouselItem({ className, ...props }: ComponentProps<'div'> & { 'aria-label': string }) {
  return <div role="group" aria-roledescription="slide" data-slot="carousel-item" className={cn('shrink-0 snap-start', className)} {...props} />;
}

type ArrowProps = Omit<ComponentProps<'button'>, 'children' | 'onClick' | 'disabled'> & { 'aria-label': string };

function Arrow({ off, className, onClick, ...props }: ComponentProps<'button'> & { off: boolean }) {
  // `aria-disabled`, not `disabled`, which would drop the keyboard focus as the arrow turns off.
  return <button type="button" aria-disabled={off || undefined} onClick={off ? undefined : onClick} className={cn('flex items-center justify-center aria-disabled:cursor-default aria-disabled:opacity-50', className)} {...props} />;
}

/** The arrow back; off at the start of a row that ends. Its look and its icon's size come from `className`. @summary The arrow to the slide before. */
export function CarouselPrevious(props: ArrowProps) {
  const { canScrollPrev, scrollPrev } = useCarousel();
  return <Arrow data-slot="carousel-previous" off={!canScrollPrev} onClick={scrollPrev} {...props}><ChevronLeft /></Arrow>;
}

/** The arrow on; off at the end of a row that ends. Its look and its icon's size come from `className`. @summary The arrow to the next slide. */
export function CarouselNext(props: ArrowProps) {
  const { canScrollNext, scrollNext } = useCarousel();
  return <Arrow data-slot="carousel-next" off={!canScrollNext} onClick={scrollNext} {...props}><ChevronRight /></Arrow>;
}
