'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FadeImage } from '@/components/layout/fade-image';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, useCarousel } from '@/components/ui/carousel';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils/cn';
import { GalleryPictureMorph, TappedCardPicture } from './picture-morph';
import { useDesktop } from './use-desktop';

/** The box of the gallery's main picture, rendered as `data-handle`. */
const GALLERY_PICTURE_HANDLE = 'gallery-picture';

/** The gallery's picture in view: the product page's flight starts there (spec #384). */
export const galleryPictureInView = () => document.querySelector(`[data-handle="${GALLERY_PICTURE_HANDLE}"] [data-slot="carousel-item"]:not([aria-hidden="true"]) img`);

/** The gallery's frame, shared with the page's outline: the main picture with the row or column of thumbnails. */
export const LENS_VIEWER_CLASS = 'flex min-w-0 flex-col gap-2 lg:grid lg:grid-cols-[88px_minmax(0,1fr)] lg:gap-4';
export const LENS_THUMBNAILS_CLASS = 'flex min-w-0 gap-2 lg:col-start-1 lg:row-start-1 lg:h-0 lg:min-h-full lg:flex-col lg:gap-3';

/**
 * The grey box the gallery's main picture stands in, which a tapped card's picture grows into. It stands still: `LensViewer` slides its
 * pictures inside it. The page's outline (`ProductOutline`) draws it too, with the first `LensPicture` alone.
 *
 * @summary The box round the main picture, for the gallery and the product page's outline; for the whole gallery use `LensViewer`.
 */
export function LensPictureBox({ productId, children }: {
  /** The lens shown, for the morph. Without it, nothing morphs. */
  productId?: string;
  /** The picture, or the slides with what lies on them: the arrows and the counter grow with the box, or the growing picture would cover them to the end. */
  children: ReactNode;
}) {
  return (
    <div
      data-testid="lens-viewer-main"
      data-handle={GALLERY_PICTURE_HANDLE}
      className="relative -mx-4 aspect-square overflow-hidden bg-neutral-6 md:-mx-10 lg:col-start-2 lg:mx-0 lg:rounded-3xl"
    >
      {productId ? <GalleryPictureMorph productId={productId}>{children}</GalleryPictureMorph> : children}
    </div>
  );
}

/**
 * One of the gallery's pictures, filling the box or slide it stands in.
 *
 * @summary One picture inside `LensPictureBox`.
 */
export function LensPicture({ productId, image, alt, loading = 'eager', onLoad }: {
  /** For the lens's first picture only: the tapped card's own picture stands under it until it has loaded. */
  productId?: string;
  image: string;
  alt: string;
  loading?: 'eager' | 'lazy';
  onLoad?: () => void;
}) {
  return (
    <>
      <FadeImage src={image} alt={alt} fill className="object-cover" sizes="(min-width: 1024px) 520px, 100vw" loading={loading} onLoad={onLoad} />
      {productId ? <TappedCardPicture productId={productId} /> : null}
    </>
  );
}

const ARROW = 'absolute top-1/2 size-10 -translate-y-1/2 rounded-full bg-white/80 text-neutral-1 max-lg:hidden [&_svg]:size-6';

type LensViewerProps = {
  /** The lens shown: the clicked card's picture morphs into the main picture (#393). Without it, nothing morphs. */
  productId?: string;
  /** The lens's pictures, in the order the read gives them. */
  images: string[];
  alt: string;
  common: Pick<Dictionary['common'], 'previous' | 'next' | 'image' | 'carousel' | 'slide'>;
};

function Gallery({ productId, images, alt, common }: LensViewerProps) {
  const { selected, scrollTo } = useCarousel();
  const [isFirstLoaded, setFirstLoaded] = useState(false);
  const thumbnails = useRef<HTMLDivElement>(null);
  const desktop = useDesktop();
  const many = images.length > 1;

  // The row alone scrolls: `scrollIntoView` would move the page too. Again when a turned tablet makes the row a column.
  useEffect(() => {
    const row = thumbnails.current;
    const current = row?.children[selected];
    if (!row || !(current instanceof HTMLElement)) return;
    row.scrollTo({
      left: current.offsetLeft - (row.clientWidth - current.offsetWidth) / 2,
      top: current.offsetTop - (row.clientHeight - current.offsetHeight) / 2,
    });
  }, [selected, desktop]);

  /** The picture in view or one swipe from it, round the ends. */
  const isNear = (i: number) => [0, 1, images.length - 1].includes(Math.abs(i - selected));

  return (
    <>
      <LensPictureBox productId={productId}>
        <CarouselContent className="size-full" rowClassName="h-full">
          {images.map((image, i) => (
            <CarouselItem key={image} aria-label={`${i + 1}/${images.length}`} aria-hidden={i !== selected} className="relative w-full">
              {/* A lazy picture waits until it is in sight, and a swipe would pull in a grey one. These wait until the first has loaded, so that it comes no later. */}
              <LensPicture productId={i === 0 ? productId : undefined} image={image} alt={alt} loading={i === 0 || (isFirstLoaded && isNear(i)) ? 'eager' : 'lazy'} onLoad={i === 0 ? () => setFirstLoaded(true) : undefined} />
            </CarouselItem>
          ))}
        </CarouselContent>
        {many ? (
          <>
            <CarouselPrevious aria-label={common.previous} className={cn(ARROW, 'left-4')} />
            <CarouselNext aria-label={common.next} className={cn(ARROW, 'right-4')} />
          </>
        ) : null}
        {/* A finger that lands on it swipes the picture under it. */}
        <span className="pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/50 px-2.5 py-1 text-body-12 text-white tabular-nums lg:hidden">
          {selected + 1}/{images.length}
        </span>
      </LensPictureBox>

      {many ? (
        // The column is as tall as the picture beside it and scrolls past that (`h-0 min-h-full`).
        <div ref={thumbnails} className={cn(LENS_THUMBNAILS_CLASS, 'relative overflow-x-auto scroll-smooth lg:overflow-x-visible lg:overflow-y-auto')}>
          {images.map((image, i) => (
            <button
              key={image}
              type="button"
              aria-label={`${common.image} ${i + 1}: ${alt}`}
              aria-current={i === selected}
              onClick={() => scrollTo(i)}
              className={cn(
                'relative size-14 shrink-0 overflow-hidden rounded-lg border-[1.5px] bg-neutral-5 bg-clip-padding lg:size-[88px] lg:border-3',
                i === selected ? 'border-neutral-1' : 'border-transparent',
              )}
            >
              <FadeImage src={image} alt="" fill className="object-cover" sizes="(min-width: 1024px) 88px, 56px" />
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}

/**
 * The product page's gallery (Lens Viewer, GLOSSARY.md; spec #384): the lens's `images`, in order,
 * and nothing else, on the shared carousel (#615). Desktop (1095:26210) draws a column of thumbnails beside the main picture with
 * previous and next arrows on it; a phone (1129:2451) draws the picture full width with the counter
 * "{current}/{total}" and a row of thumbnails under it. Only the pictures slide. One set of thumbnails serves both.
 *
 * @summary The product page's picture gallery; quick-add draws its own smaller gallery.
 */
export function LensViewer(props: LensViewerProps) {
  return (
    <Carousel opts={{ loop: true, active: props.images.length > 1 }} labels={props.common} aria-label={props.alt} className={LENS_VIEWER_CLASS}>
      <Gallery {...props} />
    </Carousel>
  );
}
