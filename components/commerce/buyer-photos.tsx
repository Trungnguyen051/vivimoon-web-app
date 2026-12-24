import { FadeImage as Image } from '@/components/prototype/arrival';
import { CarouselItem } from '@/components/ui/carousel';
import { fill } from '@/lib/i18n/fill';
import type { CarouselLabels } from '@/lib/i18n/carousel-labels';
import { SectionCarousel } from './section-carousel';

/**
 * "Đánh giá từ người mua" (Figma `1097:30402`, mobile `1129:4114`): the heading, its line and the
 * buyers' photos of the lens, square. A carousel with arrows and dots on desktop, a row that swipes
 * on a phone. A photo opens nothing: it is not a button or a link (spec #384). Renders nothing for
 * a lens with no photos. For clips that play use `ProductVideos`.
 *
 * @summary Buyers' photos of a lens, as a row of squares that open nothing.
 */
export function BuyerPhotos({
  photos, title, subtitle, photoLabel, labels,
}: {
  photos: { id: string; image: string }[];
  title: string;
  subtitle: string;
  /** Each photo's text alternative, with `{n}` for its place in the row ("Ảnh từ người mua {n}"). */
  photoLabel: string;
  labels: CarouselLabels;
}) {
  if (photos.length === 0) return null;

  return (
    <SectionCarousel title={title} subtitle={subtitle} labels={labels} rowClassName="gap-2">
      {photos.map((photo, i) => (
        <CarouselItem key={photo.id} aria-label={`${i + 1}/${photos.length}`} className="relative size-50 overflow-hidden rounded-xl bg-neutral-4 lg:size-100 lg:rounded-2xl">
          <Image src={photo.image} alt={fill(photoLabel, { n: i + 1 })} fill className="object-cover" sizes="(min-width: 1024px) 400px, 200px" />
        </CarouselItem>
      ))}
    </SectionCarousel>
  );
}
