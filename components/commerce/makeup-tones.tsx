import { FadeImage as Image } from '@/components/prototype/arrival';
import { InfoCircle } from '@untitledui/icons';
import { CarouselItem } from '@/components/ui/carousel';
import type { CarouselLabels } from '@/lib/i18n/carousel-labels';
import { SectionCarousel } from './section-carousel';

/** One makeup tone already resolved to one locale. `id` is its identity; the rest is content. */
export type MakeupToneCard = { id: string; title: string; text: string; image: string };

/**
 * "Tông make up gợi ý" (Figma `1095:27698`, mobile `1129:2626`): one card per tone with its title,
 * text, picture and the note under it, on the page's warm band. A carousel with arrows and dots on
 * desktop, where the picture sits at the card's right and rises over its top edge; a row that swipes
 * on a phone, the picture on top. Renders nothing for a lens with no tones. For lens cards use
 * `ProductCard`.
 *
 * @summary A lens's suggested makeup tones as cards, each with its picture and text.
 */
export function MakeupTones({
  tones, title, note, labels,
}: {
  tones: MakeupToneCard[];
  title: string;
  /** "Hình ảnh mang tính chất minh hoạ", under every card. */
  note: string;
  labels: CarouselLabels;
}) {
  if (tones.length === 0) return null;

  return (
    <SectionCarousel
      title={title}
      labels={labels}
      className="-mx-4 bg-section-gradient px-4 py-8 md:-mx-10 md:px-10 lg:py-20"
      // Desktop: room above the cards for the picture that rises over them.
      rowClassName="gap-3 lg:gap-10 lg:pt-10"
    >
      {tones.map((tone) => (
        <CarouselItem
          key={tone.id}
          // Named by its title, not by an id: the page draws the section once per width.
          aria-label={tone.title}
          className="relative flex w-77.75 flex-col gap-3 overflow-clip rounded-3xl bg-white p-4 shadow-card-1 lg:min-h-68 lg:w-250 lg:justify-center lg:gap-6 lg:overflow-visible lg:p-6"
        >
          {/* A phone: its own box on top. Desktop: the box drops away and the picture pins to the card's corner. */}
          <div className="relative h-50 shrink-0 overflow-clip rounded-xl lg:static lg:h-auto lg:overflow-visible">
            <div className="absolute right-1.5 bottom-1.5 h-49.5 w-62 lg:right-0 lg:bottom-0 lg:h-80 lg:w-100">
              <Image src={tone.image} alt="" fill className="object-contain object-right-bottom" sizes="(min-width: 1024px) 400px, 248px" />
            </div>
          </div>
          <div className="relative flex flex-col gap-1.5 lg:w-140 lg:gap-2">
            <h3 className="text-title-20 text-primary-5 lg:text-title-32">{tone.title}</h3>
            <p className="text-body-14 text-neutral-2 lg:text-body-16">{tone.text}</p>
          </div>
          <p className="relative flex items-center gap-1.5 text-body-12 text-neutral-2 lg:gap-2 lg:text-body-14">
            <InfoCircle aria-hidden className="size-4 shrink-0 text-neutral-3 lg:size-6" />
            {note}
          </p>
        </CarouselItem>
      ))}
    </SectionCarousel>
  );
}
