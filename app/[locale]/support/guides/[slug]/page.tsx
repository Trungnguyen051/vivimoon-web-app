import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { readGuide } from '@/lib/support/read-support';
import { editorial } from '@/lib/api/resources/editorial';
import { catalog } from '@/lib/api/resources/catalog';
import { Arrive } from '@/components/layout/arrive';
import { FadeImage } from '@/components/layout/fade-image';
import { PageContainer } from '@/components/layout/page-container';
import { ProductGrid } from '@/components/commerce/product-grid';
import { GuideFeedback } from '@/components/commerce/guide-feedback';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';
import { pageMetadata, titleFromRead } from '@/lib/seo/page-metadata';

/** How many lenses a Guide's row shows, as the design draws it. */
const STRIP_SIZE = 3;

export const generateMetadata = titleFromRead(async ({ params }: { params: Promise<{ locale: string; slug: string }> }) => {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const guide = await readGuide(slug);
  if (!guide) notFound();
  return pageMetadata({ locale, path: `/support/guides/${slug}`, title: guide.title[locale], listed: true });
});

/**
 * A Guide: a fixed-layout help document, rendered in one order (ADR-0019).
 *
 * Its title and opening note stand in the layout, above the loading screen.
 *
 * `video` is in the schema and omitted from this guide. There is no footage, and an
 * empty grey box labelled "video" is a bug rather than a placeholder.
 */
export default async function GuidePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const copy = dict.support.guide;

  const guide = await readGuide(slug);
  if (!guide) notFound();

  const collection = await catalog.getCollection(guide.collection);
  const products = collection
    ? await catalog.getProductsByIds(collection.productIds.slice(0, STRIP_SIZE))
    : [];

  /* The rail points at either kind — a Guide and an Article differ by shape, never by
     subject. Resolved rather than trusted: a renamed slug drops the card instead of
     shipping a link into a `notFound()`. */
  const related = (
    await Promise.all(
      guide.related.map(async (ref) => {
        if (ref.kind === 'guide') {
          const other = await readGuide(ref.slug);
          return other && { id: `guide/${other.slug}`, href: `/${locale}/support/guides/${other.slug}`, title: other.title[locale] };
        }
        const article = await editorial.getArticleBySlug(ref.slug);
        return article && { id: `article/${article.slug}`, href: `/${locale}/articles/${article.slug}`, title: article.title[locale] };
      }),
    )
  ).filter((card): card is { id: string; href: string; title: string } => card !== null && card !== undefined);

  return (
    <PageTransition>
      <Arrive />
      <PageTop />
      <PageContainer className="pt-0 pb-34 md:pt-0 md:pb-38">
        <div className="flex flex-col gap-10 pt-10 pb-12">
          <section className="flex flex-col gap-8">
            <h2 data-arrive className="font-heading text-xl">{copy.stepsLabel}</h2>
            {/* An ordered list, so the numbering is the document's structure rather than
                text a reader has to trust. Stacks on a phone. */}
            <ol data-arrive="each" className="flex flex-col gap-8">
              {guide.steps.map((step, i) => (
                <li key={i} className="grid gap-4 sm:grid-cols-[200px_1fr] sm:items-start">
                  <span className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-neutral-5">
                    <FadeImage
                      src={step.image}
                      alt=""
                      fill
                      className="object-cover"
                      sizes="(max-width:640px) 100vw, 200px"
                    />
                  </span>
                  <div className="flex flex-col gap-2">
                    <h3 className="text-base font-medium">
                      {i + 1}. {step.title[locale]}
                    </h3>
                    <p className="text-muted-foreground">{step.body[locale]}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="flex max-w-3xl flex-col gap-3 rounded-xl border p-6">
            <h2 className="font-heading text-xl">{copy.safety}</h2>
            {guide.closing[locale].map((paragraph, i) => (
              <p key={i} className="text-muted-foreground">{paragraph}</p>
            ))}
          </section>

          {products.length > 0 ? (
            <section className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-heading text-2xl">{copy.suggested}</h2>
                {/* The row *is* the Collection, so this opens the real thing. */}
                <Link
                  href={`/${locale}/collection/${guide.collection}`}
                  className={cn(buttonVariants({ variant: 'outline' }))}
                >
                  {copy.viewCollection}
                </Link>
              </div>
              {/* Through `ProductGrid`, which fires `view_item_list` and wires
                  `select_item` per card. Hand-rolled cards would make this row invisible
                  to GA4 — and "did the beginner guide sell any lenses" is exactly the
                  question a merchandising row with its own "Xem tất cả" has to answer. */}
              <ProductGrid
                products={products}
                locale={locale}
                dict={dict}
                listId={`guide:${guide.slug}`}
              />
            </section>
          ) : null}

          <GuideFeedback guideSlug={guide.slug} dict={copy} />

          {related.length > 0 ? (
            <section className="flex flex-col gap-6">
              <h2 className="font-heading text-2xl">{copy.related}</h2>
              <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((card) => (
                  <li key={card.id}>
                    <Link href={card.href} className="block h-full rounded-xl border p-5 transition-colors hover:bg-muted">
                      <span className="text-base font-medium">{card.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </PageContainer>
    </PageTransition>
  );
}
