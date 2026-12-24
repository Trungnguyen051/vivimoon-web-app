import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { ProductMenu } from '@/lib/api/schemas/catalog';
import type { SearchOpening } from '@/lib/api/schemas/search';
import { AnnouncementBar } from './announcement-bar';
import { Header } from './header';
import { Footer } from './footer';
import { SiteChrome } from './site-chrome';
import { BoundaryStringsProvider } from './boundary-strings';

/**
 * The Site Shell around every page under the locale segment: the bar, the header, the page and
 * the footer. The locale layout and the Shell/Site shell stories both render this, so the stories
 * show the shell the site mounts. Home shows the page and the footer only (ADR-0034).
 * Not for a page to mount itself: the locale layout already wraps every page in it.
 *
 * @summary The bar, header, page and footer around every page under the locale segment.
 */
export function SiteShell({
  locale, dict, menu, opening, children,
}: {
  locale: Locale;
  dict: Dictionary;
  /** The catalog's product-menu read, read on the server by the locale layout and handed to the header's two menus. */
  menu: ProductMenu;
  /** Search's opening-content read, read beside the menu: the header's search panel is filled the moment it opens. */
  opening: SearchOpening;
  children?: React.ReactNode;
}) {
  return (
    <>
      <SiteChrome>
        <AnnouncementBar claims={dict.announcement} />
        <Header locale={locale} dict={dict} menu={menu} opening={opening} />
      </SiteChrome>
      {/* Width and padding belong to the page, not here — see ADR-0013. Pages opt in via PageContainer. */}
      {/* Only the strings `not-found` and `error` print, so the dictionaries stay off the client. */}
      <BoundaryStringsProvider value={{ locale, notFound: dict.notFound, errorPage: dict.errorPage }}>
        {/* The quiz's thrown card (#574) flies past the screen's edge without a sideways scroll. Only then: a clip that stayed would hide a page too wide from the sweep. */}
        <main className="has-data-thrown:overflow-x-clip">{children}</main>
      </BoundaryStringsProvider>
      {/* No gap here: the room above the footer is each page's own bottom padding, as every frame draws it (#576). */}
      <Footer locale={locale} dict={dict} />
    </>
  );
}
