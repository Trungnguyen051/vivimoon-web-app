'use client';
import { useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ShoppingBag01 } from '@untitledui/icons';
import type { Product } from '@/lib/types';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { buttonVariants } from '@/components/ui/button';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { AddToCart } from './add-to-cart';
import type { BuyBoxState } from './use-buy-box';
import { PriceTag } from './price-tag';
import { useDesktop } from './use-desktop';
import { cn } from '@/lib/utils/cn';
import { buyBoxSpecLine } from '@/lib/products/plp-card';

const ARROW_CLASS =
  'absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full bg-white/80 p-2 text-neutral-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50';

/**
 * "Thêm vào giỏ" on a product card or a cart row: quick-add, the kit's Dialog on desktop (Figma
 * 1095:20870, 1095:22102) and its Drawer on mobile (1127:1444, 1127:1969), titled "Thêm nhanh
 * vào giỏ" on both. Its body is the buy box (`AddToCart`); it closes after "Thêm vào giỏ", whose
 * picture flies to the header's cart, and after "Mua ngay" (spec #384, #526). No caller gets a variant of its own.
 *
 * @summary The one quick-add of every product card and cart row; on the product page use `AddToCart` itself.
 */
export function QuickAdd({
  product, locale, dict, onSelect, className, children,
}: {
  product: Product; locale: Locale; dict: Dictionary;
  /** The list's `select_item` report, sent as quick-add opens. */
  onSelect?: () => void;
  className?: string;
  /** The button's content in place of the bag and "Thêm vào giỏ": the product card draws its own. "Thêm vào giỏ" still names the button. */
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  // The server can't know the width; it renders the closed Dialog trigger, which is the same
  // button either way, so a phone only swaps the (still closed) root after hydration.
  const desktop = useDesktop();
  const trigger = (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`${dict.common.addToCart} ${product.name}`}
      className={cn(buttonVariants({ variant: 'outline' }), className)}
    />
  );
  const label = children ?? (
    <>
      <ShoppingBag01 className="size-4 md:size-5" aria-hidden />
      {dict.common.addToCart}
    </>
  );
  const close = () => setOpen(false);

  return desktop ? (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger}>{label}</DialogTrigger>
      {/* The kit's close button sits outside the top right corner, as drawn; the body scrolls, so it is not clipped. */}
      {/* Off while it fades out: the second click of a double-click would add or buy again. The phone's Drawer does this by itself. */}
      <DialogContent closeLabel={dict.common.close} className="data-closed:pointer-events-none gap-0 p-0 lg:max-w-[1000px] lg:gap-0 lg:p-0">
        <DesktopBody product={product} locale={locale} dict={dict} onClose={close} />
      </DialogContent>
    </Dialog>
  ) : (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger render={trigger}>{label}</DrawerTrigger>
      <DrawerContent closeLabel={dict.common.close} className="max-h-[92dvh]">
        <DrawerHeader>
          {/* "Thêm nhanh vào giỏ" on every state; the frames' "Xem nhanh sản phẩm" is not followed (spec #384, #315). */}
          <DrawerTitle className="text-body-18 text-neutral-1">{dict.quickAdd.title}</DrawerTitle>
        </DrawerHeader>
        <MobileBody product={product} locale={locale} dict={dict} onClose={close} />
      </DrawerContent>
    </Drawer>
  );
}

type BodyProps = { product: Product; locale: Locale; dict: Dictionary; onClose: () => void };

