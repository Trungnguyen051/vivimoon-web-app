'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Menu01 } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { getNavItems } from './nav-items';
import { LENS_FACETS, facetHref, facetValueHref } from '@/lib/products/lens-facets';
import { Swatches, valueLabel } from './facet-value';
import { LocaleSwitcher } from './locale-switcher';
import { SearchBox } from './search-box';
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

const ROW_CLASS = 'flex min-h-11 items-center rounded-md px-2 text-base font-medium';

export function MobileNav({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const items = getNavItems(dict, locale);
  // Controlled, so a link followed from the Search panel can close the menu like any other row does.
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label={dict.common.menu}
        className="flex size-10 items-center justify-center rounded-full transition-colors duration-fast ease-out hover:bg-muted lg:hidden"
      >
        <Menu01 className="size-6" />
      </SheetTrigger>
      <SheetContent side="left" closeLabel={dict.common.close} className="w-80 max-w-[85vw]">
        <SheetHeader className="border-b">
          <SheetTitle>Vivimoon</SheetTitle>
        </SheetHeader>

        <div className="px-4">
          {/* The same Search as the header's (#260); following a link from it closes the menu. */}
          <SearchBox locale={locale} dict={dict} onNavigate={() => setOpen(false)} />
        </div>

        {/* The same five items as the desktop nav, from the same source — only the
            disclosure differs: an accordion here, a dropdown there.

            This scrolls because a facet section can make the drawer taller than the
            screen: Màu sắc and Đường kính carry five values each, which is ~220px on
            top of a drawer that already fills most of a small phone. The popup is
            `h-full` and the dialog locks body scroll, so without a scroll region here
            the rows below Sản phẩm — and the locale switcher — simply cannot be
            reached. `min-h-0` is the half that is easy to miss: a flex child will not
            shrink below its content without it, so `overflow-y-auto` alone does
            nothing. Four fixed rows never had this problem. */}
        <nav className="flex min-h-0 flex-1 flex-col overflow-y-auto px-2">
          {items.map((item) =>
            /* Sản phẩm is a row that opens the four Lens Facets, each an expandable section
               carrying its own values (the same data the desktop panel reads), then
               "Xem tất cả" to the whole product list. No hover on touch: expanding is the
               whole interaction (#113). */
            item.kind === 'facets' ? (
              <Accordion key={item.id}>
                <AccordionItem value={item.id} className="border-b-0">
                  <AccordionTrigger className={`${ROW_CLASS} hover:bg-muted hover:no-underline`}>
                    {item.label}
                  </AccordionTrigger>
                  <AccordionContent className="pb-0 pl-4">
                    <Accordion>
                      {LENS_FACETS.map((facet) => (
                        <AccordionItem key={facet.id} value={facet.id} className="border-b-0">
                          <AccordionTrigger className={`${ROW_CLASS} hover:bg-muted hover:no-underline`}>
                            {dict.nav.facets[facet.id]}
                          </AccordionTrigger>
                          <AccordionContent className="pb-0">
                            {facet.values.map((value) => (
                              <SheetClose
                                key={value.id}
                                render={
                                  <Link
                                    href={facetValueHref(value, locale)}
                                    className={`${ROW_CLASS} gap-2 pl-6 font-normal hover:bg-muted`}
                                  />
                                }
                              >
                                {valueLabel(value, dict)}
                                {/* Smaller than the desktop panel's: a drawer row is tighter
                                    and indented, so the label keeps the width it needs. A
                                    family carries three shades, Không màu one. */}
                                {value.kind === 'colour' ? <Swatches value={value} className="size-4" /> : null}
                              </SheetClose>
                            ))}
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                    <SheetClose
                      render={<Link href={facetHref(locale)} className={`${ROW_CLASS} hover:bg-muted`} />}
                    >
                      {dict.nav.seeAll}
                    </SheetClose>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            ) : item.kind === 'group' ? (
              <Accordion key={item.id}>
                <AccordionItem value={item.id} className="border-b-0">
                  <AccordionTrigger className={`${ROW_CLASS} hover:bg-muted hover:no-underline`}>
                    {item.label}
                  </AccordionTrigger>
                  <AccordionContent className="pb-0">
                    {item.items.map((child) => (
                      <SheetClose
                        key={child.id}
                        render={
                          <Link href={child.href} className={`${ROW_CLASS} pl-6 font-normal hover:bg-muted`} />
                        }
                      >
                        {child.label}
                      </SheetClose>
                    ))}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            ) : (
              <SheetClose
                key={item.id}
                render={<Link href={item.href} className={`${ROW_CLASS} hover:bg-muted`} />}
              >
                {item.label}
              </SheetClose>
            ),
          )}
        </nav>

        <div className="mt-auto border-t p-4">
          <LocaleSwitcher currentLocale={locale} label={dict.common.language} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
