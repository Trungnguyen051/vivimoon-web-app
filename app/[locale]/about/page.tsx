import { notFound } from 'next/navigation';
import { PageTransition } from '@/components/layout/page-transition';
import { editorial } from '@/lib/api/resources/editorial';
import { isLocale } from '@/lib/i18n/config';
import { AboutView } from './about-view';
import { fixedPageMetadata } from '@/lib/seo/page-metadata';

type Props = { params: Promise<{ locale: string }> };

export const generateMetadata = fixedPageMetadata({ path: '/about', listed: true, title: (dict) => dict.nav.about });

/** The About page (GLOSSARY "About", spec #520): one read, drawn by one view. */
export default async function AboutPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <PageTransition>
      <AboutView about={await editorial.getAbout()} locale={locale} />
    </PageTransition>
  );
}
