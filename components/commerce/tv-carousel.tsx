'use client';
import { useId, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Play } from '@untitledui/icons';
import { FadeImage } from '@/components/layout/fade-image';
import { Carousel, CarouselContent, CarouselItem } from '@/components/ui/carousel';
import { fill } from '@/lib/i18n/fill';
import { cn } from '@/lib/utils/cn';
import type { CarouselLabels } from '@/lib/i18n/carousel-labels';
import { DESKTOP_CAROUSEL, RowControls } from './section-carousel';
import leaves from '@/assets/products-home/featured-leaves.svg';
import type { TvCard } from '@/lib/products/tv-cards';

/** The page can hide the row while a clip plays (`display: none` leaves it no width): its sound must not go on unseen. */
function pauseWhenHidden(video: HTMLVideoElement | null) {
  if (!video) return;
  const observer = new ResizeObserver(([entry]) => { if (entry.contentRect.width === 0) video.pause(); });
  observer.observe(video);
  return () => observer.disconnect();
}

function Clip({ item, playing, onPlay, playLabel }: { item: TvCard; playing: boolean; onPlay: () => void; playLabel: string }) {
  return (
    <div className="relative flex aspect-[208/370] w-full items-center justify-center overflow-hidden rounded-[20px] bg-neutral-5 lg:rounded-[40px]">
      {playing && item.video ? (
        <video ref={pauseWhenHidden} src={item.video} poster={item.poster} autoPlay controls playsInline className="absolute inset-0 size-full object-cover" />
      ) : (
        <>
          <FadeImage src={item.poster} alt="" fill className="object-cover" sizes="(min-width: 1024px) 25vw, 240px" />
          {item.video ? (
            <button
              type="button"
              aria-label={fill(playLabel, { name: item.name })}
              onClick={onPlay}
              className="relative flex size-11 items-center justify-center rounded-full bg-neutral-1/50 text-white"
            >
              <Play className="size-6 stroke-2" />
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}

/**
 * Clips that play inside their card, one at a time, each over a dark strip naming the product, its lens
 * picture and tags, which opens the product page: Products Home's VIVIMOON TV (Figma `1094:5897`, mobile
 * `1122:449`) and the Knowledge list's Makeup Looks (`1090:1370`, mobile `1141:12569`). Four across with arrows
 * and dots on desktop; a row that swipes on a phone. For campaign pictures use `HeroCarousel`; for lens cards, `ProductCard`.
 *
 * @summary VIVIMOON TV clips that play in their card, each over a link to its product.
 */
export function TvCarousel({
  look = 'home', title, subtitle, items, labels, playLabel,
}: {
  /**
   * `home`: a centred heading on white (`1094:5897`, mobile `1122:449`). `knowledge`: the heading at the left, on the leaves' gold
   * band (`1090:1370`, mobile `1141:12569`).
   */
  look?: 'home' | 'knowledge';
  title: string;
  subtitle?: string;
  items: TvCard[];
  labels: CarouselLabels;
  /** The play control's name, with `{name}` for the product's ("Phát video: {name}"). */
  playLabel: string;
}) {
  const titleId = useId();
  const [playingId, setPlayingId] = useState<string>();
  const knowledge = look === 'knowledge';

  return (
    <Carousel
      opts={DESKTOP_CAROUSEL} labels={labels} aria-labelledby={titleId}
      className={cn('flex flex-col items-center gap-4 lg:gap-10 lg:px-10 lg:pb-20', knowledge ? 'relative isolate overflow-hidden bg-primary-1 py-8 lg:pt-18' : 'bg-white py-10 lg:pt-20')}
    >
      {knowledge ? (
        // The drawn background (`1329:72054`) is larger than the band and cut by it; the leaves are the featured lens's.
        <div aria-hidden className="absolute -inset-y-[16.5px] -right-47 -left-2.5 -z-10 bg-[linear-gradient(118.23deg,#fff7f4_0.375%,#e6d3af_97.41%)] max-lg:hidden">
          <Image src={leaves} alt="" width={575} height={583} unoptimized className="absolute -top-35 -left-11 mix-blend-multiply" />
        </div>
      ) : null}
      {/* The Knowledge list's rise as it opens (`Arrive`), the row whole: a card that rose inside it would be cut at its edge. */}
      <div data-arrive={knowledge || undefined} className={cn('flex flex-col gap-2 px-4 lg:px-0', knowledge ? 'w-full md:px-10' : 'text-center lg:w-166.5')}>
        <h2 id={titleId} className={cn('text-neutral-1 lg:text-title-48', knowledge ? 'text-title-20' : 'text-title-32')}>{title}</h2>
        {subtitle ? <p className="text-body-14 text-neutral-2 lg:text-body-20">{subtitle}</p> : null}
      </div>

      <CarouselContent data-arrive={knowledge || undefined} className={cn('w-full snap-x scroll-px-4 overflow-x-auto px-4 [scrollbar-width:none] lg:overflow-clip lg:px-0', knowledge && 'md:scroll-px-10 md:px-10')} rowClassName="gap-4 lg:gap-3">
        {items.map((item) => (
          <CarouselItem key={item.id} aria-label={item.name} className="flex w-60 flex-col gap-3 lg:w-[calc((100%-36px)/4)]">
            <Clip item={item} playing={playingId === item.id} onPlay={() => setPlayingId(item.id)} playLabel={playLabel} />
            <Link
              href={item.href}
              className="grid grid-cols-[32px_1fr_24px] items-start gap-x-3 gap-y-2 rounded-xl bg-neutral-1 p-5 drop-shadow-[0_0_2px_#0000001f] lg:gap-y-4 lg:rounded-3xl"
            >
              <span className="relative size-8 overflow-hidden rounded-full">
                <FadeImage src={item.lensImage} alt="" fill className="object-cover" sizes="32px" />
              </span>
              <ArrowRight aria-hidden className="col-start-3 row-start-1 size-6 text-neutral-3" />
              <span className="col-span-3 line-clamp-2 text-body-14 text-white lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:min-h-14 lg:text-body-18">{item.name}</span>
              <span className="col-span-3 flex flex-wrap gap-1 lg:col-span-1 lg:col-start-2">
                {item.tags.map((tag, i) => (
                  <span
                    key={`${item.id}-${i}`}
                    style={tag.color ? ({ '--tag-color': tag.color.text, '--tag-background': tag.color.background } as CSSProperties) : undefined}
                    className={cn(
                      'rounded-full bg-neutral-5 px-4 py-1 text-body-12 text-neutral-1 lg:text-body-14',
                      tag.color && 'bg-(--tag-background) text-(--tag-color)',
                    )}
                  >
                    {tag.label}
                  </span>
                ))}
              </span>
            </Link>
          </CarouselItem>
        ))}
      </CarouselContent>

      <RowControls labels={labels} />
    </Carousel>
  );
}
