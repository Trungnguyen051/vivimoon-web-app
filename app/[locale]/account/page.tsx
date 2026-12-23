import { notFound, redirect } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { fixedPageMetadata } from '@/lib/seo/page-metadata';

// Signed out, the layout draws its frame without this page, so the answer is that frame with a 200 and not the redirect.
export const generateMetadata = fixedPageMetadata({ path: '/account', listed: false, title: (dict) => dict.account.title });

// Account info is the landing page on every width; signed out, that address shows the empty frame with the pop-up (spec #343).
export default async function AccountIndexPage({ params }: { params: Promise<{ locale: string }> }): Promise<never> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  redirect(`/${locale}/account/profile`);
}
