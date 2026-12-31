import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { defaultLocale, isLocale, locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { SessionSync } from '@/features/session/session-sync';
import { ToastHost } from '@/features/toast/toast-host';
import { AuthPopup } from '@/features/auth/auth-popup';
import { AuthOpener } from '@/features/auth/auth-opener';
import { LinkCatcher } from '@/features/navigation/link-catcher';
import { ArrivalWatch } from '@/components/layout/arrive';
import { ConsentBar } from '@/components/layout/consent-bar';
import { SiteShell } from '@/components/layout/site-shell';
import { catalog } from '@/lib/api/resources/catalog';
import { search } from '@/lib/api/resources/search';
import { siteMetadata } from '@/lib/seo/page-metadata';
import { SiteDocument } from '../site-document';

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  // An address with no language is answered by the 404, which is written in the default one.
  return siteMetadata(isLocale(locale) ? locale : defaultLocale);
}

/** The root layout: under the language segment, so `<html lang>` follows the address (spec #526). */
export default async function LocaleLayout({
  children, params,
}: {
  children: React.ReactNode; params: Promise<{ locale: string }>;
}) {
  const { locale: param } = await params;
  if (!isLocale(param)) notFound();
  const locale: Locale = param;
  const dict = getDictionary(locale);
  const [menu, opening] = await Promise.all([
    catalog.getProductMenu(),
    // Every page draws this layout: a failed read costs the search panel its blocks, not the site. A page built meanwhile keeps
    // the empty panel until the next build, so the log says it.
    search.getOpeningContent(locale).catch((error) => {
      console.error('Search opening read failed', error);
      return { keywords: [], lenses: [] };
    }),
  ]);
  return (
    <SiteDocument locale={locale}>
      <ConsentBar locale={locale} dict={dict.consent} privacyLabel={dict.auth.legal.privacy} />
      <SessionSync />
      <ArrivalWatch />
      <LinkCatcher />
      {/* Outside the shell, so a toast shows on Home too (spec #343), and before it, so a page that toasts as it mounts is heard. */}
      <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
      <SiteShell locale={locale} dict={dict} menu={menu} opening={opening}>
        {children}
      </SiteShell>
      {/* Outside the shell, so the pop-up shows on Home too (spec #343). */}
      <AuthPopup locale={locale} dict={dict.auth} shared={{ accountMenu: dict.accountMenu, tiers: dict.tiers, voucherTicket: dict.voucherTicket }} closeLabel={dict.common.close} />
      {/* Reads the query, so it needs its own boundary to keep pages static. */}
      <Suspense>
        <AuthOpener />
      </Suspense>
    </SiteDocument>
  );
}
