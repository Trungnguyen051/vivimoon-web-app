import { notFound, permanentRedirect } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';

/** The retired FAQ page's address: old links open the Support hub (ADR-0032), without their search or Topic. */
export default async function RetiredFaqPage({ params }: { params: Promise<{ locale: string }> }): Promise<never> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  // The empty `#` drops an old link's fragment: with none in the answer the browser keeps its own.
  permanentRedirect(`/${locale}/support#`);
}
