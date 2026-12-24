'use client';
import { createContext, useContext, useState, ViewTransition, type ReactNode } from 'react';
import { isPlainClick } from '@/lib/utils/plain-click';

/**
 * The card picture morph (spec #384, #310): a lens card's picture grows into the product page's
 * main picture on the navigation `PageTransition` already runs. Its timing is the `picture-morph`
 * class in `app/globals.css` (slow); reduced motion snaps it there with every view transition.
 * When the pair does not form (the page suspended first, no browser support) the page crossfades.
 */
const MORPH_CLASS = 'picture-morph';
const morphName = (productId: string) => `product-picture-${productId}`;

const Clicked = createContext(false);

/** The tapped card's own picture, the very file the browser shows there: it stands under the big one until that has arrived (spec #585). */
let tapped: { productId: string; src: string } | undefined;

/**
 * @summary A lens card's box that remembers a click on one of its own links, so its picture alone takes the morph's name; the product page's picture uses `GalleryPictureMorph`.
 *
 * Only the clicked card is named: two cards of one lens on a page would otherwise share the name,
 * and the browser skips a transition whose name is taken twice.
 */
export function CardMorphScope({ productId, className, children }: { productId: string; className?: string; children: ReactNode }) {
  const [clicked, setClicked] = useState(false);
  return (
    <div
      className={className}
      onClickCapture={(event) => {
        // A new-tab or modified click leaves this page in place: naming then would leave two cards named.
        if (!isPlainClick(event)) return;
        const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
        if (!link || !event.currentTarget.contains(link)) return;
        setClicked(true);
        const src = event.currentTarget.querySelector('img')?.currentSrc;
        tapped = src ? { productId, src } : undefined;
      }}
    >
      <Clicked value={clicked}>{children}</Clicked>
    </div>
  );
}

/** @summary The card's picture, named for the morph once its card was clicked; use inside `CardMorphScope`. */
export function CardPictureMorph({ productId, children }: { productId: string; children: ReactNode }) {
  const clicked = useContext(Clicked);
  return (
    <ViewTransition name={clicked ? morphName(productId) : undefined} share={MORPH_CLASS} default="none">
      {children}
    </ViewTransition>
  );
}

/**
 * @summary The product page's main picture, always named for the morph, so the clicked card's picture lands on it.
 *
 * The card's picture, already loaded, stands under it: the big one is grey until it has loaded, and the growing picture would fade into that.
 */
export function GalleryPictureMorph({ productId, isFirst = true, children }: {
  productId: string;
  /** The lens's first picture is shown, the one the card's grows into. */
  isFirst?: boolean;
  children: ReactNode;
}) {
  const [card] = useState(() => (tapped?.productId === productId ? tapped.src : undefined));
  return (
    <ViewTransition name={morphName(productId)} share={MORPH_CLASS} default="none">
      {/* Rounded itself on desktop, so the morph's snapshot keeps the gallery's corners. */}
      <div className="absolute inset-0 isolate overflow-hidden lg:rounded-3xl">
        {children}
        {/* Decoded at once, or the box grows empty meanwhile. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- the very file the card shows, not another size of it */}
        {card && isFirst ? <img src={card} alt="" decoding="sync" className="absolute inset-0 -z-1 size-full object-cover" /> : null}
      </div>
    </ViewTransition>
  );
}
