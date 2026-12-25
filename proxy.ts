import { NextRequest, NextResponse } from 'next/server';
import { locales, defaultLocale, homePath } from '@/lib/i18n/config';
import { productListPath } from '@/lib/products/listing-url';
import { readSearch, searchHref } from '@/lib/search/search-url';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const locale = locales.find((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`));
  if (!locale) {
    const url = request.nextUrl.clone();
    // The bare domain goes straight to Home rather than through `/{locale}` and a second hop.
    url.pathname = pathname === '/' ? homePath(defaultLocale) : `/${defaultLocale}${pathname}`;
    return NextResponse.redirect(url);
  }

  const rest = pathname.slice(`/${locale}`.length);

  // `/{locale}` has no page of its own: Home is the front door (ADR-0033).
  if (rest === '') {
    const url = request.nextUrl.clone();
    url.pathname = homePath(locale);
    return NextResponse.redirect(url);
  }

  const words = readSearch({ q: request.nextUrl.searchParams.get('q') ?? undefined });
  // An old Search link: its words are looked up on the results page, its filters dropped (ADR 0031). Forwarded here, because the
  // Listing's loading screen has answered 200 before the page could.
  if (words && /^\/collection\/[^/]+$/.test(rest)) return NextResponse.redirect(new URL(searchHref(locale, words.q, 'lens'), request.url));

  // A Search without words opens the product list, here for the same reason.
  if (!words && rest === '/search') return NextResponse.redirect(new URL(productListPath(locale), request.url));

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next|images|favicon.ico|.*\\..*).*)'],
};
