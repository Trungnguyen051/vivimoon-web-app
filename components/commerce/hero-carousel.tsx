'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from '@untitledui/icons';
import { cn } from '@/lib/utils/cn';

/**
 * `id` is the slide's identity. Deliberately explicit: href, image and alt are
 * all content, and any of them can legitimately repeat across slides — two
 * creatives for one collection share an href, a seasonal re-crop shares an
 * image. Keying on content is what broke CategoryGrid in #30.
 *
 * The campaign's words are drawn into the picture, so `alt` says them and the whole slide is the link.
 */
export type HeroSlideCard = { id: string; image: string; href: string; alt: string };

/** Icon-only controls have no visible text, so their labels are the whole accessible name. */
export type CarouselLabels = { previous: string; next: string; goToSlide: string };

const ARROW = 'absolute top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-neutral-1 lg:size-14';

/**
 * Products Home's hero (Figma `1094:5677`, mobile in `1122:169`): full-bleed campaign pictures,
 * each opening the page it advertises, with arrows and dots. For a row of cards use `CategoryGrid`
 * or `ContentCarousel` instead.
 *
 * @summary Full-bleed campaign slides, each one a link, with arrows and dots.
 */
export function HeroCarousel({ slides, labels }: { slides: HeroSlideCard[]; labels: CarouselLabels }) {
  const [ref, embla] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = useState(0);

  const onSelect = useCallback(() => {
    if (embla) setSelected(embla.selectedScrollSnap());
  }, [embla]);

  useEffect(() => {
    if (!embla) return;
    embla.on('init', onSelect);
    embla.on('reInit', onSelect);
    embla.on('select', onSelect);
    return () => {
      embla.off('init', onSelect);
      embla.off('reInit', onSelect);
      embla.off('select', onSelect);
    };
  }, [embla, onSelect]);

  return (
    <div className="relative overflow-hidden">
      <div className="overflow-hidden" ref={ref}>
        <div className="flex">
          {slides.map((s, i) => (
            <Link key={s.id} href={s.href} className="relative aspect-[2/1] min-w-0 flex-[0_0_100%]">
              <Image src={s.image} alt={s.alt} fill className="object-cover" priority={i === 0} sizes="100vw" />
              {/* Drawn per width: a short shade under the dots on a phone, the bottom fifth on desktop. */}
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-black/40 to-transparent lg:inset-0 lg:h-auto lg:from-black/50 lg:via-transparent lg:via-20%" />
            </Link>
          ))}
        </div>
      </div>

      <button type="button" aria-label={labels.previous} onClick={() => embla?.scrollPrev()} className={cn(ARROW, 'left-3 lg:left-10')}>
        <ChevronLeft className="size-4 lg:size-6" />
      </button>
      <button type="button" aria-label={labels.next} onClick={() => embla?.scrollNext()} className={cn(ARROW, 'right-3 lg:right-10')}>
        <ChevronRight className="size-4 lg:size-6" />
      </button>

      <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5 lg:bottom-8 lg:gap-2">
        {slides.map((s, i) => (
          <button
            type="button"
            key={s.id}
            aria-label={`${labels.goToSlide} ${i + 1}`}
            aria-current={selected === i}
            onClick={() => embla?.scrollTo(i)}
            className={cn(
              'h-1 rounded-full transition-all duration-base ease-out lg:h-2',
              selected === i ? 'w-6 bg-white lg:w-11' : 'w-1 bg-white/40 lg:w-2',
            )}
          />
        ))}
      </div>
    </div>
  );
}
