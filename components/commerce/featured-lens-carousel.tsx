'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from '@untitledui/icons';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import type { CarouselLabels } from './hero-carousel';

/** One featured lens already resolved to one locale. `id` is its identity; every other field is content. */
export type FeaturedSlide = {
  id: string;
  eyebrow: string;
  /** The lens's name, the slide's heading. */
  name: string;
  text: string;
  /** The key visual: the model wearing the lens. */
  image: string;
  /** The lens itself (its "Lens" view picture), drawn as a circle over the key visual's edge. */
  lensImage: string;
  /** The three figures in the dark card ("Đường kính", "Độ ẩm", "Base curve"). */
  specs: { label: string; value: string }[];
  /** The lens's product page. */
  href: string;
};

/** The leaves drawn behind the section (Figma `1097:36921`), part of its look, not content. */
const LEAVES = '/images/products-home/featured-leaves.svg';

const ARROW = 'flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-neutral-1 drop-shadow-[0_0_6px_#00000014] max-lg:hidden';

/**
 * Products Home's "Sản phẩm mới" (Figma `1094:6449`, mobile `1122:282`): one featured lens at a
 * time, its eyebrow, name, text, key visual with the lens and three figures, and "XEM CHI TIẾT
 * LENS" to its product page. Arrows on desktop, dots on both widths, a swipe on a phone. For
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
  const [ref, embla] = useEmblaCarousel({ loop: true });
  const [selected, setSelected] = useState(0);

  const onSelect = useCallback(() => {
    if (embla) setSelected(embla.selectedScrollSnap());
  }, [embla]);

  useEffect(() => {
    if (!embla) return;
    embla.on('init', onSelect).on('reInit', onSelect).on('select', onSelect);
    return () => {
      embla.off('init', onSelect).off('reInit', onSelect).off('select', onSelect);
    };
  }, [embla, onSelect]);

  /* Drawn inside the copy column, so each slide carries a copy; only the one in view is reachable. */
  const dots = (owner: number) => (
    <div className="flex gap-1 lg:gap-2" aria-hidden={owner !== selected || undefined} inert={owner !== selected}>
      {slides.map((s, i) => (
        <button
          type="button"
          key={s.id}
          aria-label={`${labels.goToSlide} ${i + 1}`}
          aria-current={selected === i}
          onClick={() => embla?.scrollTo(i)}
          className={cn(
            'h-1.5 rounded-full transition-all duration-base ease-out lg:h-2',
            selected === i ? 'w-10 bg-neutral-1 lg:w-11' : 'w-1.5 bg-primary-3 lg:w-2',
          )}
        />
      ))}
    </div>
  );

  return (
    <section aria-label={title} aria-roledescription="carousel" className="relative overflow-hidden bg-primary-1 lg:bg-[linear-gradient(118deg,#fff7f4_0%,#e6d3af_97%)]">
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(83deg,#fff7f4_0%,#e6d3af_107%)] opacity-60 lg:hidden" />
      <Image src={LEAVES} alt="" width={575} height={583} unoptimized className="absolute -top-8 -left-10 h-110 w-108.5 opacity-57 mix-blend-multiply lg:-top-35 lg:-left-11 lg:h-145.75 lg:w-143.75 lg:opacity-100" />

      <div className="relative flex items-center gap-10 px-4 py-8 lg:p-10">
        <button type="button" aria-label={labels.previous} onClick={() => embla?.scrollPrev()} className={ARROW}>
          <ChevronLeft className="size-6" />
        </button>

        {/* `clip`, not `hidden`: a focused control in a slide out of view must not scroll the viewport under embla. */}
        <div className="min-w-0 flex-1 overflow-clip" ref={ref}>
          <div className="flex">
            {slides.map((s, i) => (
              /* One DOM for both widths: a column on a phone (copy, visual, button, dots); on desktop a grid
                 with the copy, button and dots centred beside the visual. */
              <div key={s.id} role="group" aria-roledescription="slide" aria-label={s.name} className="flex min-w-0 flex-[0_0_100%] flex-col items-center gap-8 lg:grid lg:grid-cols-[1fr_auto] lg:grid-rows-[1fr_auto_auto_auto_1fr] lg:items-start lg:gap-x-10 lg:gap-y-0">
                <div className="flex flex-col items-center gap-2 text-center lg:col-start-1 lg:row-start-2 lg:items-start lg:text-left">
                  <p className="text-body-14 text-primary-4 lg:text-body-18">{s.eyebrow}</p>
                  <h2 className="text-title-32 text-neutral-1 lg:w-116 lg:text-title-64">{s.name}</h2>
                  <p className="text-body-14 text-neutral-2 lg:w-116 lg:text-body-20 lg:text-primary-5">{s.text}</p>
                </div>

                <div className="relative flex flex-col items-center lg:col-start-2 lg:row-span-full lg:h-135 lg:w-140">
                  <div className="relative h-85 w-70 overflow-hidden rounded-t-[140px] rounded-b-2xl bg-neutral-4 lg:absolute lg:top-0 lg:right-0 lg:h-135 lg:w-110 lg:rounded-t-full lg:rounded-b-3xl">
                    <Image src={s.image} alt="" fill className="object-cover" sizes="(min-width: 1024px) 440px, 280px" />
                  </div>
                  <span className="absolute top-47.5 -left-8 size-20 overflow-hidden rounded-full border-4 border-white/80 shadow-card-1 lg:top-67.5 lg:left-17 lg:size-26 lg:border-0">
                    <Image src={s.lensImage} alt="" fill className="object-cover" sizes="104px" />
                  </span>
                  <dl className="relative -mt-5 flex gap-4 rounded-xl bg-primary-5 px-3.5 py-2.5 whitespace-nowrap lg:absolute lg:top-96 lg:left-0 lg:mt-0 lg:gap-6 lg:rounded-3xl lg:px-5.5 lg:py-4 lg:shadow-[0_14px_36px_0_#0000001a]">
                    {/* The read gives exactly three figures in a fixed order and no id: position is their identity. */}
                    {s.specs.map((spec, i) => (
                      <div key={i} className="flex flex-col items-center gap-0.5 lg:gap-1">
                        <dt className="text-body-14 text-primary-2 lg:text-[#fbf9f6]">{spec.label}</dt>
                        <dd className="text-body-16 text-white lg:text-title-28">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                <Link href={s.href} className={cn(buttonVariants({ size: 'lg' }), 'lg:col-start-1 lg:row-start-3 lg:mt-5 lg:justify-self-start')}>{ctaLabel}</Link>
                <div className="lg:col-start-1 lg:row-start-4 lg:mt-14">{dots(i)}</div>
              </div>
            ))}
          </div>
        </div>

        <button type="button" aria-label={labels.next} onClick={() => embla?.scrollNext()} className={ARROW}>
          <ChevronRight className="size-6" />
        </button>
      </div>
    </section>
  );
}
