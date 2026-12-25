import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { FadeImage } from '@/components/layout/fade-image';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import { PageTransition } from '@/components/layout/page-transition';
import { fixedPageMetadata } from '@/lib/seo/page-metadata';
import brandStory from '@/assets/home/brand-story.jpg';
import products from '@/assets/home/products.jpg';

/**
 * The two panels as the Home frames draw them, mobile first and desktop from `lg`.
 * `crop` places the picture as each frame frames it (Figma zooms past a plain cover);
 * `shade` is the frame's gradient, and `gap` differs between the two desktop panels as drawn.
 */
const PANELS = [
  {
    id: 'brandStory',
    path: '/about',
    src: brandStory,
    crop: 'top-[-17.63%] left-[-21.19%] h-[124.99%] w-[142.39%] lg:top-[-14.02%] lg:left-[-26.07%] lg:h-[118.31%] lg:w-[162.63%]',
    sizes: '(min-width: 1024px) 82vw, 143vw',
    shade: 'from-black/80 via-67% lg:from-black/60 lg:via-50%',
    gap: 'lg:gap-4',
  },
  {
    id: 'products',
    path: '/products',
    src: products,
    crop: 'top-0 left-[-5.56%] h-full w-[237.47%] lg:left-[-18.54%] lg:w-[286.54%]',
    sizes: '(min-width: 1024px) 144vw, 238vw',
    shade: 'from-black/80 via-61% lg:via-50%',
    gap: 'lg:gap-6',
  },
] as const;

export const generateMetadata = fixedPageMetadata({ path: '/home', listed: true });

/**
 * Home, the splash (ADR-0033). The locale layout leaves its bar, header and overlays
 * off here and keeps the footer. Only the two buttons are links; a picture is decoration,
 * and on a pointer device it zooms inside its panel (the global rule stills it under
 * reduced motion). No frame draws a tall or wide window, so on desktop the panels fill it.
 */
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { homeSplash: home } = getDictionary(locale);

  return (
    <PageTransition>
      <div className="flex flex-col lg:flex-row">
        <h1 className="sr-only">{home.heading}</h1>
        {PANELS.map((panel) => {
          const { title, body } = home[panel.id];
          const titleId = `home-${panel.id}`;
          return (
            <div
              key={panel.id}
              data-home-panel
              className={cn('group relative flex h-90 flex-col items-center justify-end gap-3 px-4 pb-4 text-center lg:h-svh lg:flex-1 lg:p-6', panel.gap)}
            >
              <div aria-hidden className="absolute inset-0 overflow-hidden">
                <div data-hover-zoom className="size-full transition-[scale] duration-slow ease-out group-hover:scale-105">
                  <div className={cn('absolute bg-neutral-5', panel.crop)}>
                    <FadeImage src={panel.src} alt="" fill preload sizes={panel.sizes} className="object-cover" />
                  </div>
                </div>
                <div className={cn('absolute inset-0 bg-linear-to-t via-transparent to-transparent', panel.shade)} />
              </div>
              <div className="relative flex flex-col lg:gap-1">
                <p id={titleId} className="text-title-24 text-white lg:text-title-32">{title}</p>
                <p className="text-body-12 text-neutral-4 lg:text-body-16">{body}</p>
              </div>
              {/* Both buttons read "Khám phá ngay", so each is described by its panel's label. */}
              <Link href={`/${locale}${panel.path}`} aria-describedby={titleId} className={cn(buttonVariants({ size: 'lg' }), 'relative')}>
                {home.explore}
              </Link>
            </div>
          );
        })}
      </div>
    </PageTransition>
  );
}
