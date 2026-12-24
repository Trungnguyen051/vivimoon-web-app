import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { catalog } from '@/lib/api/resources/catalog';
import { SearchLg } from '@untitledui/icons';
import { PageNumbers } from '@/components/commerce/page-numbers';
import { ProductGrid } from '@/components/commerce/product-grid';
import { collectionListId } from '@/lib/analytics/list-id';
import {
  ActiveFilters, CollectionFilters, CollectionFiltersSheet, DefaultRxAutoApply, PagePowerBox,
} from '@/components/commerce/collection-filters';
import { LISTING_GRID_CLASS, ListingFrame, ListingSort, ListingViews } from '@/components/commerce/listing-frame';
import { Arrive, FadeImage as Image } from '@/components/prototype/arrival';
import { ListingQuizCard } from '@/components/commerce/quiz-card';
import { SESSION_COOKIE } from '@/lib/auth/session-cookie';
import { listingSize, readListingMarks } from '@/lib/products/listing-marks';
import { cardImage } from '@/lib/products/plp-card';
import { clearFilters, listingHref, readListing, setPage } from '@/lib/products/listing-url';
import { readSearch, searchHref } from '@/lib/search/search-url';
import { discovery } from '@/lib/api/resources/discovery';
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import Link from 'next/link';
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import { pageMetadata, titleFromRead } from '@/lib/seo/page-metadata';

export const generateMetadata = titleFromRead(async ({ params }: { params: Promise<{ locale: string; slug: string }> }) => {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const collection = await catalog.getCollection(slug);
  if (!collection) notFound();
  return pageMetadata({ locale, path: `/collection/${slug}`, title: collection.title[locale], listed: true });
});

export default async function CollectionPage({
  params, searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale, slug } = await params;
  const sp = await searchParams;
  if (!isLocale(locale)) notFound();
  const l = locale as Locale;
  const dict = getDictionary(l);
  // An old Search link: its words are looked up on the results page, its filters dropped (ADR 0031).
  const asked = readSearch(sp);
  if (asked) redirect(searchHref(l, asked.q, 'lens'));

  const listing = readListing(sp);
  const { query, view, isFiltered } = listing;
  const jar = await cookies();
  const marks = readListingMarks(jar);
  // Last, so a `size` typed into the address asks for nothing.
  const answer = await catalog.getListing({ ...query, size: listingSize(marks) }, slug);
  if (!answer) notFound();
  const quiz = await discovery.getQuizDefinition();
  const { collection, products, total, page, pageSize, groups, powers } = answer;

  // Every card shows the chosen view's picture, which comes with the lens.
  const images = Object.fromEntries(products.map((p) => [p.id, cardImage(p, view)]));
  const title = collection.title[l];

  const unfilteredHref = `/${l}/collection/${slug}`;

  return (
    <PageTransition>
      <Arrive>
      {/* `scroll-mt-32`: a page number lands at the top, clear of the promo bar and the header. */}
      <PageContainer className="scroll-mt-32 pt-3 lg:pt-4 lg:pb-20">
        <Breadcrumb data-arrive aria-label={dict.common.breadcrumb}>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href={`/${l}/products`} />}>{dict.nav.products}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>{title}</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
        {/* The banner draws the title; the heading names the Collection for assistive technology. */}
        <h1 className="sr-only">{title}</h1>
        <div className="relative mt-3 mb-4 aspect-[2721/497] overflow-hidden rounded-xl lg:mt-10 lg:mb-10 lg:rounded-[40px]">
          <Image src={collection.bannerImage} alt="" fill priority sizes="(min-width: 1024px) 1360px, 100vw" className="object-cover" />
        </div>
        <ListingFrame
          dict={dict}
          marks={marks}
          page={page}
          pageSize={pageSize}
          filters={<CollectionFilters dict={dict} locale={l} groups={groups} powers={powers} />}
          chips={<ActiveFilters dict={dict} locale={l} groups={groups} />}
        >
          <DefaultRxAutoApply />
          {/* Above the toolbar on a phone (1253:56250); on desktop the box is pinned in the column. */}
          <PagePowerBox dict={dict} powers={powers} />
          {/* One toolbar for both widths, ordered per frame: mobile reads "Bộ lọc" and the sort, then the views
              (1253:43386); desktop the views and the sort (1098:70952). The chips sit on the toggle's row on
              desktop and inside the sheet on a phone (1253:51651). */}
          <div data-arrive className="mb-6 flex flex-wrap items-center justify-between gap-y-6 lg:mb-10 lg:gap-y-4">
            <div className="order-1 lg:hidden"><CollectionFiltersSheet dict={dict} locale={l} groups={groups} powers={powers} /></div>
            <ListingSort dict={dict} className="order-2" />
            <ListingViews dict={dict} className="order-3 lg:order-1" />
          </div>
          {products.length === 0 ? (
            <Empty className="rounded-xl border py-16">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchLg />
                </EmptyMedia>
                <EmptyTitle>{dict.collection.noResults}</EmptyTitle>
              </EmptyHeader>
              {/* A real control, not an instruction (#43): "Xoá lọc" clears the filters and keeps the rest. */}
              {isFiltered ? (
                <EmptyContent>
                  <Link href={listingHref(unfilteredHref, clearFilters(listing.params))} className={cn(buttonVariants({ variant: 'outline' }))}>
                    {dict.filters.clearFilters}
                  </Link>
                </EmptyContent>
              ) : null}
            </Empty>
          ) : (
            <ProductGrid
              products={products}
              locale={l}
              dict={dict}
              listId={collectionListId(collection.slug, query, groups)}
              images={images}
              fourth={marks.quizClosed ? null : <ListingQuizCard questions={quiz.questions} locale={l} labels={dict.quiz} member={jar.has(SESSION_COOKIE)} />}
              className={LISTING_GRID_CLASS}
            />
          )}
          <PageNumbers
            page={page}
            pageCount={Math.ceil(total / pageSize)}
            hrefFor={(n) => listingHref(unfilteredHref, setPage(listing.params, n))}
            dict={dict}
            className="pt-6 lg:pt-10"
          />
        </ListingFrame>
      </PageContainer>
      </Arrive>
    </PageTransition>
  );
}
