'use client';
import { useId } from 'react';
import { FadeImage } from '@/components/layout/fade-image';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@/components/ui/carousel';
import type { CarouselLabels } from '@/lib/i18n/carousel-labels';
import { cn } from '@/lib/utils/cn';
import { DESKTOP_CAROUSEL } from './section-carousel';
import { useDesktop } from './use-desktop';

/** An arrow that cannot move the row is not drawn; it stays in place, so the keyboard focus on it is not dropped. */
const ARROW = 'absolute top-1/2 size-11 -translate-y-1/2 rounded-full bg-white text-neutral-1 shadow-card-1 transition-opacity duration-fast ease-out aria-disabled:pointer-events-none aria-disabled:opacity-0 max-lg:hidden [&_svg]:size-6';

/**
 * "Đổi lens, đổi vibe" on Products Home (Figma `2788:70719`): a title and round pictures in one row that runs off the page's right
 * edge. It moves as Coolmate's "Cảm hứng lên đồ" does (designer, 2 Jan): one picture a press, ending at both ends. No phone frame
 * is drawn: there, as on Coolmate, the title stands above a row that swipes. The pictures open nothing until that screen is drawn.
 * For tiles that open the product list use `CategoryGrid`.
 *
 * @summary A title beside a row of round pictures, moved by arrows on desktop and swiped on a phone.
 */
export function VibeCarousel({ title, items, labels }: {
  title: string;
  items: { id: string; image: string; alt: string }[];
  labels: CarouselLabels;
}) {
  const titleId = useId();
  const desktop = useDesktop();

  return (
    <Carousel opts={DESKTOP_CAROUSEL} labels={labels} aria-labelledby={titleId} className="flex flex-col gap-4 overflow-hidden bg-primary-1 py-8 lg:flex-row lg:items-center lg:gap-10 lg:py-16 lg:pl-10">
      <h2 id={titleId} className="shrink-0 px-4 text-title-28 text-neutral-1 md:px-10 lg:px-0 lg:text-title-48">{title}</h2>
      <div className="relative min-w-0 lg:flex-1">
        {/* On a phone the browser scrolls the row: in the Tab order there, as its pictures hold no link. */}
        <CarouselContent
          tabIndex={desktop ? undefined : 0}
          className="snap-x scroll-px-4 overflow-x-auto px-4 [scrollbar-width:none] md:scroll-px-10 md:px-10 lg:overflow-hidden lg:px-0"
          rowClassName="gap-3 lg:gap-6"
        >
          {items.map(({ id, image, alt }) => (
            <CarouselItem key={id} aria-label={alt} className="rounded-full border-3 border-primary-4 p-1 lg:last:mr-10">
              <div className="relative size-18 overflow-hidden rounded-full bg-neutral-5 lg:size-28">
                <FadeImage src={image} alt="" fill sizes="(min-width: 1024px) 112px, 72px" className="object-cover" />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <CarouselPrevious aria-label={`${labels.previous}: ${title}`} className={cn(ARROW, 'left-0')} />
        <CarouselNext aria-label={`${labels.next}: ${title}`} className={cn(ARROW, 'right-10')} />
      </div>
    </Carousel>
  );
}
