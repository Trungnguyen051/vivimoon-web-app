'use client';
import { useState, type ReactNode } from 'react';
import type { Product } from '@/lib/types';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { AddToCart } from './add-to-cart';
import { MobileBody } from './quick-add';
import { GALLERY_PICTURE_HANDLE } from './lens-viewer';
import { useBuyBox, type BuyBoxState } from './use-buy-box';
import { useDesktop } from './use-desktop';

/**
 * The product page's buy box with what a phone adds to it (spec #384, 1129:4487, 1129:4497,
 * 1129:4827): one buy box state for the page and its "Chọn độ cận" sheet; on a phone the buttons
 * are the sticky bar, which opens the sheet once the power grid is scrolled past. After "Thêm vào
 * giỏ" the gallery's main picture (or the sheet's) flies to the cart.
 *
 * @summary The product page's buy box, bar and sheet; quick-add (`QuickAdd`) is the buy box of a card or a cart row.
 */
export function ProductBuyBox({ product, locale, dict, children }: {
  product: Product; locale: Locale; dict: Dictionary;
  /** What the phone's frame draws between the price and the unit switch: the Gift Box. */
  children?: ReactNode;
}) {
  const box = useBuyBox(product.powers);
  const [open, setOpen] = useState(false);
  const desktop = useDesktop();

  return (
    <>
      <AddToCart
        product={product}
        locale={locale}
        dict={dict}
        placement="page"
        box={box}
        flyFrom={() => document.querySelector(`[data-handle="${GALLERY_PICTURE_HANDLE}"] img`)}
        // Desktop has no bar: its buttons always act on the buy box beside them.
        offGrid={desktop ? undefined : () => setOpen(true)}
      >
        {children}
      </AddToCart>
      <PowerSheet open={open} onOpenChange={setOpen} product={product} locale={locale} dict={dict} box={box} />
    </>
  );
}

/**
 * The phone's "Chọn độ cận" sheet (1129:4497): the kit's Drawer with the lens's picture, name,
 * price and spec line, the buy box in its sheet placement and both buttons pinned; no "Chi tiết".
 *
 * @summary The product page's power sheet, opened by `ProductBuyBox`'s bar; a card's or cart row's sheet is `QuickAdd`.
 */
export function PowerSheet({ open, onOpenChange, product, locale, dict, box }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product; locale: Locale; dict: Dictionary;
  /** The page's buy box state, so a choice made here shows on the page and back. */
  box: BuyBoxState;
}) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent closeLabel={dict.common.close} className="max-h-[92dvh] [--drawer-x-top:24px]">
        <DrawerHeader className="pt-6 pb-3">
          <DrawerTitle className="text-body-16 text-neutral-2">{dict.pdp.chooseRx}</DrawerTitle>
        </DrawerHeader>
        <MobileBody product={product} locale={locale} dict={dict} onClose={() => onOpenChange(false)} sheet={box} />
      </DrawerContent>
    </Drawer>
  );
}
