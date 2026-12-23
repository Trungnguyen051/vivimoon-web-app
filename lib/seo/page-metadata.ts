import type { Metadata } from 'next';
import { notFound, unstable_rethrow } from 'next/navigation';
import { defaultLocale, isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary, type Dictionary } from '@/lib/i18n/dictionaries';
import { siteUrl } from './site-url';

/** The languages search engines may list. English stays out until its text has been read (spec #526); adding it here is that change. */
const LISTED_LOCALES: readonly Locale[] = ['vi'];

const UNLISTED = { robots: { index: false, follow: false } } satisfies Metadata;

/** The one address of a page that may be listed in this language, without a query; none while `SITE_URL` is empty. */
export function canonicalUrl(locale: Locale, path: string): string | undefined {
  const site = siteUrl();
  return site && LISTED_LOCALES.includes(locale) ? `${site}/${locale}${path}` : undefined;
}

/**
 * What a shared link shows: the site's one picture, and the page's own address when it is given. Nothing while `SITE_URL`
 * is empty: Next would fill in `localhost`, which is also why the picture is in `public/` and is not an `opengraph-image` file.
 */
function sharing(path?: string): Metadata {
  const site = siteUrl();
  if (!site) return {};
  const picture = { url: `${site}/share.png`, width: 1200, height: 630, alt: 'Vivimoon' };
  // A page's `openGraph` replaces the root layout's whole, so both are written together.
  return { openGraph: { ...(path ? { url: `${site}${path}` } : {}), images: [picture] } };
}

/** What the root layout says for every page of a language: the title's shape, the description, the share picture, and the mark on a language that is not listed. */
export function siteMetadata(locale: Locale): Metadata {
  const { site } = getDictionary(locale);
  return {
    title: { template: '%s | Vivimoon', default: site.title },
    description: site.description,
    ...(LISTED_LOCALES.includes(locale) ? {} : UNLISTED),
    ...sharing(),
  };
}

type PageFacts = {
  locale: Locale;
  /** The page's address without the language, e.g. `/articles`. A listed page gives no query: it would end up in the canonical address. */
  path: string;
  /** The page's own name; the root layout adds " | Vivimoon". Only Home leaves it out, and shows the site's title. */
  title?: string;
  /** Whether search engines may list the page in a language that is listed: `false` for a private page, and for search results. */
  listed: boolean;
};

/** A page's head facts, the only place a page's title, robots mark and addresses are written (spec #526). */
export function pageMetadata({ locale, path, title, listed }: PageFacts): Metadata {
  const canonical = listed ? canonicalUrl(locale, path) : undefined;
  return {
    ...(title ? { title } : {}),
    ...(listed ? {} : UNLISTED),
    ...(canonical ? { alternates: { canonical } } : {}),
    ...sharing(`/${locale}${path}`),
  };
}

/**
 * `generateMetadata` for a page that reads a thing to name itself. When that read fails, the head is left to the root layout, so
 * the error page keeps the site's title: Next writes no title at all when this throws. "Not found" is Next's own signal and gets out.
 */
export function titleFromRead<Props>(generate: (props: Props) => Promise<Metadata>) {
  return async (props: Props): Promise<Metadata> => {
    try {
      return await generate(props);
    } catch (error) {
      unstable_rethrow(error);
      // The page may read something else and answer 200: then this line is the only trace.
      console.error('Page name read failed', error);
      return {};
    }
  };
}

/** The 404's title, in the address's language, or the default one when the address has none. Next adds `noindex` to every 404 itself. */
export function notFoundMetadata(locale: string): Metadata {
  return { title: getDictionary(isLocale(locale) ? locale : defaultLocale).notFound.title };
}

/** `generateMetadata` for a page with one address, named by a dictionary string. */
export function fixedPageMetadata({ title, ...facts }: Pick<PageFacts, 'path' | 'listed'> & { title?: (dict: Dictionary) => string }) {
  return async ({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> => {
    const { locale } = await params;
    if (!isLocale(locale)) notFound();
    return pageMetadata({ ...facts, locale, title: title?.(getDictionary(locale)) });
  };
}
