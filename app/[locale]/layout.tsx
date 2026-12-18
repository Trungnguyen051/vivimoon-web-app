import { notFound } from 'next/navigation';
import { isLocale, locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { AnnouncementBar } from '@/components/layout/announcement-bar';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { SessionSync } from '@/features/session/session-sync';
import { WelcomeDialog } from '@/features/session/welcome-dialog';
import { ComparisonTray } from '@/components/commerce/comparison-tray';
import { BoundaryStringsProvider } from '@/components/layout/boundary-strings';
import { MiniCart } from '@/components/commerce/mini-cart';
import { SiteChrome } from '@/components/layout/site-chrome';
import { catalog } from '@/lib/api/resources/catalog';

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children, params,
}: {
  children: React.ReactNode; params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale as Locale);
  return (
    <>
      <SessionSync />
      {/* Home shows the page and the footer only (ADR-0034). */}
      <SiteChrome>
        <WelcomeDialog dict={dict.welcome} />
        <AnnouncementBar claims={dict.announcement} />
        <Header locale={locale as Locale} dict={dict} />
      </SiteChrome>
      {/* Width and padding belong to the page, not here — see ADR-0013. Pages opt in via PageContainer. */}
      {/* Only the strings `not-found` and `error` print, so the dictionaries stay off the client. */}
      <BoundaryStringsProvider value={{ locale: locale as Locale, notFound: dict.notFound, errorPage: dict.errorPage }}>
        <main>{children}</main>
      </BoundaryStringsProvider>
      {/* The gap above the footer; Home's frames draw the footer straight under the panels. An empty div's margin collapses like the footer's own did. */}
      <SiteChrome>
        <div aria-hidden data-footer-gap className="mt-24" />
      </SiteChrome>
      <Footer locale={locale as Locale} dict={dict} />
      <SiteChrome>
        <ComparisonTray locale={locale as Locale} dict={dict} />
        <MiniCart locale={locale as Locale} dict={dict} accessories={await catalog.listAccessories()} />
      </SiteChrome>
    </>
  );
}
