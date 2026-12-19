import { notFound } from 'next/navigation';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary, type Dictionary } from '@/lib/i18n/dictionaries';
import { catalog } from '@/lib/api/resources/catalog';
import { LISTING_PAGE_SIZE, occasionSchema } from '@/lib/api/schemas/catalog';
import { SearchX } from 'lucide-react';
import { ProductGrid } from '@/components/commerce/product-grid';
import { collectionListId } from '@/lib/analytics/list-id';
import {
  ActiveFilters, CollectionFilters, CollectionFiltersSheet, CollectionImageView, CollectionSort, DefaultRxAutoApply, YourRxSheet,
} from '@/components/commerce/collection-filters';
import { QuizCard } from '@/components/commerce/quiz-card';
import { cardImage, rxPairLabel, showQuizCard } from '@/lib/products/plp-card';
import { clearFilters, listingHref, readListing, setPage } from '@/lib/products/listing-url';
import { quiz, quizSocialProof } from '@/content/quiz';
import {
  Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious,
} from '@/components/ui/pagination';
import { popularSearches } from '@/content/search';
import { OccasionHeader } from '@/components/commerce/occasion-header';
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

function resolveTitle(dict: Dictionary, key: string): string {
  const parts = key.split('.');
  let cur: unknown = dict;
  for (const p of parts) {
    if (cur && typeof cur === 'object' && p in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return key; // fallback to the raw key/title
    }
  }
  return typeof cur === 'string' ? cur : key;
}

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

  // "Xem ảnh": every card shows the chosen view and swaps to the close-up (or, on it, the model) on hover.
  const hoverView = view === 'closeUp' ? 'face' : 'closeUp';
  const images = Object.fromEntries(await Promise.all(products.map(async (p) => {
    const gallery = (await catalog.getGallery(p.id))?.contexts;
    return [p.id, { image: cardImage(p, gallery, view), hoverImage: cardImage(p, gallery, hoverView) }] as const;
  })));

  // The applied Default Rx as the shopper reads it; null when the listing isn't narrowed by one.
  const rx = rxPairLabel(query.rx, dict);

  // An Occasion's Collection carries its slug, and opens with that Occasion's advice (#251).
  const occasion = occasionSchema.safeParse(slug).data;

  const unfilteredHref = `/${l}/collection/${slug}`;
  const pageHref = (n: number) => listingHref(unfilteredHref, setPage(listing.params, n));
  // A Search's results (#259).
  const searched = query.q;

  return (
    <PageTransition>
      <PageContainer>
        {searched ? (
          <>
            <Breadcrumb aria-label={dict.common.breadcrumb} className="mb-4">
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href={unfilteredHref} />}>{resolveTitle(dict, collection.title)}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>{dict.search.breadcrumb}</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{fill(dict.search.resultsFor, { q: searched })}</h1>
          </>
        ) : occasion ? (
          <OccasionHeader occasion={occasion} count={total} poster={products[0]?.images[0]} locale={l} dict={dict} />
        ) : (
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{resolveTitle(dict, collection.title)}</h1>
        )}
        <div className="mt-6 flex items-start gap-10 md:mt-8">
          <aside className="hidden w-66 shrink-0 lg:block">
            <CollectionFilters dict={dict} locale={l} groups={groups} powers={powers} />
          </aside>
          <div className="min-w-0 flex-1 space-y-6">
            <DefaultRxAutoApply />
            <div className="grid grid-cols-2 gap-2 lg:hidden">
              <CollectionFiltersSheet dict={dict} locale={l} groups={groups} />
              <YourRxSheet dict={dict} powers={powers} />
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <p className="text-sm text-muted-foreground">
                  {`${total} ${dict.collection.productsLabel}`}
                </p>
                <div className="flex items-center gap-6">
                  <CollectionImageView dict={dict} className="hidden lg:flex" />
                  <CollectionSort dict={dict} />
                </div>
              </div>
              <CollectionImageView dict={dict} className="lg:hidden" />
              <ActiveFilters dict={dict} locale={l} groups={groups} />
            </div>
          {products.length === 0 ? (
            <Empty className="rounded-xl border py-16">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <SearchX />
                </EmptyMedia>
                <EmptyTitle>
                  {searched && !isFiltered ? fill(dict.search.none, { q: searched }) : dict.collection.noResults}
                </EmptyTitle>
              </EmptyHeader>
              {/* A real control, not an instruction (#43). Named for its outcome rather
                  than repeating the filter row's "clear" — two controls, one accessible name,
                  is what a screen reader would otherwise announce. */}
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
                    {dict.collection.showAll}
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
              rxLine={rx ? fill(dict.collection.card.rxInStock, { rx }) : undefined}
              fourth={showQuizCard(sp, total) ? (
                <QuizCard
                  locale={l}
                  dict={dict}
                  questionCount={quiz.questions.length}
                  socialProof={quizSocialProof(dict.home.quiz.socialProof, l)}
                />
              ) : null}
              // Three across beside the sidebar, as the frame draws it.
              className="lg:grid-cols-3"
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
          </div>
        </div>
      </PageContainer>
    </PageTransition>
  );
}
