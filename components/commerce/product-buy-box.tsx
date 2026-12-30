'use client';
import type { ReactNode } from 'react';
import type { Product } from '@/lib/types';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { AddToCart } from './add-to-cart';
import { galleryPictureInView } from './lens-viewer';

/**
 * The product page's buy box (spec #384, 1095:26210, 1129:4487, 1129:4827): after "Thêm vào giỏ" the
 * gallery's picture in view flies to the cart. The page renders on the server, which cannot pass that function itself.
 *
 * @summary The product page's buy box; quick-add (`QuickAdd`) is the buy box of a card or a cart row.
 */
export function ProductBuyBox({ product, locale, dict, children }: {
  product: Product; locale: Locale; dict: Dictionary;
  /** What the phone's frame draws between the price and the unit switch: the Gift Box. */
  children?: ReactNode;
}) {
  return (
    <AddToCart product={product} locale={locale} dict={dict} placement="page" flyFrom={galleryPictureInView}>
      {children}
    </AddToCart>
  );
}
