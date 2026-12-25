'use client';
import type { CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { FadeImage } from '@/components/layout/fade-image';
import { buttonVariants } from '@/components/ui/button';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, useCarousel, useFocusFollows } from '@/components/ui/carousel';
import { cn } from '@/lib/utils/cn';
import { CarouselDots } from './carousel-dots';
import type { CarouselLabels } from '@/lib/i18n/carousel-labels';
import leaves from '@/assets/products-home/featured-leaves.svg';

/** One featured lens already resolved to one locale. `id` is its identity; every other field is content. */
export type FeaturedSlide = {
  id: string;
  eyebrow: string;
  /** The lens's name, the slide's heading. */
  name: string;
  text: string;
  /** The key visual: the model wearing the lens. */
  image: string;
  /** The lens itself, a transparent cut-out over the key visual's edge: in a ring on a phone, bare on desktop (68.62px from the left, Figma `1094:6467`), as each frame draws. Absent, nothing is drawn there. */
  lensImage?: string;
  /** The three figures in the dark card ("Đường kính", "Độ ẩm", "Base curve"). */
  specs: { label: string; value: string }[];
  /** The lens's product page. */
  href: string;
};

const ARROW = 'size-11 shrink-0 rounded-full bg-white text-primary-5 drop-shadow-[0_0_6px_#00000014] max-lg:hidden [&_svg]:size-6';

/**
 * The slides, and one row of dots that stands still while they move. The slides share this grid's rows (`subgrid`), so the longest
 * name and text of all sets one height for every button, and the dots under them. Only the slide in view can be reached.
 */
