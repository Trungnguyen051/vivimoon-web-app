import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { quizSocialProof } from '@/content/quiz';
import { HeroCarousel } from '@/components/commerce/hero-carousel';
import { CategoryGrid } from '@/components/commerce/category-grid';
import { QuizCta } from '@/components/commerce/quiz-cta';
import { ShopByFilter } from '@/components/commerce/shop-by-filter';
import { ContentCarousel } from '@/components/commerce/content-carousel';
import { notFound } from 'next/navigation';
import { HomeSection } from '@/components/layout/home-section';
import { BrandStory } from '@/components/commerce/brand-story';
import { TrustBadges } from '@/components/commerce/trust-badges';
import { ArticleCards } from '@/components/commerce/article-cards';
import { editorial } from '@/lib/api/resources/editorial';
import { LENS_ENTRIES, lensEntryCollection, lensEntryHref, countLensEntry, COLOURED_FAMILIES } from '@/lib/products/lens-entries';
import { DURATION_TILES, durationTileHref } from '@/lib/products/duration-tiles';
import { catalog } from '@/lib/api/resources/catalog';
import type { Product } from '@/lib/api/schemas/catalog';
import { PageTransition } from '@/components/layout/page-transition';

/* Provisional creative: the only catalog photography not already on this page. Real brand imagery is pending. */
const BRAND_STORY_IMAGES = [
  { id: 'craft', src: '/images/cat-best.jpg' },
  { id: 'color', src: '/images/cat-colored.jpg' },
  { id: 'daily', src: '/images/cat-daily.jpg' },
];

/* Keyed by item id, not by position: an index would tie the thumbnails to dictionary
   order across both locales, and a fifth item would hand next/image an undefined src
   and take the homepage down rather than just miss a picture. */
const TV_THUMBS: Record<string, string> = {
  hazel: '/images/tv-thumb-1.jpg',
  mystic: '/images/tv-thumb-2.jpg',
  aqua: '/images/tv-thumb-3.jpg',
  torica: '/images/tv-thumb-4.jpg',
};

