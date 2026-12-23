'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { ProductMenu } from '@/lib/api/schemas/catalog';
import { getNavItems, type NavItem } from './nav-items';
import { FacetBrowser } from './facet-browser';
import {
  NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink,
  NavigationMenuList, NavigationMenuTrigger,
} from '@/components/ui/navigation-menu';

/**
 * The five items as the header frame draws them (Figma 1094:5676): Body 18, 48px apart, no
 * box. Every item reserves the underline's 1px whether or not it is current, so the row does
 * not shift as you navigate. The underline is drawn from `aria-current` itself, so what is
 * seen and what is announced cannot disagree.
 */
const ITEM_CLASS =
  'inline-flex h-auto items-center rounded-none border-b border-transparent p-0 py-1 text-body-18 text-foreground outline-none hover:bg-transparent focus:bg-transparent focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-transparent data-popup-open:hover:bg-transparent [&[aria-current]]:border-foreground [&>svg]:hidden';

/**
 * Which item is current where (spec #326): an item owns the paths under its own links, read
 * from the menu definition, plus the ones below. About is marked nowhere, its own page
 * included, because no such state is drawn.
 */
const MORE_ROOTS: Record<string, string[]> = { products: ['collection', 'product'] };
const UNMARKED = 'about';

function currentSection(items: NavItem[], pathname: string, locale: Locale): string | undefined {
  const prefix = `/${locale}/`;
  const path = pathname.slice(prefix.length);
  return items.find((item) => {
    if (item.id === UNMARKED) return false;
    const hrefs = item.kind === 'group' ? item.items.map((link) => link.href) : [item.href];
    const roots = [...hrefs.map((href) => href.slice(prefix.length)), ...(MORE_ROOTS[item.id] ?? [])];
    return roots.some((root) => path === root || path.startsWith(`${root}/`));
  })?.id;
}

/**
 * Where the panel opens: flush under the header, which sits 21.5px below the items. The 80px row
 * centres a 37px item (28 line + 8 padding + 1 underline), so (80 - 37) / 2 = 21.5 (Figma 1094:5676:
 * row at y 21.5; panel 1095:10791 at y 80). Sản phẩm's panel is drawn starting 78px left of the
 * item, Tra cứu's 74px (1408:94451).
 */
const SIDE_OFFSET = 21.5;
const PANEL_ALIGN = {
  products: { align: 'start', alignOffset: -78 },
  lookup: { align: 'start', alignOffset: -74 },
} as const;

export function MegaNav({ locale, dict, menu }: { locale: Locale; dict: Dictionary; menu: ProductMenu }) {
  const items = getNavItems(dict, locale);
  // Null outside the app router (a story without `appDirectory`), where nothing is current.
  const pathname = usePathname() ?? '';
  const current = currentSection(items, pathname, locale);
  // Controlled so that focusing Sản phẩm can open its panel, as hovering and clicking do.
  const [open, setOpenValue] = useState<string | null>(null);
  // The panel last opened keeps its placement while it fades out, so a closing panel never moves.
  const [placed, setPlaced] = useState<string | null>(null);
  const setOpen = (id: string | null) => {
    setOpenValue(id);
    if (id) setPlaced(id);
  };
  // A press focuses before it clicks, and the click already toggles the panel.
  const pressing = useRef(false);

  /**
   * Opens a panel when focus arrives from elsewhere. Not on a press (the click opens it), and
   * not when Escape hands focus back from inside the panel it has just closed.
   */
  const openOnFocus = (id: string) => (event: React.FocusEvent) => {
    const from = event.relatedTarget;
    const fromPanel = from instanceof Element && from.closest('[data-slot="navigation-menu-content"]');
    if (!pressing.current && !fromPanel) setOpen(id);
    pressing.current = false;
  };

  /**
   * `"page"` on the section's own page, `"true"` anywhere else inside it: the item is then the
   * section containing the page rather than the page. Either way the mark is announced, not
   * only drawn.
   */
  const ariaCurrent = (item: NavItem) =>
    item.id !== current ? undefined : 'href' in item && item.href === pathname ? 'page' : 'true';

  // Radix labelled this landmark "Main" by default and the explicit name overrode it;
  // Base UI gives it no name at all, so the same line is now the only thing naming it.
  return (
    <NavigationMenu
      aria-label={dict.common.mainNav}
      className="hidden lg:flex"
      value={open}
      onValueChange={setOpen}
      {...(placed === 'lookup' ? PANEL_ALIGN.lookup : PANEL_ALIGN.products)}
      sideOffset={SIDE_OFFSET}
    >
      <NavigationMenuList className="gap-12">
        {items.map((item) => (
          <NavigationMenuItem key={item.id} value={item.id}>
            {item.kind === 'facets' ? (
              <>
                {/* A link to Products Home that is also the panel's trigger: hover, focus or
                    click opens the panel, and following it lands on Products Home. */}
                <NavigationMenuTrigger
                  nativeButton={false}
                  render={<Link href={item.href} role="link" />}
                  aria-current={ariaCurrent(item)}
                  onPointerDown={() => { pressing.current = true; }}
                  onClick={() => { pressing.current = false; }}
                  onFocus={openOnFocus(item.id)}
                  className={ITEM_CLASS}
                >
                  {item.label}
                </NavigationMenuTrigger>
                <NavigationMenuContent className="p-4">
                  <FacetBrowser locale={locale} dict={dict} menu={menu} seeAllHref={item.href} />
                </NavigationMenuContent>
              </>
            ) : item.kind === 'group' ? (
              <>
                {/* Tra cứu goes nowhere itself; it is a button that offers the two lookups. */}
                <NavigationMenuTrigger aria-current={ariaCurrent(item)} className={ITEM_CLASS}>
                  {item.label}
                </NavigationMenuTrigger>
                <NavigationMenuContent className="p-4">
                  <ul className="flex w-[200px] flex-col gap-4">
                    {item.items.map((child) => (
                      <li key={child.id}>
                        <NavigationMenuLink
                          className="rounded-none p-0 text-body-16 hover:bg-transparent focus:bg-transparent"
                          render={
                            <Link href={child.href} aria-current={pathname === child.href ? 'page' : undefined} />
                          }
                        >
                          {child.label}
                        </NavigationMenuLink>
                      </li>
                    ))}
                  </ul>
                </NavigationMenuContent>
              </>
            ) : (
              <NavigationMenuLink
                className={ITEM_CLASS}
                render={<Link href={item.href} aria-current={ariaCurrent(item)} />}
              >
                {item.label}
              </NavigationMenuLink>
            )}
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  );
}
