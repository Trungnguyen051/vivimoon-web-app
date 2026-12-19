import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { quizSocialProof } from '@/content/quiz';
import { HeroCarousel } from '@/components/commerce/hero-carousel';
import { CategoryGrid } from '@/components/commerce/category-grid';
import { QuizCta } from '@/components/commerce/quiz-cta';
import { ShopByFilter } from '@/components/commerce/shop-by-filter';
import { ContentCarousel } from '@/components/commerce/content-carousel';
import { FeaturedLensCarousel } from '@/components/commerce/featured-lens-carousel';
import { ReturnsBanner } from '@/components/commerce/returns-banner';
import { notFound } from 'next/navigation';
import { HomeSection } from '@/components/layout/home-section';
import { discovery } from '@/lib/api/resources/discovery';
import type { CountedTile, PictureTile } from '@/lib/api/schemas/discovery';
import type { Product } from '@/lib/api/schemas/catalog';
import { oneFilterHref, productListPath } from '@/lib/products/listing-url';
import { fillCount } from '@/lib/i18n/fill';
import { PageTransition } from '@/components/layout/page-transition';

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

  const productHref = (product: Product) => `/${l}/product/${product.slug}`;
  /** The lens's own picture: its "Lens" view, else its first picture, as the card falls back. */
  const lensImage = (product: Product) => product.cardImages?.closeUp ?? product.images[0];
  const carouselLabels = { previous: dict.common.previousSlide, next: dict.common.nextSlide, goToSlide: dict.common.goToSlide };

  return (
    <PageTransition>
      <>
        {/* Full-bleed and flush under the header: the hero sits outside PageContainer (ADR-0013). */}
        {home.heroSlides.length > 0 ? (
          <HeroCarousel
            labels={carouselLabels}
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

        {home.featuredLenses.length > 0 ? (
          <FeaturedLensCarousel
            title={dict.home.featured.title}
            labels={carouselLabels}
            ctaLabel={dict.home.featured.cta}
            slides={home.featuredLenses.map((lens) => ({
              id: lens.product.id,
              eyebrow: lens.eyebrow[l],
              name: lens.product.name,
              text: lens.text[l],
              image: lens.image,
              lensImage: lensImage(lens.product),
              specs: lens.specs.map((spec) => ({ label: spec.label[l], value: spec.value })),
              href: productHref(lens.product),
            }))}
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

        {home.tvItems.length > 0 ? (
          <ContentCarousel
            title={dict.home.tv.title}
            subtitle={dict.home.tv.subtitle}
            labels={carouselLabels}
            playLabel={dict.home.tv.play}
            items={home.tvItems.map((item) => ({
              id: item.id,
              video: item.video,
              poster: item.poster,
              lensImage: lensImage(item.product),
              name: item.product.name,
              tags: item.tags.map((tag) => tag[l]),
              href: productHref(item.product),
            }))}
          />
        ) : null}

        <ReturnsBanner src={home.returnsBanner.src} alt={home.returnsBanner.alt[l]} />
      </>
    </PageTransition>
  );
}
