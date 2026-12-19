import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { isLocale, locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { SessionSync } from '@/features/session/session-sync';
import { ToastHost } from '@/features/toast/toast-host';
import { AuthPopup } from '@/features/auth/auth-popup';
import { AuthOpener } from '@/features/auth/auth-opener';
import { ComparisonTray } from '@/components/commerce/comparison-tray';
import { MiniCart } from '@/components/commerce/mini-cart';
import { SiteShell } from '@/components/layout/site-shell';
import { catalog } from '@/lib/api/resources/catalog';

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children, params,
}: {
  children: React.ReactNode; params: Promise<{ locale: string }>;
}) {
  const { locale: param } = await params;
  if (!isLocale(param)) notFound();
  const locale: Locale = param;
  const dict = getDictionary(locale);
  return (
    <>
      <SessionSync />
      <SiteShell
        locale={locale}
        dict={dict}
        menu={await catalog.getProductMenu()}
        overlays={
          <>
            <ComparisonTray locale={locale} dict={dict} />
            <MiniCart locale={locale} dict={dict} accessories={await catalog.listAccessories()} />
          </>
        }
      >
        {children}
      </SiteShell>
      {/* Outside the shell, so the pop-up and a toast show on Home too (spec #343). */}
      <AuthPopup locale={locale} dict={dict.auth} shared={{ accountMenu: dict.accountMenu, tiers: dict.tiers, voucherTicket: dict.voucherTicket }} closeLabel={dict.common.close} />
      {/* Reads the query, so it needs its own boundary to keep pages static. */}
      <Suspense>
        <AuthOpener />
      </Suspense>
      <ToastHost closeLabel={dict.common.close} />
    </>
  );
}
