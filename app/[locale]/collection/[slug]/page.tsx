import { notFound } from 'next/navigation';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { catalog } from '@/lib/api/resources/catalog';
import { LISTING_PAGE_SIZE } from '@/lib/api/schemas/catalog';
import { SearchLg } from '@untitledui/icons';
import { ProductGrid } from '@/components/commerce/product-grid';
import { collectionListId } from '@/lib/analytics/list-id';
import {
  ActiveFilters, CollectionFilters, CollectionFiltersSheet, DefaultRxAutoApply, PagePowerBox,
} from '@/components/commerce/collection-filters';
import { LISTING_GRID_CLASS, ListingFrame, ListingSort, ListingViews } from '@/components/commerce/listing-toolbar';
import Image from 'next/image';
import { QuizCard } from '@/components/commerce/quiz-card';
import { cardImage, showQuizCard } from '@/lib/products/plp-card';
import { clearFilters, listingHref, readListing, setPage } from '@/lib/products/listing-url';
import { quiz, quizSocialProof } from '@/content/quiz';
import {
  Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious,
} from '@/components/ui/pagination';
import { popularSearches } from '@/content/search';
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import Link from 'next/link';
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { PageContainer } from '@/components/layout/page-container';
import { fill } from '@/lib/i18n/fill';
import { PageTransition } from '@/components/layout/page-transition';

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

  const listing = readListing(sp);
  const { query, view, isFiltered } = listing;
  const answer = await catalog.getListing(query, slug);
  if (!answer) notFound();
  const { collection, products, total, page, groups, powers } = answer;
  const pageCount = Math.ceil(total / LISTING_PAGE_SIZE);

  // Every card shows the chosen view's picture, which comes with the lens.
  const images = Object.fromEntries(products.map((p) => [p.id, cardImage(p, view)]));
  const title = collection.title[l];

  const unfilteredHref = `/${l}/collection/${slug}`;
  const pageHref = (n: number) => listingHref(unfilteredHref, setPage(listing.params, n));
  // A Search's results (#259).
  const searched = query.q;

  return (
    <PageTransition>
      <PageContainer className="pt-3 lg:pt-4">
        {searched ? (
          <>
            <Breadcrumb aria-label={dict.common.breadcrumb} className="mb-4">
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href={unfilteredHref} />}>{title}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>{dict.search.breadcrumb}</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <h1 className="mb-6 text-3xl font-semibold tracking-tight md:mb-8 md:text-4xl">{fill(dict.search.resultsFor, { q: searched })}</h1>
          </>
        ) : (
          <>
            <Breadcrumb aria-label={dict.common.breadcrumb}>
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
          </>
        )}
        <ListingFrame
          dict={dict}
          filters={<CollectionFilters dict={dict} locale={l} groups={groups} powers={powers} />}
          chips={<ActiveFilters dict={dict} locale={l} groups={groups} />}
        >
          <DefaultRxAutoApply />
          {/* Above the toolbar on a phone (1253:56250); on desktop the box is pinned in the column. */}
          <PagePowerBox dict={dict} powers={powers} />
          {/* One toolbar for both widths, ordered per frame: mobile reads "Bộ lọc" and the sort, then the views
              (1253:43386); desktop the views and the sort (1098:70952). The chips sit on the toggle's row on
              desktop and inside the sheet on a phone (1253:51651). */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-y-6 lg:mb-10 lg:gap-y-4">
            <div className="order-1 lg:hidden"><CollectionFiltersSheet dict={dict} locale={l} groups={groups} powers={powers} /></div>
            <ListingSort dict={dict} className="order-2" />
            <ListingViews dict={dict} className="order-3 w-full lg:order-1 lg:w-auto" />
          </div>
          {products.length === 0 ? (
            <Empty className="rounded-xl border py-16">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchLg />
                </EmptyMedia>
                <EmptyTitle>
                  {searched && !isFiltered ? fill(dict.search.none, { q: searched }) : dict.collection.noResults}
                </EmptyTitle>
              </EmptyHeader>
              {/* A real control, not an instruction (#43): "Xoá lọc" clears the filters and keeps the rest. */}
              {searched && !isFiltered ? (
                // Nothing matches the words themselves: other ways in, not a way back to the same empty page.
                <EmptyContent>
                  <p className="text-sm text-muted-foreground">{dict.search.popular}</p>
                  <ul className="flex flex-wrap justify-center gap-2">
                    {popularSearches[l].map((keyword) => (
                      <li key={keyword}>
                        <Link
                          href={`${unfilteredHref}?q=${encodeURIComponent(keyword)}`}
                          className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'rounded-none')}
                        >
                          {keyword}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link href={`/${l}/quiz`} className="text-sm underline underline-offset-4">{dict.collection.quizCard.cta}</Link>
                </EmptyContent>
              ) : isFiltered ? (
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
              fourth={showQuizCard(sp, total) ? (
                <QuizCard
                  locale={l}
                  dict={dict}
                  questionCount={quiz.questions.length}
                  socialProof={quizSocialProof(dict.home.quiz.socialProof, l)}
                />
              ) : null}
              className={LISTING_GRID_CLASS}
            />
          )}
          {pageCount > 1 ? (
              // shortcut: every page number is drawn; add the kit's ellipsis when a Collection runs past about seven pages.
              <Pagination aria-label={dict.collection.pagination.label} className="pt-6">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      render={<Link href={pageHref(Math.max(1, page - 1))} />}
                      aria-label={dict.collection.pagination.previous}
                      disabled={page === 1}
                    />
                  </PaginationItem>
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                    <PaginationItem key={n}>
                      <PaginationLink render={<Link href={pageHref(n)} />} isActive={n === page}>{n}</PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      render={<Link href={pageHref(Math.min(pageCount, page + 1))} />}
                      aria-label={dict.collection.pagination.next}
                      disabled={page === pageCount}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            ) : null}
        </ListingFrame>
      </PageContainer>
    </PageTransition>
  );
}
