import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { shipping } from '@/lib/api/resources/shipping';
import { CheckoutView } from './checkout-view';
import { PageTransition } from '@/components/layout/page-transition';
import { fixedPageMetadata } from '@/lib/seo/page-metadata';

export const generateMetadata = fixedPageMetadata({ path: '/checkout', listed: false, title: (dict) => dict.checkout.title });

/** Server shell: the dictionary is read here, so only this locale's strings reach the client. */
export default async function CheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  // Read-only data, so the page reads the module directly (ADR-0002): the options exist before any address is typed.
  const shippingOptions = await shipping.options(locale);
  return (
    <PageTransition>
      <CheckoutView locale={locale} dict={getDictionary(locale)} shippingOptions={shippingOptions} />
    </PageTransition>
  );
}
