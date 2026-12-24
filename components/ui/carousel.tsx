'use client';

import { createContext, useContext, useEffect, useLayoutEffect, useReducer, useRef, type ComponentProps, type KeyboardEvent } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from '@untitledui/icons';
import type { CarouselLabels } from '@/lib/i18n/carousel-labels';
import { cn } from '@/lib/utils/cn';

type Embla = ReturnType<typeof useEmblaCarousel>;

const CarouselContext = createContext<{
  setViewport: Embla[0];
  /** Embla, once it has measured; none while its options turn it off. */
  api: Embla[1];
  loop: boolean;
  /** What a screen reader calls a slide. */
  slide: string;
} | null>(null);

function useCarouselContext() {
  const context = useContext(CarouselContext);
  if (!context) throw new Error('A carousel part must be inside a Carousel');
  return context;
}

/**
 * Where the carousel around this part stands: `count` stops (0 before it has measured, and while Embla is off), the `selected` one,
 * whether it can go each way (a loop always can), and `scrollTo`. For the parts a carousel draws itself, as its dots.
 */
export function useCarousel() {
  const { api, loop } = useCarouselContext();
  // Read at render: `Carousel` renders again at every event that changes these.
  return {
    count: api?.scrollSnapList().length ?? 0,
    selected: api?.selectedScrollSnap() ?? 0,
    canScrollPrev: loop || (api?.canScrollPrev() ?? false),
    canScrollNext: loop || (api?.canScrollNext() ?? false),
    scrollPrev: () => api?.scrollPrev(),
    scrollNext: () => api?.scrollNext(),
    scrollTo: (index: number) => api?.scrollTo(index),
  };
}

const controls = (slide: Element) => [...slide.querySelectorAll<HTMLElement>('a, button')];

/**
 * For a carousel that shows one slide at a time, each with the same controls: a `ref` for the selected slide. The focus a slide holds
 * as it leaves goes to the same control of the one that comes; it would stay out of sight, or be dropped with an `inert` slide.
 */
export function useFocusFollows() {
  const { selected } = useCarousel();
  const inView = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const held = document.activeElement as HTMLElement;
    const left = held.closest('[data-slot="carousel-item"]');
    if (!left || left === inView.current || left.parentElement !== inView.current?.parentElement) return;
    controls(inView.current)[controls(left).indexOf(held)]?.focus({ preventScroll: true });
  }, [selected]);
  return inView;
}

/** Elements that use the arrow keys themselves: a film seeks, a field moves its cursor or its choice. */
const OWN_ARROW_KEYS = 'video, input, select, textarea';

/**
 * A named row of slides that its arrows, the left and right arrow keys and a finger move (shadcn's carousel on Embla, #456). Give it
 * `aria-label` or `aria-labelledby`; inside go `CarouselContent` with a `CarouselItem` per slide, then `CarouselPrevious` and
 * `CarouselNext`; dots are drawn by the caller, with `useCarousel`. For a page section that is a swipe row on a phone use `SectionCarousel`; for lens cards, `CollectionCarousel`.
 *
 * @summary A named carousel, moved by its arrows, the arrow keys and a finger.
 */
export function Carousel({ opts, labels, ...props }: Omit<ComponentProps<'section'>, 'onKeyDown'> & {
  /** The dictionary's words for "carousel" and "slide", which a screen reader says after their names. */
  labels: Pick<CarouselLabels, 'carousel' | 'slide'>;
  /** Embla's options: `loop`, `align`, and `active` or `breakpoints` to leave the row to the browser at some widths. */
  opts?: Parameters<typeof useEmblaCarousel>[0];
}) {
  // Embla moves the slides by script, which the global reduced-motion rule cannot reach: there they change place at once.
  const [setViewport, api] = useEmblaCarousel({ ...opts, breakpoints: { ...opts?.breakpoints, '(prefers-reduced-motion: reduce)': { duration: 0 } } });
  const active = api?.internalEngine().options.active ? api : undefined;
  const [, changed] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (!api) return;
    // A drag let go glides at a speed of its own, whatever `duration` says.
    const stopGlide = () => {
      const { options, scrollBody } = api.internalEngine();
      if (!options.duration) scrollBody.useDuration(0);
    };
    api.on('select', changed).on('reInit', changed).on('pointerUp', stopGlide);
    return () => { api.off('select', changed).off('reInit', changed).off('pointerUp', stopGlide); };
  }, [api]);

  // Not shadcn's `onKeyDownCapture`, which takes a key before the slide's contents see it: here they handle it first.
  // React also passes on the keys of a pop-up opened from a slide, though it is elsewhere in the page: `contains` leaves those out.
  // While Embla is off, the browser scrolls the row by the keys itself.
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const target = event.target as Element;
    if (!active || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!event.currentTarget.contains(target) || target.closest(OWN_ARROW_KEYS)) return;
    if (event.key === 'ArrowLeft') active.scrollPrev();
    else if (event.key === 'ArrowRight') active.scrollNext();
    else return;
    event.preventDefault();
  };

  return (
    <CarouselContext value={{ setViewport, api: active, loop: opts?.loop ?? false, slide: labels.slide }}>
      <section data-slot="carousel" aria-roledescription={labels.carousel} {...props} onKeyDown={onKeyDown} />
    </CarouselContext>
  );
}

/** @summary The window the slides move behind, around their row. */
export function CarouselContent({ className, rowClassName, children, ...props }: ComponentProps<'div'> & {
  /** Classes for the row of slides inside: its gap, or its grid. `className` is the window's. */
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
  const { slide } = useCarouselContext();
  return <div role="group" aria-roledescription={slide} data-slot="carousel-item" className={cn('shrink-0 snap-start', className)} {...props} />;
}

type ArrowProps = Omit<ComponentProps<'button'>, 'children' | 'onClick' | 'disabled'> & { 'aria-label': string };

function Arrow({ off, className, onClick, ...props }: ComponentProps<'button'> & { off: boolean }) {
  // `aria-disabled`, not `disabled`, which would drop the keyboard focus as the arrow turns off. No frame draws an arrow that
  // is off (#456): it takes the quantity stepper's 50%.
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
