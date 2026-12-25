import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import { FadeImage } from '@/components/layout/fade-image';
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { readCollection } from '@/lib/products/read-collection';

/**
 * What stands above the loading screen. An unknown Listing is still answered 404: the loading screen's first byte fixes the
 * answer at 200 (spec #585). The banner, a first visit's largest paint, is in the first HTML: behind the outline React would
 * show it 300 ms after the first paint at the earliest (#587).
 */
export default async function ListingLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const collection = await readCollection(slug);
  if (!collection) notFound();
  const dict = getDictionary(locale);
  const title = collection.title[locale];
  return (
    <>
      <PageTransition>
        <PageContainer className="pt-3 pb-0 md:pb-0 lg:pt-4">
          <Breadcrumb aria-label={dict.common.breadcrumb}>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href={`/${locale}/products`} />}>{dict.nav.products}</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem><BreadcrumbPage>{title}</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          {/* The banner draws the title; the heading names the Collection for assistive technology. */}
          <h1 className="sr-only">{title}</h1>
          {/* Grey until the picture is there, as the outline below it. */}
          <div className="relative mt-3 mb-4 aspect-[2721/497] overflow-hidden rounded-xl bg-neutral-5 lg:mt-10 lg:mb-10 lg:rounded-[40px]">
            <FadeImage src={collection.bannerImage} alt="" fill priority sizes="(min-width: 1024px) 1360px, 100vw" className="object-cover" />
          </div>
        </PageContainer>
      </PageTransition>
      {children}
    </>
  );
}
