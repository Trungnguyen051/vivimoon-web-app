import { isLocale, type Locale } from '@/lib/i18n/config';
import { carouselLabels } from '@/lib/i18n/carousel-labels';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { HeroCarousel } from '@/components/commerce/hero-carousel';
import { CategoryGrid } from '@/components/commerce/category-grid';
import { QuizCard } from '@/components/commerce/quiz-card';
import { ShopByFilter } from '@/components/commerce/shop-by-filter';
import { TvCarousel } from '@/components/commerce/tv-carousel';
import { FeaturedLensCarousel } from '@/components/commerce/featured-lens-carousel';
import { ReturnsBanner } from '@/components/commerce/returns-banner';
import { notFound } from 'next/navigation';
import { discovery } from '@/lib/api/resources/discovery';
import type { CountedTile, PictureTile } from '@/lib/api/schemas/discovery';
import type { Product } from '@/lib/api/schemas/catalog';
import { oneFilterHref, productListPath } from '@/lib/products/listing-url';
import { cardImage } from '@/lib/products/plp-card';
import { fillCount } from '@/lib/i18n/fill';
import { PageTransition } from '@/components/layout/page-transition';
import { fixedPageMetadata } from '@/lib/seo/page-metadata';

export const generateMetadata = fixedPageMetadata({ path: '/products', listed: true, title: (dict) => dict.nav.products });

export default async function ProductsHomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const l = locale as Locale;
  const dict = getDictionary(l);

  const [home, quiz] = await Promise.all([discovery.getProductsHome(), discovery.getQuizDefinition()]);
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
  const labels = carouselLabels(dict.common);

  return (
    <PageTransition>
      <>
        <h1 className="sr-only">{dict.nav.products}</h1>
        {/* Full-bleed and flush under the header: the hero sits outside PageContainer (ADR-0013). */}
        {home.heroSlides.length > 0 ? (
          <HeroCarousel
            title={dict.home.hero.title}
            labels={labels}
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
            labels={labels}
            ctaLabel={dict.home.featured.cta}
            slides={home.featuredLenses.map((lens) => ({
              id: lens.product.id,
              eyebrow: lens.eyebrow[l],
              name: lens.product.name,
              text: lens.text[l],
              image: lens.image,
              lensImage: lens.lensImage,
              specs: lens.specs.map((spec) => ({ label: spec.label[l], value: spec.value })),
              href: productHref(lens.product),
            }))}
          />
        ) : null}

        <QuizCard look="section" questions={quiz.questions} locale={l} labels={dict.quiz} />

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
          <TvCarousel
            title={dict.home.tv.title}
            subtitle={dict.home.tv.subtitle}
            labels={labels}
            playLabel={dict.home.tv.play}
            items={home.tvItems.map((item) => ({
              id: item.id,
              video: item.video,
              poster: item.poster,
              lensImage: cardImage(item.product, 'eye'),
              name: item.product.name,
              tags: item.tags.map((tag) => ({ label: tag.label[l], color: tag.color })),
              href: productHref(item.product),
            }))}
          />
        ) : null}

        {home.returnsBanner ? <ReturnsBanner src={home.returnsBanner.src} alt={home.returnsBanner.alt[l]} /> : null}
      </>
    </PageTransition>
  );
}
