import { GoogleAnalytics } from '@next/third-parties/google';
import type { Locale } from '@/lib/i18n/config';
import { CartHydrator } from '@/features/cart/cart-hydrator';
import { utmAvo, mightyWings, beVietnamPro } from './fonts';
import './globals.css';

/**
 * The document every page is drawn in: its language, fonts, styles, the cart's hydration and analytics. The root layout is
 * under the language segment, so an address that never reaches a language has no layout: its 404 draws this itself.
 */
export function SiteDocument({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return (
    <html
      lang={locale}
      className={`${utmAvo.variable} ${mightyWings.variable} ${beVietnamPro.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <CartHydrator />
        {children}
        {process.env.NEXT_PUBLIC_GA_ID ? <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} /> : null}
      </body>
    </html>
  );
}
