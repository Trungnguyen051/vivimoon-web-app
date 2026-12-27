'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu01, XClose } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { getNavItems } from './nav-items';
import type { ProductMenu, ProductMenuGroup } from '@/lib/api/schemas/catalog';
import { Swatch, menuValueHref, menuValueId, swatchOf } from './facet-value';
import { Sheet, SheetClose, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';

/** A top-level row (Figma 1157:43408): Body 16 with a 24px chevron, a divider under each. */
const ROW = 'flex w-full items-center justify-between py-4 text-body-16 text-neutral-1';
const ROW_TRIGGER = cn(
  ROW,
  'rounded-none border-0 hover:no-underline **:data-[slot=accordion-trigger-icon]:size-6 **:data-[slot=accordion-trigger-icon]:text-neutral-1',
);
/** A row inside an open Sản phẩm or Tra cứu: Body 14, indented, a 20px chevron, gold while open (1121:66). */
const SUB_ROW = 'flex w-full items-center justify-between py-3 text-body-14 text-neutral-2';
const SUB_TRIGGER = cn(
  SUB_ROW,
  'rounded-none border-0 hover:no-underline aria-expanded:text-primary **:data-[slot=accordion-trigger-icon]:size-5 **:data-[slot=accordion-trigger-icon]:text-current',
);
/** The divider sits under an open panel, so the item carries it, not the trigger. */
const PANEL = 'pb-3 pl-6 [&_a]:no-underline';

/** As drawn: the colour and accessory lists set their rows 12px apart, expiry and diameter 24px (1121:66, 1157:43547, 1157:43827, 1157:43971). */
const VALUE_GAP: Record<ProductMenuGroup['id'], string> = { color: 'gap-3', expiry: 'gap-6', diameter: 'gap-6', accessories: 'gap-3' };

/**
 * The mobile menu (Figma "Menu/ Sản phẩm", 1157:44113): a full-screen panel under the top bar,
 * opened and closed by the menu icon, which shows an X while it is open. It slides in from the
 * left, the side its icon is on (designer answer 41). The same five items as
 * the desktop menu, from the same source; only the disclosure differs: an accordion here.
 * Sản phẩm's groups and values are the catalog's product-menu read, as the desktop panel's are.
 * It lives inside `Header`; for the desktop menu use the mega nav, not this panel.
 *
 * @summary The full-screen mobile menu with an accordion for Sản phẩm's facet groups.
 */
export function MobileNav({ locale, dict, menu }: { locale: Locale; dict: Dictionary; menu: ProductMenu }) {
  const items = getNavItems(dict, locale);
  const [open, setOpen] = useState(false);
  // Where the top bar ends when the menu opens; the page behind is locked, so it stays put.
  const [top, setTop] = useState(0);
  const iconRef = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);

  // A page change closes the menu, so a link the top bar keeps live (cart, account) leaves no menu over the new page.
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState(pathname);
  if (openPath !== pathname) {
    setOpenPath(pathname);
    setOpen(false);
  }

  function onOpenChange(next: boolean) {
    if (next) setTop(iconRef.current?.closest('header')?.getBoundingClientRect().bottom ?? 0);
    setOpen(next);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger
        ref={iconRef}
        aria-label={dict.common.menu}
        className="flex size-10 items-center justify-center rounded-full transition-colors duration-fast ease-out hover:bg-muted lg:hidden"
      >
        {open ? <XClose data-icon="close" className="size-6" /> : <Menu01 data-icon="menu" className="size-6" />}
      </SheetTrigger>
      {/* Under the header (z-40) rather than over it: the top bar stays live, and its search opens above the menu. */}
      <SheetContent
        side="left"
        showOverlay={false}
        showCloseButton={false}
        aria-label={dict.common.menu}
        style={{ top }}
        className="z-30 gap-0 data-[side=left]:h-auto data-[side=left]:w-full data-[side=left]:sm:max-w-none lg:hidden"
      >
        {/* The icon is outside the menu, so a screen reader cannot reach it while the menu is open. */}
        <SheetClose tabIndex={-1} className="sr-only">
          {dict.common.close}
        </SheetClose>

        {/* Scrolls when an open group makes the menu taller than the screen; `min-h-0` lets the flex child shrink so it can. */}
        <nav aria-label={dict.common.mainNav} className="min-h-0 flex-1 overflow-y-auto px-4 pt-2">
          {/* One root, so opening Sản phẩm closes Tra cứu and the other way round. */}
          <Accordion>
            {items.map((item) =>
              item.kind === 'facets' ? (
                <AccordionItem key={item.id} value={item.id} className="border-b">
                  <AccordionTrigger className={ROW_TRIGGER}>{item.label}</AccordionTrigger>
                  <AccordionContent className={PANEL}>
                    <Accordion>
                      {menu.groups.map((facet) => (
                        <AccordionItem key={facet.id} value={facet.id} className="not-last:border-b-0">
                          <AccordionTrigger className={SUB_TRIGGER}>{dict.nav.facets[facet.id]}</AccordionTrigger>
                          <AccordionContent className="pb-0 [&_a]:no-underline">
                            <div className={cn('flex flex-col rounded-xl bg-primary-1 p-3', VALUE_GAP[facet.id])}>
                              {facet.values.map((value) => {
                                const swatch = swatchOf(value);
                                return (
                                  <Link
                                    key={menuValueId(value)}
                                    href={menuValueHref(value, locale)}
                                    onClick={close}
                                    className="flex items-center justify-between text-body-14 text-neutral-1"
                                  >
                                    {value.label[locale]}
                                    {swatch ? <Swatch src={swatch} /> : null}
                                  </Link>
                                );
                              })}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                    <div className="py-3">
                      <Link href={item.href} onClick={close} className={cn(buttonVariants(), 'h-9 w-full text-white')}>
                        {dict.nav.seeAll}
                      </Link>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ) : item.kind === 'group' ? (
                <AccordionItem key={item.id} value={item.id} className="border-b">
                  <AccordionTrigger className={ROW_TRIGGER}>{item.label}</AccordionTrigger>
                  {/* No frame draws Tra cứu open; its two links take a group row's look. */}
                  <AccordionContent className={PANEL}>
                    {item.items.map((child) => (
                      <Link key={child.id} href={child.href} onClick={close} className={cn(SUB_ROW, 'text-neutral-1')}>
                        {child.label}
                      </Link>
                    ))}
                  </AccordionContent>
                </AccordionItem>
              ) : (
                <Link key={item.id} href={item.href} onClick={close} className={cn(ROW, 'border-b')}>
                  {item.label}
                </Link>
              ),
            )}
          </Accordion>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
