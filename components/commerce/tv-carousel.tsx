'use client';
import { useCallback, useEffect, useReducer, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import useEmblaCarousel from 'embla-carousel-react';
import { ArrowRight, ChevronLeft, ChevronRight, Play } from '@untitledui/icons';
import { fill } from '@/lib/i18n/fill';
import { LG_UP } from '@/lib/utils/breakpoints';
import { cn } from '@/lib/utils/cn';
import { CarouselDots } from './carousel-dots';
import type { CarouselLabels } from './hero-carousel';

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

const NAV = 'flex size-6 items-center justify-center text-neutral-1';

function Clip({ item, playLabel }: { item: TvCard; playLabel: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative flex aspect-[208/370] w-full items-center justify-center overflow-hidden rounded-[20px] lg:rounded-[40px]">
      {playing && item.video ? (
        <video src={item.video} poster={item.poster} autoPlay controls playsInline className="absolute inset-0 size-full object-cover" />
      ) : (
        <>
          <Image src={item.poster} alt="" fill className="object-cover" sizes="(min-width: 1024px) 25vw, 240px" />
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
  // A carousel from the kit's desktop breakpoint; below it the row scrolls natively under a finger.
  const [ref, embla] = useEmblaCarousel({ align: 'start', containScroll: 'trimSnaps', active: false, breakpoints: { [LG_UP]: { active: true } } });
  const [selected, setSelected] = useState(0);
  const [, remeasured] = useReducer((n: number) => n + 1, 0);
  // Read at render: `embla` arrives as state once it has measured, and each event below re-renders.
  const snaps = embla?.scrollSnapList() ?? [];

  const onSelect = useCallback(() => {
    if (embla) setSelected(embla.selectedScrollSnap());
  }, [embla]);

  useEffect(() => {
    if (!embla) return;
    // A re-measure (the window crossing the breakpoint) can change the snaps but not the selection.
    const onReInit = () => {
      onSelect();
      remeasured();
    };
    embla.on('select', onSelect).on('reInit', onReInit);
    return () => {
      embla.off('select', onSelect).off('reInit', onReInit);
    };
  }, [embla, onSelect]);

  return (
    <section id="vivimoon-tv" className="flex flex-col items-center gap-4 bg-white py-10 lg:gap-10 lg:px-10 lg:py-20">
      <div className="flex flex-col gap-2 px-4 text-center lg:w-166.5 lg:px-0">
        <h2 className="text-title-32 text-neutral-1 lg:text-title-48">{title}</h2>
        <p className="text-body-14 text-neutral-2 lg:text-body-20">{subtitle}</p>
      </div>

      <div ref={ref} className="w-full snap-x scroll-px-4 overflow-x-auto px-4 [scrollbar-width:none] lg:overflow-clip lg:px-0">
        <div className="flex gap-4 lg:gap-3">
          {items.map((item) => (
            <div key={item.id} role="group" aria-label={item.name} className="flex w-60 shrink-0 snap-start flex-col gap-3 lg:w-[calc((100%-36px)/4)]">
              <Clip item={item} playLabel={playLabel} />
              <Link
                href={item.href}
                className="grid grid-cols-[32px_1fr_24px] items-start gap-x-3 gap-y-2 rounded-xl bg-neutral-1 p-5 drop-shadow-[0_0_2px_#0000001f] lg:gap-y-4 lg:rounded-3xl"
              >
                <span className="relative size-8 overflow-hidden rounded-full">
                  <Image src={item.lensImage} alt="" fill className="object-cover" sizes="32px" />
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
            </div>
          ))}
        </div>
      </div>

      {snaps.length > 1 ? (
        <div className="flex items-center justify-center gap-3 max-lg:hidden">
          <button type="button" aria-label={labels.previous} onClick={() => embla?.scrollPrev()} className={NAV}>
            <ChevronLeft className="size-6" />
          </button>
          <CarouselDots
            count={snaps.length}
            selected={selected}
            onSelect={(i) => embla?.scrollTo(i)}
            label={labels.goToSlide}
            tone="tv"
            className="gap-2"
          />
          <button type="button" aria-label={labels.next} onClick={() => embla?.scrollNext()} className={NAV}>
            <ChevronRight className="size-6" />
          </button>
        </div>
      ) : null}
    </section>
  );
}
