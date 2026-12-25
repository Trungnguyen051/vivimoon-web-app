import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { carouselLabels } from '@/lib/i18n/carousel-labels';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { catalog } from '@/lib/api/resources/catalog';
import { readProduct } from '@/lib/products/read-product';
import { buyBoxSpecLine } from '@/lib/products/plp-card';
import { productListPath } from '@/lib/products/listing-url';
import { LensViewer } from '@/components/commerce/lens-viewer';
import { GiftBox } from '@/components/commerce/gift-box';
import { ProductBuyBox } from '@/components/commerce/product-buy-box';
import { FavoriteButton } from '@/components/commerce/favorite-button';
import { BeginnerFaq } from '@/components/commerce/beginner-faq';
import { ProductDescription, descriptionFromRead } from '@/components/commerce/product-description';
import { ReturnsBanner } from '@/components/commerce/returns-banner';
import { discovery } from '@/lib/api/resources/discovery';
import { ProductVideos } from '@/components/commerce/product-videos';
import { CollectionCarousel } from '@/components/commerce/collection-carousel';
import { MakeupTones } from '@/components/commerce/makeup-tones';
import { BuyerPhotos } from '@/components/commerce/buyer-photos';
import { ProductPageRecentlyViewed } from '@/components/commerce/recently-viewed';
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import { PageTop } from '@/components/layout/page-top';
import { Arrive } from '@/components/layout/arrive';
import { pageMetadata, titleFromRead } from '@/lib/seo/page-metadata';

export const generateMetadata = titleFromRead(async ({ params }: { params: Promise<{ locale: string; slug: string }> }) => {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const product = await readProduct(slug);
  if (!product) notFound();
  return pageMetadata({ locale, path: `/product/${slug}`, title: product.name, listed: true });
});

/**
 * The product page (spec #384). Its top follows 1095:26210 on desktop and 1129:2451 + 1129:2463 on a
 * phone: the crumb, the gallery, the name with the heart, the spec line, the buy box with its price,
 * and the Gift Box when the lens carries one. Under it the sections, in the order each width draws
 * (desktop 1095:25675, phone 1129:2424); a section with no data is left out whole.
 */
export default async function ProductPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const l = locale as Locale;
  const dict = getDictionary(l);

  const product = await readProduct(slug);
  if (!product) notFound();

  const [related, returnsBanner] = await Promise.all([catalog.getRelatedProducts(product, 8), discovery.getReturnsBanner()]);

  const t = dict.pdp;
  const labels = carouselLabels(dict.common);
  const videos = (product.videos ?? []).map((v) => ({ id: v.id, title: v.title[l], poster: v.poster, video: v.video }));
  const description = descriptionFromRead(product, dict, l);
  const gift = product.giftBox;
  /** The Gift Box sits in a different place per width (spec #384), so it is drawn twice and each hidden at the other width. */
  const renderGiftBox = (className: string) => gift ? (
    <div className={className}>
      <GiftBox title={gift.title[l]} image={gift.image} items={gift.items.map((item) => ({ id: item.id, text: item.text[l] }))} />
    </div>
  ) : null;
  const tones = (product.makeupTones ?? []).map((tone) => ({ id: tone.id, title: tone.title[l], text: tone.text[l], image: tone.image }));
  /** "Tông make up gợi ý" sits in a different place per width (spec #384), so it is drawn twice like the Gift Box. */
  const renderTones = (className: string) => tones.length ? (
    <div className={className}>
      <MakeupTones tones={tones} title={t.tones.title} note={t.tones.note} labels={labels} />
    </div>
  ) : null;

  return (
    <PageTransition>
      <PageTop />
      <Arrive />
      {/* The crumb's own padding is the gap under the header, as both frames draw it.
          Departs from the phone frame on purpose (#576): no spacer for the bar here (1129:4460), as its room is kept under the footer. */}
      <PageContainer className="pt-0 pb-8 md:pt-0 md:pb-8 lg:pb-20">
        <div className="space-y-16 md:space-y-24">
          <div>
            <Breadcrumb data-arrive aria-label={dict.common.breadcrumb} className="py-3 lg:py-4">
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link href={`/${l}/products`} />}>{dict.nav.products}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {/* The phone's crumb ends here (1129:2444), so it reads as the last, darker step. */}
                  <BreadcrumbLink render={<Link href={productListPath(l)} />} className="max-lg:text-neutral-1">{t.allLenses}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="max-lg:hidden" />
                <BreadcrumbItem className="max-lg:hidden">
                  <BreadcrumbPage>{product.name}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>

            <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,624px)_minmax(0,1fr)] lg:gap-14 lg:pt-2">
              <div className="flex min-w-0 flex-col gap-4">
                {/* Keyed by product.id for the same reason as the buy box below: a client-side
                    nav between two PDPs must remount it, not carry over the active picture. */}
                <LensViewer key={product.id} productId={product.id} images={product.images} alt={product.name} common={dict.common} />
                {renderGiftBox('max-lg:hidden')}
              </div>

              <div className="flex min-w-0 flex-col gap-1.5 lg:gap-3">
                <div data-arrive className="flex items-center justify-between gap-3 lg:items-start">
                  <h1 className="text-title-28 text-neutral-1 lg:text-title-48">{product.name}</h1>
                  <FavoriteButton product={product} dict={dict.favorites} size="big" className="shrink-0" />
                </div>
                <p data-arrive className="text-body-12 text-neutral-3 lg:text-body-16 lg:text-neutral-2">{buyBoxSpecLine(product, dict, l)}</p>

                {/* Keyed by product.id so a client-side nav between two PDPs (e.g. a
                    related-product link) remounts the buy box instead of reusing its
                    instance — its local state (power, qty) is per-product and has no
                    other way to reset without a full page reload. */}
                <div data-arrive className="lg:mt-3">
                  <ProductBuyBox key={product.id} product={product} locale={l} dict={dict}>
                    {renderGiftBox('lg:hidden')}
                  </ProductBuyBox>
                </div>
              </div>
            </div>
          </div>

          {renderTones('lg:hidden')}
          {description ? <ProductDescription {...description} /> : null}
          {returnsBanner || product.faq?.length ? (
            <div className="flex flex-col gap-4 lg:gap-10">
              {returnsBanner ? <ReturnsBanner placement="page" src={returnsBanner.src} alt={returnsBanner.alt[l]} /> : null}
              {product.faq?.length ? (
                <BeginnerFaq title={t.faq.title} entries={product.faq.map((e) => ({ id: e.id, question: e.question[l], answer: e.answer[l] }))} />
              ) : null}
            </div>
          ) : null}
          {renderTones('max-lg:hidden')}
          <BuyerPhotos photos={product.buyerPhotos ?? []} title={t.photos.title} subtitle={t.photos.subtitle} photoLabel={t.photos.photo} labels={labels} />
          <ProductVideos videos={videos} lensName={product.name} labels={labels} dict={t.videos} />
          <CollectionCarousel title={t.related} products={related} locale={l} dict={dict} />
          {/* "Sản phẩm bạn đã xem", the last section: read on the client, from this device. */}
          <ProductPageRecentlyViewed key={product.id} productId={product.id} locale={l} dict={dict} />
        </div>
      </PageContainer>
    </PageTransition>
  );
}

