'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShoppingCart01, User01 } from '@untitledui/icons';
import { homePath, type Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fillCount } from '@/lib/i18n/fill';
import type { ProductMenu } from '@/lib/api/schemas/catalog';
import type { SearchOpening } from '@/lib/api/schemas/search';
import { Logo } from './logo';
import { MegaNav } from './mega-nav';
import { MobileNav } from './mobile-nav';
import { SearchPanel } from './search-panel';
import { useCart } from '@/features/cart/use-cart';
import { CART_BADGE_HANDLE, CART_ICON_HANDLE, useCartBadgeHold } from '@/features/cart/fly-to-cart';
import { useSessionStore } from '@/features/session/session-store';
import { openAuth } from '@/features/auth/auth-store';
import { AccountMenu } from '@/features/account-menu/account-menu';
import { cn } from '@/lib/utils/cn';


/**
 * A 24px glyph in a 40px target. The groups' gaps and negative margins put the glyphs where
 * the frames draw them: 16px apart on mobile, 24px on desktop, flush with the row's padding.
 */
const ACTION_CLASS =
  'relative flex size-10 items-center justify-center rounded-full text-foreground transition-colors duration-fast ease-out hover:bg-muted';

/**
 * @summary The site header, rendered once by `SiteShell`; never mount a second one (Home has none, by design).
 *
 * The header as each width draws it (Figma 1094:5676 desktop, 1157:42581 mobile). Desktop:
 * logo, menu row, search, account, cart. Mobile: menu and search, the logo centred, account
 * and cart. The logo is the one control drawn in a different place per width, so it is
 * rendered once per width (the other is `display: none`) and each width is read in its drawn
 * order. Everything else is one element, so the cart handle resolves to exactly one icon.
 * The magnifier and what it opens are `SearchPanel`; while that is open on desktop the magnifier is not drawn (`1334:32911`).
 * Named `site-header` so a page change leaves it still (`app/globals.css`, #338).
 * Rendered by `SiteShell`; the mobile menu is `MobileNav`, which `Header` already renders; do not mount it separately.
 *
 * @summary The site header with logo, menu row, search, account and cart, laid out per width.
 */
export function Header({ locale, dict, menu, opening }: {
  locale: Locale;
  dict: Dictionary;
  /** Sản phẩm's groups and values, the catalog's product-menu read; both menus draw them. */
  menu: ProductMenu;
  /** Search's opening-content read: what the search panel shows before anything is typed. */
  opening: SearchOpening;
}) {
  const { count: cartCount } = useCart();
  // While a picture is in the air the badge keeps its number; it changes as the picture lands (spec #384).
  const count = useCartBadgeHold((s) => s.held) ?? cartCount;
  const status = useSessionStore((s) => s.status);
  // Search opens above the mobile menu, and a Search from the results page changes no path: a new key closes the menu then.
  const [followed, setFollowed] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  // Signing out from inside the menu closes it for good, so the next sign-in does not bring it back.
  if (menuOpen && status === 'anonymous') setMenuOpen(false);
  // A page change (Back, a link) closes it, as it closes the mobile menu.
  const pathname = usePathname();
  const [menuPath, setMenuPath] = useState(pathname);
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setMenuOpen(false);
  }
  const header = useRef<HTMLElement>(null);

  // `data-site-header`: the toast stack starts under this element's bottom edge (`ToastHost`).
  // On a phone it is `--site-header-height` tall: the order history's tabs stick at that offset (app/globals.css).
  return (
    <header ref={header} data-site-header className="sticky top-0 z-40 border-b bg-background [view-transition-name:site-header] max-lg:h-(--site-header-height) lg:border-b-0">
      <div className="relative flex items-center px-2 py-2 lg:px-8 lg:py-4">
        <Link href={homePath(locale)} className="ml-2 hidden lg:block">
          <Logo className="h-12" priority />
        </Link>
        <MobileNav key={followed} locale={locale} dict={dict} menu={menu} />

        {/* `-mr-2` runs to the magnifier's glyph, not its 40px target: the frame centres the row between the glyphs. */}
        <div className="hidden lg:-mr-2 lg:flex lg:flex-1 lg:items-center lg:justify-center">
          <MegaNav locale={locale} dict={dict} menu={menu} />
        </div>
        <SearchPanel
          locale={locale}
          dict={dict}
          opening={opening}
          header={header}
          onNavigate={() => setFollowed((n) => n + 1)}
          triggerClassName={cn(ACTION_CLASS, 'lg:mr-2')}
        />
        <Link href={homePath(locale)} className="absolute left-1/2 -translate-x-1/2 lg:hidden">
          <Logo className="h-8" priority />
        </Link>
        {/* Signed out it opens the sign-in pop-up; signed in, the Account Menu; while the session
            is unknown, nothing (spec #343). */}
        <button
          type="button"
          aria-label={dict.account.title}
          onClick={() => {
            if (status === 'anonymous') openAuth('sign-in');
            else if (status === 'authenticated') setMenuOpen(true);
          }}
          className={cn(ACTION_CLASS, 'ml-auto lg:ml-0 lg:mr-2')}
        >
          <User01 className="size-6" />
        </button>
        <Link href={`/${locale}/cart`} aria-label={count ? fillCount(dict.cart.linkCount, count, locale) : dict.cart.title} data-handle={CART_ICON_HANDLE} className={ACTION_CLASS}>
          <ShoppingCart01 className="size-6" />
          {/* Mounted at zero, so its handle resolves before the first add. */}
          <span
            data-handle={CART_BADGE_HANDLE}
            hidden={count === 0}
            className="absolute top-0 left-[21px] flex min-h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-xs leading-4 text-white lg:-top-2.5 lg:left-[25px] lg:min-h-8 lg:min-w-8 lg:text-base lg:leading-6"
          >
            {count}
          </span>
        </Link>
      </div>
      <AccountMenu open={menuOpen && status === 'authenticated'} onOpenChange={setMenuOpen} locale={locale} dict={dict} />
    </header>
  );
}
