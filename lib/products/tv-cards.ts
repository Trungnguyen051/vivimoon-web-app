import type { TvItem } from '@/lib/api/schemas/discovery';
import type { Locale } from '@/lib/i18n/config';
import { cardImage } from './plp-card';

/**
 * One VIVIMOON TV clip already resolved to one locale. `id` is its identity: poster, name and tags
 * are content and any can repeat. Without `video` the card shows its poster and no play control.
 */
export type TvCard = {
  id: string;
  video?: string;
  poster: string;
  /** The product's lens picture (its "Lens" view), in the strip under the clip. */
  lensImage: string;
  /** The product's name. */
  name: string;
  /**
   * Each tag's words; a colour tag also carries the text colour and fill the read sends for it
   * (both `#rrggbb`). Without them a tag is grey.
   */
  tags: { label: string; color?: { text: string; background: string } }[];
  /** The product's page. */
  href: string;
};

/** The clips of a read (VIVIMOON TV's or the Makeup Looks) as `TvCarousel`'s cards, in one locale. */
export const tvCards = (items: TvItem[], locale: Locale): TvCard[] => items.map(({ id, video, poster, product, tags }) => ({
  id, video, poster,
  lensImage: cardImage(product, 'eye'),
  name: product.name,
  tags: tags.map((tag) => ({ label: tag.label[locale], color: tag.color })),
  href: `/${locale}/product/${product.slug}`,
}));
