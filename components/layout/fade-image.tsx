'use client';
import { useLayoutEffect, useRef } from 'react';
import Image, { type ImageProps } from 'next/image';
import { cn } from '@/lib/utils/cn';
import { isFirstView } from './arrive';

/** The pictures this visit has loaded, by what the browser picks a file from. The browser may have dropped one from its memory, not from its cache. */
const seen = new Set<string>();

/**
 * Every content picture (spec #585): it fades in over the grey box it stands in when its load ends. The box is the caller's
 * (`relative overflow-hidden bg-neutral-5`). Props are those of `next/image`; a logo, an icon and drawn decoration use that directly.
 *
 * It shows at once when the browser has it, when this visit has loaded it before, and in the first view of a visit's first page, which
 * waits for no script. The server never hides it, so it is there without JavaScript, and a picture that fails to load shows its `alt`.
 * Give it no transition of its own: put a hover zoom on the box round it.
 *
 * @example
 * <div className="relative aspect-square overflow-hidden rounded-2xl bg-neutral-5">
 *   <FadeImage src={lens.image} alt="" fill sizes="(max-width: 1023px) 50vw, 25vw" className="object-cover" />
 * </div>
 *
 * @summary A content picture that fades in over its grey box; for a logo or an icon use `next/image`.
 */
export function FadeImage({ alt, className, ...props }: ImageProps) {
  const ref = useRef<HTMLImageElement>(null);
  const { src, sizes } = props;

  useLayoutEffect(() => {
    const picture = ref.current;
    // Also true of a picture that has failed already: there is nothing to wait for.
    if (!picture || picture.complete) return;
    const file = `${picture.sizes} ${picture.srcset} ${picture.src}`;
    const isShown = seen.has(file) || isFirstView(picture);
    if (!isShown) picture.dataset.fade = 'waiting';
    const arrive = () => {
      seen.add(file);
      if (!isShown) picture.dataset.fade = 'arrived';
    };
    const show = () => { delete picture.dataset.fade; };
    picture.addEventListener('load', arrive);
    picture.addEventListener('error', show);
    return () => {
      picture.removeEventListener('load', arrive);
      picture.removeEventListener('error', show);
      show();
    };
  }, [src, sizes]);

  return (
    <Image
      {...props}
      alt={alt}
      ref={ref}
      className={cn('duration-slow ease-out data-[fade=arrived]:transition-opacity data-[fade=waiting]:opacity-0', className)}
    />
  );
}
