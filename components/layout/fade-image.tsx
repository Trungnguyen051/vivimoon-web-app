'use client';
import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import Image, { type ImageProps } from 'next/image';
import { cn } from '@/lib/utils/cn';
import { isInView, isOpening } from './arrive';

/**
 * What this visit has shown, by what the browser picks a file from (sizes and addresses): it is not hidden again. The browser may have
 * dropped such a picture from its memory and read it from its cache.
 */
const shown = new Set<string>();

const never = () => () => {};

/**
 * Every content picture (spec #585): it fades in over the grey box it stands in when its load ends. The box is the caller's
 * (`relative overflow-hidden bg-neutral-5`). Props are those of `next/image`; a logo, an icon and drawn decoration use that directly. A cut-out (a lens on a clear ground) has no box.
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
  // True only while React takes over the server's page, the visit's first; a tap may come before a late part of it wakes up.
  const isServerDrawn = useSyncExternalStore(never, () => false, () => true);

  useLayoutEffect(() => {
    const picture = ref.current;
    if (!picture) return;
    const file = `${picture.sizes} ${picture.srcset} ${picture.src}`;
    // Also true of a picture that has failed already: there is nothing to wait for.
    if (picture.complete) {
      if (picture.naturalWidth > 0) shown.add(file);
      return;
    }
    if ((isServerDrawn || isOpening()) && isInView(picture.getBoundingClientRect())) shown.add(file);
    if (!shown.has(file)) picture.dataset.fade = 'waiting';
    const arrive = () => {
      shown.add(file);
      if (picture.dataset.fade) picture.dataset.fade = 'arrived';
    };
    const stand = () => { delete picture.dataset.fade; };
    const fail = () => {
      shown.delete(file);
      stand();
    };
    picture.addEventListener('load', arrive);
    picture.addEventListener('error', fail);
    return () => {
      picture.removeEventListener('load', arrive);
      picture.removeEventListener('error', fail);
      stand();
    };
  }, [src, sizes, isServerDrawn]);

  return (
    <Image
      {...props}
      alt={alt}
      ref={ref}
      // Hidden at once: with a transition, the reduced-motion rule's too, it would fade out first and a quick picture would pop in half way.
      className={cn('transition-opacity duration-slow ease-out data-[fade=waiting]:opacity-0 data-[fade=waiting]:transition-none!', className)}
    />
  );
}
