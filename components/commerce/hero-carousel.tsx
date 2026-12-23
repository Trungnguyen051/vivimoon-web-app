'use client';
import Image from 'next/image';
import Link from 'next/link';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, useCarousel } from '@/components/ui/carousel';
import { cn } from '@/lib/utils/cn';
import { CarouselDots } from './carousel-dots';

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
export type CarouselLabels = {
  previous: string; next: string;
  /** The dictionary's "go to slide" text, holding `{n}` for the slide's number. */
  goToSlide: string;
  /** What a screen reader calls the carousel and each slide, after their names. */
  carousel: string; slide: string;
};

const ARROW = 'absolute top-1/2 size-8 -translate-y-1/2 rounded-full bg-white/80 text-neutral-1 lg:size-14 [&_svg]:size-4 lg:[&_svg]:size-6';

function HeroDots({ count, label }: { count: number; label: string }) {
  const { selected, scrollTo } = useCarousel();
  return <CarouselDots count={count} selected={selected} onSelect={scrollTo} label={label} tone="hero" className="absolute bottom-2 left-1/2 -translate-x-1/2 gap-1.5 lg:bottom-8 lg:gap-2" />;
}

/**
 * Products Home's hero (Figma `1094:5677`, mobile in `1122:169`): full-bleed campaign pictures,
 * each opening the page it advertises, with arrows and dots. For a row of cards use `CategoryGrid`
 * or `TvCarousel` instead.
 *
 * @summary Full-bleed campaign slides, each one a link, with arrows and dots.
 */
export function HeroCarousel({ title, slides, labels }: {
  /** The section's name for assistive technology; the frame draws no heading. */
  title: string;
  slides: HeroSlideCard[];
  labels: CarouselLabels;
}) {
  return (
    <Carousel opts={{ loop: true }} labels={labels} aria-label={title} className="relative overflow-hidden">
      <CarouselContent>
        {slides.map((s, i) => (
          <CarouselItem key={s.id} aria-label={`${i + 1}/${slides.length}`} className="w-full">
            <Link href={s.href} className="relative block aspect-[2/1]">
              <Image src={s.image} alt={s.alt} fill className="object-cover" priority={i === 0} sizes="100vw" />
              {/* Drawn per width: a short shade under the dots on a phone, the bottom fifth on desktop. */}
              <span aria-hidden className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-black/40 to-transparent lg:inset-0 lg:h-auto lg:from-black/50 lg:via-transparent lg:via-20%" />
            </Link>
          </CarouselItem>
        ))}
      </CarouselContent>

      <CarouselPrevious aria-label={labels.previous} className={cn(ARROW, 'left-3 lg:left-10')} />
      <CarouselNext aria-label={labels.next} className={cn(ARROW, 'right-3 lg:right-10')} />
      <HeroDots count={slides.length} label={labels.goToSlide} />
    </Carousel>
  );
}
