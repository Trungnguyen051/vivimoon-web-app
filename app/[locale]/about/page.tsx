import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageTransition } from '@/components/layout/page-transition';
import { editorial } from '@/lib/api/resources/editorial';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { AboutView } from './about-view';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { title: getDictionary(locale).nav.about };
}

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
