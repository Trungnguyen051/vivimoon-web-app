import type { TvCard } from '@/components/commerce/tv-carousel';
import type { TvItem } from '@/lib/api/schemas/discovery';
import type { Locale } from '@/lib/i18n/config';
import { cardImage } from './plp-card';

/** The clips of a read (VIVIMOON TV's or the Makeup Looks) as `TvCarousel`'s cards, in one locale. */
export const tvCards = (items: TvItem[], locale: Locale): TvCard[] => items.map(({ id, video, poster, product, tags }) => ({
  id, video, poster,
  lensImage: cardImage(product, 'eye'),
  name: product.name,
  tags: tags.map((tag) => ({ label: tag.label[locale], color: tag.color })),
  href: `/${locale}/product/${product.slug}`,
}));
