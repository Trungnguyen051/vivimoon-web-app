import { notFound, redirect } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';

// Account info is the landing page on every width; signed out, that address shows the empty frame with the pop-up (spec #343).
export default async function AccountIndexPage({ params }: { params: Promise<{ locale: string }> }): Promise<never> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  redirect(`/${locale}/account/profile`);
}
