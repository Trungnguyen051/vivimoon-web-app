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
import { discovery } from '@/lib/api/resources/discovery';
import type { CountedTile, PictureTile } from '@/lib/api/schemas/discovery';
import { oneFilterHref, productListPath } from '@/lib/products/listing-url';
import { COLOURED_FAMILIES } from '@/lib/products/lens-entries';
import { fillCount } from '@/lib/i18n/fill';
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

  const home = await discovery.getProductsHome();
  const allLenses = productListPath(l);
  const pictureTiles = (tiles: PictureTile[]) =>
    tiles.map((tile) => ({ id: tile.id, label: tile.label[l], image: tile.image, href: oneFilterHref(l, tile.filter) }));
  const countedTiles = (tiles: CountedTile[]) =>
    tiles.map((tile) => ({
      id: tile.id,
      label: tile.label[l],
      count: fillCount(dict.home.shopByFilter.count, tile.count, l),
      images: tile.images,
      href: oneFilterHref(l, tile.filter),
    }));

  /* The design shows three; the index behind the CTA shows the rest. */
  const knowledgeArticles = (await editorial.listArticles()).slice(0, 3);

  return (
    <PageTransition>
      <>
        {/* Full-bleed and flush under the header: the hero sits outside PageContainer (ADR-0013). */}
        {home.heroSlides.length > 0 ? (
          <HeroCarousel
            labels={{ previous: dict.common.previousSlide, next: dict.common.nextSlide, goToSlide: dict.common.goToSlide }}
            slides={home.heroSlides.map((slide) => ({
              id: slide.id, image: slide.picture.src, alt: slide.picture.alt[l], href: `/${l}${slide.href}`,
            }))}
          />
        ) : null}

        {home.occasions.length > 0 ? (
          <CategoryGrid
            look="occasion"
            title={dict.home.moments.title}
            body={dict.home.moments.body}
            viewAllHref={allLenses}
            viewAllLabel={dict.home.viewAll}
            seeLensesLabel={dict.home.seeLenses}
            items={pictureTiles(home.occasions)}
          />
        ) : null}

        {home.makeupLooks.length > 0 ? (
          <CategoryGrid
            look="look"
            title={dict.home.makeup.title}
            body={dict.home.makeup.body}
            viewAllHref={allLenses}
            viewAllLabel={dict.home.viewAll}
            seeLensesLabel={dict.home.seeLenses}
            items={pictureTiles(home.makeupLooks)}
          />
        ) : null}

        <HomeSection>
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

        {home.colorTiles.length > 0 || home.durationTiles.length > 0 ? (
          <ShopByFilter
            title={dict.home.shopByFilter.title}
            byColorLabel={dict.home.shopByFilter.byColor}
            byDurationLabel={dict.home.shopByFilter.byDuration}
            viewAllHref={allLenses}
            viewAllLabel={dict.home.viewAll}
            colors={countedTiles(home.colorTiles)}
            durations={countedTiles(home.durationTiles)}
          />
        ) : null}

        <HomeSection tinted id="vivimoon-tv">
          <ContentCarousel
            title={dict.home.tv.title}
            avatar="/images/tv-avatar.png"
            items={dict.home.tv.items.map((it) => ({ ...it, image: TV_THUMBS[it.id] ?? '/images/placeholder.jpg', href: `/${l}${it.href}` }))}
            moreLabel={dict.home.tv.more}
            slideLabel={dict.common.goToSlide}
            /* No video index route exists; the coloured lenses are the nearest browsing
               destination, though two of the four cards are clear lenses. Revisit with #42. */
            moreHref={`${productListPath(l)}?color=${COLOURED_FAMILIES.join(',')}`}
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
