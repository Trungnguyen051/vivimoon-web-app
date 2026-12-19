import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { ProductMenu } from '@/lib/api/schemas/catalog';
import { AnnouncementBar } from './announcement-bar';
import { Header } from './header';
import { Footer } from './footer';
import { SiteChrome } from './site-chrome';
import { BoundaryStringsProvider } from './boundary-strings';

/**
 * The Site Shell around every page under the locale segment: the bar, the header, the page and
 * the footer. The locale layout and the Shell/Site shell stories both render this, so the stories
 * show the shell the site mounts. Home shows the page and the footer only (ADR-0034); `overlays`
 * (the pop-ups the layout loads) are left off there too.
 * Not for a page to mount itself: the locale layout already wraps every page in it.
 *
 * @summary The bar, header, page and footer around every page under the locale segment.
 */
export function SiteShell({
  locale, dict, menu, overlays, children,
}: {
  locale: Locale;
  dict: Dictionary;
  /** The catalog's product-menu read, read on the server by the locale layout and handed to the header's two menus. */
  menu: ProductMenu;
  /** Pop-ups the layout loads (welcome dialog, comparison tray, mini cart); not drawn on Home. */
  overlays?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <>
      <SiteChrome>
        <AnnouncementBar claims={dict.announcement} />
        <Header locale={locale} dict={dict} menu={menu} />
      </SiteChrome>
      {/* Width and padding belong to the page, not here — see ADR-0013. Pages opt in via PageContainer. */}
      {/* Only the strings `not-found` and `error` print, so the dictionaries stay off the client. */}
      <BoundaryStringsProvider value={{ locale, notFound: dict.notFound, errorPage: dict.errorPage }}>
        <main>{children}</main>
      </BoundaryStringsProvider>
      {/* The gap above the footer; Home's frames draw the footer straight under the panels. An empty div's margin collapses like the footer's own did. */}
      <SiteChrome>
        <div aria-hidden data-footer-gap className="mt-24" />
      </SiteChrome>
      <Footer locale={locale} dict={dict} />
      {overlays && <SiteChrome>{overlays}</SiteChrome>}
    </>
  );
}
