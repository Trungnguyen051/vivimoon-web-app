'use client';
import { FadeImage } from '@/components/layout/fade-image';
import { CarouselItem } from '@/components/ui/carousel';
import type { LoyaltyClub } from '@/lib/api/schemas/loyalty';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { PageContainer } from '@/components/layout/page-container';
import { TierTag } from '@/components/ui/tier';
import type { CarouselLabels } from '@/lib/i18n/carousel-labels';
import { SectionCarousel } from './section-carousel';
import { SwipeRow } from './swipe-row';
import { useDesktop } from './use-desktop';

/** The frames' 1200px column, inside the page's gutter. */
const COLUMN = 'mx-auto max-w-[1200px]';

/**
 * "Vivimoon moments" and "Chia sẻ của hội viên" on the Loyalty Lookup page: the club's pictures and what its members say. One
 * cream band on desktop (`1007:3088`), a cream and a white one on a phone (`1139:11961`, `1139:11978`), where both rows swipe.
 * A list with nothing in it leaves its half out. For buyers' photos of a lens use `BuyerPhotos`.
 *
 * @summary The member club's moments, a grey tile where a picture is missing, and its members' testimonials.
 */
export function ClubMoments({ moments, testimonials, locale, dict, tierNames, labels }: {
  /** The club read's moments, in the order shown. */
  moments: LoyaltyClub['moments'];
  /** The club read's testimonials, in the order shown: four fit on desktop, and more bring the arrows. */
  testimonials: LoyaltyClub['testimonials'];
  locale: Locale;
  dict: Pick<Dictionary['loyaltyClub'], 'moments' | 'testimonials'>;
  tierNames: Dictionary['tiers'];
  /** The testimonials' arrows. */
  labels: CarouselLabels;
}) {
  const desktop = useDesktop();
  if (moments.length + testimonials.length === 0) return null;

  return (
    <div className="flex flex-col lg:gap-11 lg:bg-primary-1 lg:py-20">
      {moments.length > 0 ? (
        <section aria-labelledby="club-moments" className="bg-primary-1 py-8 lg:py-0">
          <PageContainer className="py-0 md:py-0">
            <div className={`flex flex-col gap-4 lg:h-75 lg:flex-row ${COLUMN}`}>
              {/* On desktop the frame's fifth of the row, plus its own padding. The gradient ends in half-clear gold over the band. */}
              <div className="flex flex-col gap-1 lg:w-[calc((100%-12rem)/5+2rem)] lg:shrink-0 lg:gap-1.5 lg:overflow-clip lg:rounded-3xl lg:bg-[linear-gradient(200.111deg,#c4b08e_11.093%,#c4b08e80_98.961%)] lg:px-4 lg:pt-7">
                <h2 id="club-moments" className="text-wrap text-title-24 text-neutral-1 lg:text-title-28 lg:text-[#111]">{dict.moments.title}</h2>
                <p className="text-body-14 text-neutral-2 lg:text-body-18">{dict.moments.subtitle}</p>
              </div>
              {/* Named, and so in the Tab order, only where it scrolls. */}
              <SwipeRow label={desktop ? undefined : dict.moments.title} className="gap-3 lg:mx-0 lg:h-75 lg:w-full lg:gap-4 lg:overflow-visible lg:px-0">
                {moments.map((moment) => (
                  <figure key={moment.id} className="flex w-40 shrink-0 snap-start flex-col gap-2 lg:relative lg:w-auto lg:min-w-0 lg:flex-1 lg:items-center lg:justify-end lg:overflow-clip lg:rounded-[20px] lg:px-2 lg:pb-3">
                    <div className="relative h-50 shrink-0 overflow-clip rounded-xl bg-neutral-5 lg:absolute lg:inset-0 lg:h-auto lg:rounded-none lg:bg-neutral-4">
                      {moment.image ? <FadeImage src={moment.image} alt="" fill sizes="(min-width: 1024px) 226px, 160px" className="object-cover" /> : null}
                    </div>
                    <figcaption className="text-body-12 text-neutral-2 lg:relative lg:rounded-full lg:bg-white/85 lg:px-3 lg:py-1.5 lg:text-center lg:text-body-14 lg:text-neutral-1">{moment.caption[locale]}</figcaption>
                  </figure>
                ))}
              </SwipeRow>
            </div>
          </PageContainer>
        </section>
      ) : null}

      {testimonials.length > 0 ? (
        <PageContainer className="bg-white py-8 md:py-8 lg:bg-transparent lg:py-0">
          <div className={COLUMN}>
            <SectionCarousel title={dict.testimonials.title} labels={labels} arrows="heading" rowClassName="items-start gap-3 lg:items-stretch lg:gap-5">
              {testimonials.map(({ id, name, avatar, tier, quote }) => (
                <CarouselItem key={id} aria-label={name} className="flex w-65 lg:w-[calc((100%-3.75rem)/4)]">
                  <figure className="flex w-full flex-col gap-3 rounded-2xl border border-neutral-5 bg-white p-4 lg:rounded-[20px] lg:border-[#efe3d8] lg:p-5 lg:shadow-[0_6px_16px_#49342b0d]">
                    <figcaption className="flex items-center gap-2.5 lg:gap-3">
                      <span className="size-10 shrink-0 overflow-hidden rounded-full bg-neutral-5 lg:size-11">
                        <FadeImage src={avatar} alt="" width={44} height={44} className="size-full object-cover" />
                      </span>
                      <div className="flex min-w-0 flex-col items-start gap-1">
                        {/* The desktop frame writes the name in Be Vietnam Pro SemiBold; the phone's keeps the body font. */}
                        <span className="text-body-14 text-neutral-1 lg:font-(family-name:--font-be-vietnam-pro) lg:text-[15px] lg:leading-[19px] lg:font-semibold lg:text-[#111]">{name}</span>
                        <TierTag tier={tier}>{tierNames[tier]}</TierTag>
                      </div>
                    </figcaption>
                    <blockquote className="text-body-14 text-neutral-2">“{quote[locale]}”</blockquote>
                  </figure>
                </CarouselItem>
              ))}
            </SectionCarousel>
          </div>
        </PageContainer>
      ) : null}
    </div>
  );
}
