import type { Metadata } from 'next';
import { notFound, unstable_rethrow } from 'next/navigation';
import { defaultLocale, isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary, type Dictionary } from '@/lib/i18n/dictionaries';

/** The languages search engines may list. English stays out until its text has been read (spec #526); adding it here is that change. */
const LISTED_LOCALES: readonly Locale[] = ['vi'];

const UNLISTED = { robots: { index: false, follow: false } } satisfies Metadata;

/** What the root layout says for every page of a language: the title's shape, the description, and the mark on a language that is not listed. */
export function siteMetadata(locale: Locale): Metadata {
  const { site } = getDictionary(locale);
  return {
    title: { template: '%s | Vivimoon', default: site.title },
    description: site.description,
    ...(LISTED_LOCALES.includes(locale) ? {} : UNLISTED),
  };
}

type PageFacts = {
  locale: Locale;
  /** The page's address without the language and without a query, e.g. `/articles`. */
  path: string;
  /** The page's own name; the root layout adds " | Vivimoon". Only Home leaves it out, and shows the site's title. */
  title?: string;
  /** Whether search engines may list the page in a language that is listed: `false` for a private page, and for search results. */
  listed: boolean;
};

/**
 * A page's head facts, the only place a page's title and robots mark are written (spec #526). `locale` and `path` are the
 * address its canonical link is built from (#528).
 */
export function pageMetadata({ title, listed }: PageFacts): Metadata {
  return { ...(title ? { title } : {}), ...(listed ? {} : UNLISTED) };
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