/** 1095:20870: the gallery on the left; the title, name with "Chi tiết", price, spec line and buy box on the right. */
function DesktopBody({ product, locale, dict, onClose }: BodyProps) {
  const [active, setActive] = useState(0);
  const picture = useRef<HTMLDivElement>(null);
  const { images } = product;
  const step = (by: number) => setActive((i) => (i + by + images.length) % images.length);

  return (
    <div className="flex max-h-[calc(100dvh-4rem)] gap-10 overflow-y-auto rounded-3xl p-8">
      <div className="flex w-[400px] shrink-0 flex-col gap-2">
        <div ref={picture} className="relative aspect-square overflow-hidden rounded-3xl bg-muted">
          {images[active] ? <Image src={images[active]} alt={product.name} fill sizes="400px" className="object-cover" /> : null}
          {images.length > 1 ? (
            <>
              <button type="button" aria-label={dict.common.previous} onClick={() => step(-1)} className={cn(ARROW_CLASS, 'left-2')}>
                <ChevronLeft aria-hidden className="size-6" />
              </button>
              <button type="button" aria-label={dict.common.next} onClick={() => step(1)} className={cn(ARROW_CLASS, 'right-2')}>
                <ChevronRight aria-hidden className="size-6" />
              </button>
            </>
          ) : null}
        </div>
        {images.length > 1 ? (
          <ToggleGroup aria-label={dict.common.image} value={[String(active)]} onValueChange={([i]) => setActive(Number(i))} className="gap-2 overflow-x-auto [scrollbar-width:none]">
            {images.map((src, i) => (
              <ToggleGroupItem
                key={src}
                value={String(i)}
                aria-label={`${dict.common.image} ${i + 1}`}
                className="relative size-[88px] shrink-0 overflow-hidden rounded-lg bg-muted aria-pressed:border aria-pressed:border-neutral-1"
              >
                <Image src={src} alt="" fill sizes="88px" className="object-cover" />
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <DialogTitle className="text-body-16 text-neutral-1 lg:text-body-16">{dict.quickAdd.title}</DialogTitle>
        {/* The price is drawn 4px up into the name's row, and the spec line 8px under the price (2520:67601). */}
        <div className="-mb-5 flex items-start justify-between gap-4">
          <p className="min-w-0 text-title-32 text-neutral-1">{product.name}</p>
          {/* `cn` drops the padding, height and text size of `lg` that `link` takes back. */}
          <Link href={`/${locale}/product/${product.slug}`} onClick={onClose} className={cn(buttonVariants({ variant: 'link', size: 'lg' }))}>
            {dict.collection.card.details}
            <ChevronRight aria-hidden />
          </Link>
        </div>
        <AddToCart
          product={product}
          locale={locale}
          dict={dict}
          placement="quickDesktop"
          flyFrom={() => picture.current?.querySelector('img') ?? null}
          onDone={onClose}
        >
          <p className="-mt-2 text-body-16 text-neutral-2">{buyBoxSpecLine(product, dict, locale)}</p>
        </AddToCart>
      </div>
    </div>
  );
}

/**
 * 1127:1444: a small picture beside the name, price, spec line and "Chi tiết"; then the buy box, its
 * buttons pinned. The product page's "Chọn độ cận" sheet (1129:4497) is the same body with the page's
 * shared choice and no "Chi tiết" (spec #384).
 *
 * @summary Mobile quick-add's body, and the "Chọn độ cận" sheet's with `box`; open it through `QuickAdd` or `ProductBuyBox`.
 */
export function MobileBody({ product, locale, dict, onClose, box }: BodyProps & {
  /** The product page's buy box state. With it this is that page's "Chọn độ cận" sheet; without it, quick-add. */
  box?: BuyBoxState;
}) {
  const picture = useRef<HTMLDivElement>(null);
  const variant = product.variants[0];
  return (
    <div className="flex min-h-0 flex-col gap-4 overflow-y-auto overscroll-contain px-4">
      <div className="flex items-start gap-3">
        <div ref={picture} className="relative size-[88px] shrink-0 overflow-hidden rounded-xl bg-muted">
          {product.images[0] ? <Image src={product.images[0]} alt="" fill sizes="88px" className="object-cover" /> : null}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-body-18 text-neutral-1">{product.name}</p>
          <div className="flex items-end gap-1">
            <PriceTag price={variant.price} currency={variant.currency} locale={locale} weight="regular" className="text-body-18 text-primary-4" />
            {product.requiresRx ? <span className="text-body-12 text-neutral-3">{dict.pdp.perUnit.single}</span> : null}
          </div>
          <p className="text-body-12 text-neutral-3">{buyBoxSpecLine(product, dict, locale)}</p>
          {box ? null : <Link href={`/${locale}/product/${product.slug}`} onClick={onClose} className="flex items-center gap-1 self-start text-body-14 text-blue">
            {dict.collection.card.details}
            <ChevronRight aria-hidden className="size-6" />
          </Link>}
        </div>
      </div>
      <AddToCart
        product={product}
        locale={locale}
        dict={dict}
        placement={box ? 'sheet' : 'quickMobile'}
        box={box}
        flyFrom={() => picture.current?.querySelector('img') ?? null}
        onDone={onClose}
      />
    </div>
  );
}
