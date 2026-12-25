'use client';
import { useState } from 'react';
import { Play } from '@untitledui/icons';
import { FadeImage } from '@/components/layout/fade-image';
import { CarouselItem } from '@/components/ui/carousel';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import type { CarouselLabels } from '@/lib/i18n/carousel-labels';
import { SectionCarousel } from './section-carousel';

/** A clip already resolved to one locale. `id` is its identity; without `video` it shows its poster and no play control. */
export type ProductVideoCard = { id: string; title: string; poster: string; video?: string };

function Clip({ clip, playLabel }: { clip: ProductVideoCard; playLabel: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative flex h-62 w-full items-center justify-center overflow-hidden rounded-xl bg-neutral-5 lg:aspect-[208/370] lg:h-auto lg:rounded-[40px]">
      {playing && clip.video ? (
        <video src={clip.video} poster={clip.poster} autoPlay controls playsInline className="absolute inset-0 size-full object-cover" />
      ) : (
        <>
          <FadeImage src={clip.poster} alt="" fill className="object-cover" sizes="(min-width: 1024px) 25vw, 184px" />
          {clip.video ? (
            <button
              type="button"
              aria-label={fill(playLabel, { title: clip.title })}
              onClick={() => setPlaying(true)}
              className="relative flex size-11 items-center justify-center rounded-full bg-neutral-1/50 text-white lg:size-10"
            >
              {/* Desktop draws 1.67px (1095:15403): designer list row 12 (#495). */}
              <Play className="size-6 stroke-2 lg:size-5" />
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}

/**
 * "Video cận chất" (Figma `1097:30940`, mobile `1129:4125`): the lens's VIVIMOON TV clips
 * (GLOSSARY.md), each playing inside its card. Desktop: four across on the warm band, with arrows
 * and dots. A phone: a row that swipes, each card with the clip's title and "Lens dùng: {name}",
 * which names this lens and is not a link (spec #384). Renders nothing for a lens with no clips.
 * For Products Home's clips that open their product use `TvCarousel`.
 *
 * @summary A lens's clips, each playing in its card, in a section of the product page.
 */
export function ProductVideos({
  videos, lensName, labels, dict,
}: {
  videos: ProductVideoCard[];
  /** This lens's name, for "Lens dùng: {name}". */
  lensName: string;
  labels: CarouselLabels;
  dict: Dictionary['pdp']['videos'];
}) {
  if (videos.length === 0) return null;

  return (
    <SectionCarousel
      title={dict.title}
      subtitle={dict.subtitle}
      labels={labels}
      className="lg:-mx-10 lg:bg-section-gradient lg:px-10 lg:py-20"
      rowClassName="gap-3"
    >
      {videos.map((v) => (
        <CarouselItem
          key={v.id}
          aria-label={v.title}
          className="flex w-50 flex-col gap-2.5 rounded-[20px] bg-white px-2 pt-2 pb-3 shadow-card-1 lg:w-[calc((100%-36px)/4)] lg:rounded-none lg:bg-transparent lg:p-0 lg:shadow-none"
        >
          <Clip clip={v} playLabel={dict.play} />
          {/* Desktop draws the clip alone. */}
          <div className="flex flex-col gap-1 px-1 lg:hidden">
            <p className="text-body-14 text-neutral-1">{v.title}</p>
            {/* The frame draws an arrow; the line is no link (spec), so the arrow is decoration. */}
            <p className="text-body-12 text-primary-4">{fill(dict.lensUsed, { name: lensName })}&nbsp;<span aria-hidden="true">→</span></p>
          </div>
        </CarouselItem>
      ))}
    </SectionCarousel>
  );
}