function FeaturedSlides({ slides, dotLabel, ctaLabel }: { slides: FeaturedSlide[]; dotLabel: string; ctaLabel: string }) {
  const { selected, scrollTo } = useCarousel();
  const inView = useFocusFollows();

  return (
    /* The rows: copy, visual, button, then the dots; on desktop copy, button and dots, centred beside the visual. */
    <div style={{ '--dots': slides.length } as CSSProperties} className="grid min-w-0 flex-1 grid-cols-1 grid-rows-[repeat(3,auto)] gap-y-8 min-[1328px]:grid-rows-[1fr_auto_auto_auto_1fr] min-[1328px]:gap-y-0">
      {/* `clip`, not `hidden`: a focused control in a slide out of view must not scroll the viewport under embla. Sideways only: the button's shadow falls below. */}
      <CarouselContent className="row-span-full grid min-w-0 grid-cols-1 grid-rows-subgrid overflow-visible overflow-x-clip" rowClassName="row-span-full grid auto-cols-[100%] grid-flow-col grid-rows-subgrid">
        {slides.map((s, i) => (
          /* One DOM for both widths: a column on a phone (copy, visual, button); on desktop the copy and button
             beside the visual. The two need 1064px beside the arrows, which a window has from
             1312, or 1327 with a scrollbar: under that, not drawn, the phone's column stays (#555). */
          <CarouselItem key={s.id} ref={i === selected ? inView : undefined} aria-label={s.name} inert={i !== selected} className="row-span-full grid grid-rows-subgrid justify-items-center min-[1328px]:grid-cols-[1fr_auto] min-[1328px]:items-start min-[1328px]:justify-items-start min-[1328px]:gap-x-10">
            <div className="flex flex-col items-center gap-2 self-end text-center min-[1328px]:col-start-1 min-[1328px]:row-start-2 min-[1328px]:items-start min-[1328px]:text-left">
              <p className="text-body-14 text-primary-4 min-[1328px]:text-body-18">{s.eyebrow}</p>
              <h2 className="text-title-32 text-neutral-1 min-[1328px]:w-116 min-[1328px]:text-title-64">{s.name}</h2>
              <p className="text-body-14 text-neutral-2 min-[1328px]:mt-3 min-[1328px]:w-116 min-[1328px]:text-body-20 min-[1328px]:text-primary-5">{s.text}</p>
            </div>

            <div className="relative flex flex-col items-center min-[1328px]:col-start-2 min-[1328px]:row-span-full min-[1328px]:h-135 min-[1328px]:w-140">
              {/* The arc is half the width, not `rounded-t-full`: a larger radius shrinks the bottom corners to nothing. */}
              <div className="relative h-85 w-70 overflow-hidden rounded-t-[140px] rounded-b-2xl bg-neutral-4 min-[1328px]:absolute min-[1328px]:top-0 min-[1328px]:right-0 min-[1328px]:h-135 min-[1328px]:w-110 min-[1328px]:rounded-t-[220px]">
                <FadeImage src={s.image} alt="" fill className="object-cover" sizes="(min-width: 1328px) 440px, 280px" />
              </div>
              {s.lensImage ? (
                <span className="absolute top-47.5 -left-8 size-20 max-[1328px]:overflow-hidden max-[1328px]:rounded-full max-[1328px]:border-4 max-[1328px]:border-white/80 max-[1328px]:shadow-card-1 min-[1328px]:top-67.5 min-[1328px]:left-[68.62px] min-[1328px]:size-25.75">
                  <FadeImage src={s.lensImage} alt="" fill className="object-cover min-[1328px]:object-contain" sizes="104px" />
                </span>
              ) : null}
              <dl className="relative -mt-5 flex gap-4 rounded-xl bg-primary-5 px-3.5 py-2.5 whitespace-nowrap min-[1328px]:absolute min-[1328px]:top-96 min-[1328px]:left-0 min-[1328px]:mt-0 min-[1328px]:gap-6 min-[1328px]:rounded-3xl min-[1328px]:px-5.5 min-[1328px]:py-4 min-[1328px]:shadow-[0_14px_36px_0_#0000001a]">
                {/* The read gives exactly three figures in a fixed order and no id: position is their identity. */}
                {s.specs.map((spec, i) => (
                  <div key={i} className="flex flex-col items-center gap-0.5 min-[1328px]:gap-1">
                    <dt className="text-body-14 text-primary-2 min-[1328px]:text-[#fbf9f6]">{spec.label}</dt>
                    <dd className="text-body-16 text-white min-[1328px]:text-title-28">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <Link href={s.href} className={cn(buttonVariants({ size: 'lg' }), 'max-lg:h-12 min-[1328px]:col-start-1 min-[1328px]:row-start-3 min-[1328px]:mt-5')}>{ctaLabel}</Link>
          </CarouselItem>
        ))}
      </CarouselContent>
      {/* Centred, the row keeps the width it has at rest (`TONES.featured` and the gaps): quick presses cut the dots' own move short, and it would shift. */}
      {slides.length > 1 ? <CarouselDots count={slides.length} selected={selected} onSelect={scrollTo} label={dotLabel} tone="featured" className="w-[calc(30px+var(--dots)*10px)] gap-1 justify-self-center lg:max-[1328px]:w-[calc(32px+var(--dots)*12px)] min-[1328px]:col-start-1 min-[1328px]:row-start-4 min-[1328px]:mt-14 min-[1328px]:w-auto min-[1328px]:gap-2 min-[1328px]:justify-self-start" /> : null}
    </div>
  );
}

/**
 * Products Home's "Sản phẩm mới" (Figma `1094:6449`, mobile `1122:282`): one featured lens at a
 * time, its eyebrow, name, text, key visual with the lens and three figures, and "XEM CHI TIẾT
 * LENS" to its product page. Arrows on desktop, dots on both widths, a swipe on a phone; one lens alone has none. For
 * campaign pictures that are links use `HeroCarousel`; for a row of lens cards use `ProductCard`s.
 *
 * @summary One featured lens a slide, with its figures and a link to its product page.
 */
export function FeaturedLensCarousel({
  title, slides, labels, ctaLabel,
}: {
  /** The section's name for assistive technology ("Sản phẩm mới"); the frame draws no heading. */
  title: string;
  slides: FeaturedSlide[];
  labels: CarouselLabels;
  /** "XEM CHI TIẾT LENS". */
  ctaLabel: string;
}) {
  return (
    <Carousel opts={{ loop: true }} labels={labels} aria-label={title} className="relative overflow-hidden bg-primary-1 lg:bg-[linear-gradient(118deg,#fff7f4_0%,#e6d3af_97%)]">
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(83deg,#fff7f4_0%,#e6d3af_107%)] opacity-60 lg:hidden" />
      {/* The leaves behind the section (Figma `1097:36921`), part of its look, not content. */}
      <Image src={leaves} alt="" width={575} height={583} unoptimized className="absolute -top-8.25 -left-10.25 h-110 w-108.5 opacity-34 mix-blend-multiply lg:-top-35 lg:-left-11 lg:h-145.75 lg:w-143.75 lg:opacity-100" />

      <div className="relative flex items-center gap-10 px-4 py-8 lg:px-10 lg:py-17.25">
        {slides.length > 1 ? <CarouselPrevious aria-label={labels.previous} className={ARROW} /> : null}
        <FeaturedSlides slides={slides} dotLabel={labels.goToSlide} ctaLabel={ctaLabel} />
        {slides.length > 1 ? <CarouselNext aria-label={labels.next} className={ARROW} /> : null}
      </div>
    </Carousel>
  );
}