export default async function ProductsHomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const l = locale as Locale;
  const dict = getDictionary(l);

  /* The tiles state how many products are behind them, so the count is read from the
     very collection the tile opens rather than hard-coded (#36 shipped the design's
     14/10/24/8 over a collection holding two). */
  /* Each entry counts inside the collection its own link opens, so the two distinct
     collections the row reaches into are both resolved up front and looked up per entry. */
  const entryCollections = new Map(
    await Promise.all(
      [...new Set(LENS_ENTRIES.map(lensEntryCollection))].map(async (slug): Promise<[string, Product[]]> => {
        const collection = await catalog.getCollection(slug);
        return [slug, collection ? await catalog.getProductsByIds(collection.productIds) : []];
      }),
    ),
  );

  /* The design shows three; the index behind the CTA shows the rest. */
  const knowledgeArticles = (await editorial.listArticles()).slice(0, 3);

  return (
    <PageTransition>
      <>
        {/* Full-bleed and flush under the header: the hero sits outside PageContainer (ADR-0013). */}
        <HeroCarousel
          ctaLabel={dict.common.shopNow}
          labels={{ previous: dict.common.previousSlide, next: dict.common.nextSlide, goToSlide: dict.common.goToSlide }}
          slides={[
            { id: 'new-arrivals', image: '/images/hero-1.jpg', href: `/${l}/collection/new-arrivals`, alt: dict.collection.newArrivals },
            { id: 'sale', image: '/images/hero-2.jpg', href: `/${l}/collection/sale`, alt: dict.collection.sale },
          ]}
        />

        <HomeSection>
          <CategoryGrid
            title={dict.home.moments.title}
            seeMoreHref={`/${l}/collection/bestsellers`}
            seeMoreLabel={dict.home.moments.viewAll}
            items={[
              { id: 'grad', label: dict.home.moments.gradPhotos, href: `/${l}/collection/all-lenses?occasion=graduation`, image: '/images/moment-grad.jpg' },
              { id: 'wedding', label: dict.home.moments.wedding, href: `/${l}/collection/all-lenses?occasion=wedding`, image: '/images/moment-wedding.jpg' },
              { id: 'party', label: dict.home.moments.party, href: `/${l}/collection/all-lenses?occasion=party`, image: '/images/moment-party.jpg' },
            ]}
          />

          <QuizCta
            eyebrow={dict.home.quiz.eyebrow}
            title={dict.home.quiz.title}
            subtitle={dict.home.quiz.subtitle}
            socialProof={quizSocialProof(dict.home.quiz.socialProof, l)}
            ctaLabel={dict.home.quiz.cta}
            revisitLabel={dict.collection.quizCard.revisit}
            locale={l}
            steps={dict.home.quiz.steps}
          />
        </HomeSection>

        <HomeSection tinted>
          <CategoryGrid
            title={dict.home.makeup.title}
            seeMoreHref={`/${l}/collection/all-lenses`}
            seeMoreLabel={dict.home.makeup.viewAll}
            columns={4}
            items={[
              { id: 'natural', label: dict.home.makeup.natural, href: `/${l}/collection/all-lenses?makeupStyle=natural`, image: '/images/makeup-natural.jpg' },
              { id: 'pink', label: dict.home.makeup.pink, href: `/${l}/collection/all-lenses?makeupStyle=pink`, image: '/images/makeup-pink.jpg' },
              { id: 'orange', label: dict.home.makeup.orange, href: `/${l}/collection/all-lenses?makeupStyle=orange`, image: '/images/makeup-orange.jpg' },
              { id: 'smoky', label: dict.home.makeup.smoky, href: `/${l}/collection/all-lenses?makeupStyle=smoky`, image: '/images/makeup-smoky.jpg' },
            ]}
          />
        </HomeSection>

        <HomeSection>
          <ShopByFilter
            title={dict.home.shopByFilter.title}
            seeMoreHref={`/${l}/collection/all-lenses`}
            seeMoreLabel={dict.home.shopByFilter.viewAll}
            colorFamilies={LENS_ENTRIES.map((entry) => ({
              id: entry.id,
              label: dict.home.shopByFilter.colors[entry.id],
              count: `${countLensEntry(entry, entryCollections.get(lensEntryCollection(entry)) ?? [])} ${dict.collection.productsLabel}`,
              swatches: entry.swatches,
              href: lensEntryHref(entry, l),
            }))}
            durations={DURATION_TILES.map((tile) => ({
              id: tile.id,
              label: dict.home.shopByFilter.durations[tile.id],
              image: tile.image,
              href: durationTileHref(tile, l),
            }))}
          />
        </HomeSection>

        <HomeSection tinted id="vivimoon-tv">
          <ContentCarousel
            title={dict.home.tv.title}
            avatar="/images/tv-avatar.png"
            items={dict.home.tv.items.map((it) => ({ ...it, image: TV_THUMBS[it.id] ?? '/images/placeholder.jpg', href: `/${l}${it.href}` }))}
            moreLabel={dict.home.tv.more}
            slideLabel={dict.common.goToSlide}
            /* No video index route exists; the coloured lenses are the nearest browsing
               destination, though two of the four cards are clear lenses. Revisit with #42. */
            moreHref={`/${l}/collection/all-lenses?color=${COLOURED_FAMILIES.join(',')}`}
          />
        </HomeSection>

        <HomeSection>
          <ArticleCards
            title={dict.home.knowledge.title}
            viewAllHref={`/${l}/articles`}
            viewAllLabel={dict.home.knowledge.viewAll}
            articles={knowledgeArticles.map((article) => ({
              slug: article.slug,
              title: article.title[l],
              excerpt: article.excerpt[l],
              image: article.image,
              href: `/${l}/articles/${article.slug}`,
            }))}
          />
        </HomeSection>

        <HomeSection tinted>
          <TrustBadges
            badges={[
              { id: 'authentic', ...dict.home.trust.authentic },
              { id: 'consult', ...dict.home.trust.consult },
              { id: 'returns', ...dict.home.trust.returns },
              { id: 'express', ...dict.home.trust.express },
            ]}
          />
        </HomeSection>

        <HomeSection>
          <BrandStory
            headingLine1={dict.brandStory.headingLine1}
            headingLine2={dict.brandStory.headingLine2}
            body={dict.brandStory.body}
            ctaLabel={dict.brandStory.cta}
            href={`/${l}/about`}
            images={BRAND_STORY_IMAGES}
          />
        </HomeSection>
      </>
    </PageTransition>
  );
}
