import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { readingMinutes } from '@/lib/editorial/reading-time';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { readGuide } from '@/lib/support/read-support';
import { formatPublishedDate } from '@/lib/utils/format';

/**
 * What stands above the Guide's loading screen: the breadcrumb, the title and the opening note; an unknown Guide is still answered 404
 * (#587).
 *
 * Reading time is counted off the body rather than authored beside it, so it cannot
 * drift from the text it describes — and the body here is every word a reader actually
 * reads: the opening note, each step's title and prose, and the closing note.
 */
export default async function GuideLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const guide = await readGuide(slug);
  if (!guide) notFound();
  const dict = getDictionary(locale);
  const copy = dict.support.guide;

  /* Every word of the document, in reading order. */
  const body = [
    ...guide.opening[locale],
    ...guide.steps.flatMap((step) => [step.title[locale], step.body[locale]]),
    ...guide.closing[locale],
  ];

  return (
    <>
      <PageTransition>
        <PageContainer className="pb-0 md:pb-0">
          <div className="flex flex-col gap-10 pt-12">
            <Breadcrumb aria-label={dict.common.breadcrumb}>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href={`/${locale}/support`} />}>{dict.nav.support}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>{guide.title[locale]}</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>

            <header className="flex max-w-3xl flex-col gap-3">
              <h1 className="font-heading text-3xl md:text-4xl">{guide.title[locale]}</h1>
              {/* Computed reading time, authored updated date. A Guide carries both dates
                  because instructions about someone's eyes going stale is a safety problem
                  an opinion piece about lens colour is not. */}
              <p className="text-sm text-muted-foreground">
                {fill(dict.articles.readingTime, { count: readingMinutes(body) })}
                {' · '}
                {copy.updatedOn} {formatPublishedDate(guide.updatedAt, locale)}
              </p>
            </header>

            <section className="flex max-w-3xl flex-col gap-3">
              <h2 className="font-heading text-xl">{copy.beforeYouStart}</h2>
              {guide.opening[locale].map((paragraph, i) => (
                <p key={i} className="text-muted-foreground">{paragraph}</p>
              ))}
            </section>
          </div>
        </PageContainer>
      </PageTransition>
      {children}
    </>
  );
}
