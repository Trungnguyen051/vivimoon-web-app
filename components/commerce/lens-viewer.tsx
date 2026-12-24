'use client';
import { CardPictureUnder, FadeImage as Image } from '@/components/prototype/arrival';
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from '@untitledui/icons';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils/cn';
import { GalleryPictureMorph } from './picture-morph';

/** The gallery's main picture, rendered as `data-handle`: the product page's flight starts there (spec #384). */
export const GALLERY_PICTURE_HANDLE = 'gallery-picture';

/**
 * The product page's gallery (Lens Viewer, GLOSSARY.md; spec #384): the lens's `images`, in order,
 * and nothing else. Desktop (1095:26210) draws a column of thumbnails beside the main picture with
 * previous and next arrows on it; a phone (1129:2451) draws the picture full width with the counter
 * "{current}/{total}" and a row of thumbnails under it. One set of thumbnails serves both.
 *
 * @summary The product page's picture gallery; quick-add draws its own smaller gallery.
 */
export function LensViewer({
  productId, images, alt, common,
}: {
  /** The lens shown: the clicked card's picture morphs into the main picture (#393). Without it, nothing morphs. */
  productId?: string;
  /** The lens's pictures, in the order the read gives them. */
  images: string[];
  alt: string;
  common: Pick<Dictionary['common'], 'previous' | 'next' | 'image'>;
}) {
  const [index, setIndex] = useState(0);
  const go = (next: number) => setIndex((next + images.length) % images.length);
  const many = images.length > 1;
  // Rounded itself on desktop, so the morph's snapshot keeps the gallery's corners.
  const picture = <Image key={images[index]} src={images[index]} alt={alt} fill className="object-cover lg:rounded-3xl" sizes="(min-width: 1024px) 520px, 100vw" loading="eager" />;

  return (
    <div className="flex min-w-0 flex-col gap-2 lg:grid lg:grid-cols-[88px_minmax(0,1fr)] lg:gap-4">
      <div
        data-testid="lens-viewer-main"
        data-handle={GALLERY_PICTURE_HANDLE}
        className="relative -mx-4 aspect-square overflow-hidden bg-neutral-6 md:-mx-10 lg:col-start-2 lg:mx-0 lg:rounded-3xl"
      >
        {productId ? <GalleryPictureMorph productId={productId}>{index === 0 ? <CardPictureUnder productId={productId}>{picture}</CardPictureUnder> : picture}</GalleryPictureMorph> : picture}
        {many ? (
          <div className="absolute inset-x-4 top-1/2 flex -translate-y-1/2 justify-between max-lg:hidden">
            <button type="button" aria-label={common.previous} onClick={() => go(index - 1)} className="flex size-10 items-center justify-center rounded-full bg-white/80 text-neutral-1">
              <ChevronLeft className="size-6" aria-hidden />
            </button>
            <button type="button" aria-label={common.next} onClick={() => go(index + 1)} className="flex size-10 items-center justify-center rounded-full bg-white/80 text-neutral-1">
              <ChevronRight className="size-6" aria-hidden />
            </button>
          </div>
        ) : null}
        <span className="absolute bottom-3 right-3 rounded-full bg-black/50 px-2.5 py-1 text-body-12 text-white tabular-nums lg:hidden">
          {index + 1}/{images.length}
        </span>
      </div>

      {many ? (
        // The column is as tall as the picture beside it and scrolls past that (`h-0 min-h-full`).
        <div className="flex min-w-0 gap-2 overflow-x-auto lg:col-start-1 lg:row-start-1 lg:h-0 lg:min-h-full lg:flex-col lg:gap-3 lg:overflow-y-auto lg:overflow-x-visible">
          {images.map((image, i) => (
            <button
              key={image}
              type="button"
              aria-label={`${common.image} ${i + 1}: ${alt}`}
              aria-current={i === index}
              onClick={() => setIndex(i)}
              className={cn(
                'relative size-14 shrink-0 overflow-hidden rounded-lg border-[1.5px] lg:size-[88px] lg:border-3',
                i === index ? 'border-neutral-1' : 'border-transparent',
              )}
            >
              <Image src={image} alt="" fill className="object-cover" sizes="(min-width: 1024px) 88px, 56px" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
