'use client';
import { useId, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowRight, Play } from '@untitledui/icons';
import { FadeImage } from '@/components/layout/fade-image';
import { Carousel, CarouselContent, CarouselItem } from '@/components/ui/carousel';
import { fill } from '@/lib/i18n/fill';
import { cn } from '@/lib/utils/cn';
import type { CarouselLabels } from '@/lib/i18n/carousel-labels';
import { DESKTOP_CAROUSEL, RowControls } from './section-carousel';

/**
 * One VIVIMOON TV clip already resolved to one locale. `id` is its identity: poster, name and tags
 * are content and any can repeat. Without `video` the card shows its poster and no play control.
 */
export type TvCard = {
  id: string;
  video?: string;
  poster: string;
  /** The product's lens picture (its "Lens" view), in the strip under the clip. */
  lensImage: string;
  /** The product's name. */
  name: string;
  /**
   * Each tag's words; a colour tag also carries the text colour and fill the read sends for it
   * (both `#rrggbb`), drawn from desktop width up. Without them, and on a phone, a tag is grey.
   */
  tags: { label: string; color?: { text: string; background: string } }[];
  /** The product's page. */
  href: string;
};

function Clip({ item, playLabel }: { item: TvCard; playLabel: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative flex aspect-[208/370] w-full items-center justify-center overflow-hidden rounded-[20px] bg-neutral-5 lg:rounded-[40px]">
      {playing && item.video ? (
        <video src={item.video} poster={item.poster} autoPlay controls playsInline className="absolute inset-0 size-full object-cover" />
      ) : (
        <>
          <FadeImage src={item.poster} alt="" fill className="object-cover" sizes="(min-width: 1024px) 25vw, 240px" />
          {item.video ? (
            <button
              type="button"
              aria-label={fill(playLabel, { name: item.name })}
              onClick={() => setPlaying(true)}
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
 * Products Home's VIVIMOON TV (Figma `1094:5897`, mobile `1122:449`): clips that play inside their
 * card, each over a dark strip naming the product, its lens picture and tags, which opens the
 * product page. Four across with arrows and dots on desktop; a row that swipes on a phone. For
 * campaign pictures use `HeroCarousel`; for lens cards, `ProductCard`.
 *
 * @summary VIVIMOON TV clips that play in their card, each over a link to its product.
 */
export function TvCarousel({
  title, subtitle, items, labels, playLabel,
}: {
  title: string;
  subtitle: string;
  items: TvCard[];
  labels: CarouselLabels;
  /** The play control's name, with `{name}` for the product's ("Phát video: {name}"). */
  playLabel: string;
}) {
  const titleId = useId();

  return (
    <Carousel opts={DESKTOP_CAROUSEL} labels={labels} id="vivimoon-tv" aria-labelledby={titleId} className="flex flex-col items-center gap-4 bg-white py-10 lg:gap-10 lg:px-10 lg:py-20">
      <div className="flex flex-col gap-2 px-4 text-center lg:w-166.5 lg:px-0">
        <h2 id={titleId} className="text-title-32 text-neutral-1 lg:text-title-48">{title}</h2>
        <p className="text-body-14 text-neutral-2 lg:text-body-20">{subtitle}</p>
      </div>

      <CarouselContent className="w-full snap-x scroll-px-4 overflow-x-auto px-4 [scrollbar-width:none] lg:overflow-clip lg:px-0" rowClassName="gap-4 lg:gap-3">
        {items.map((item) => (
          <CarouselItem key={item.id} aria-label={item.name} className="flex w-60 flex-col gap-3 lg:w-[calc((100%-36px)/4)]">
            <Clip item={item} playLabel={playLabel} />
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
                    // Tinted on desktop only: the phone frame `1122:449` draws every tag grey.
                    style={tag.color ? ({ '--tag-color': tag.color.text, '--tag-background': tag.color.background } as CSSProperties) : undefined}
                    className={cn(
                      'rounded-full bg-neutral-5 px-4 py-1 text-body-12 text-neutral-1 lg:text-body-14',
                      tag.color && 'lg:bg-(--tag-background) lg:text-(--tag-color)',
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
