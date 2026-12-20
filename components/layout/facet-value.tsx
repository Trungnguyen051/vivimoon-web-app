import Image from 'next/image';
import type { Locale } from '@/lib/i18n/config';
import type { ProductMenuGroup } from '@/lib/api/schemas/catalog';
import { oneFilterHref } from '@/lib/products/listing-url';

/**
 * What the two surfaces that offer the product menu's values share: the desktop panel and the
 * mobile drawer (#113). The values themselves come from the catalog's product-menu read
 * (spec #365); these only say where a value leads and how its swatch is drawn.
 */

/** One value of a product-menu group. */
export type MenuValue = ProductMenuGroup['values'][number];

/** The page a value opens: the product list with its one filter on, or the accessory page with its category. */
export const menuValueHref = (value: MenuValue, locale: Locale): string =>
  'category' in value
    ? `/${locale}/collection/accessories?category=${value.category}`
    // Built through the Listing URL module, so the menu cannot write a filter the list reads differently.
    : oneFilterHref(locale, value.filter);

/** A value's id within its group, to key on: the option it applies, or its accessory category. */
export const menuValueId = (value: MenuValue): string => ('category' in value ? value.category : value.filter.option);

/** A colour's swatch picture, if the value is a colour. */
export const swatchOf = (value: MenuValue): string | undefined => ('swatch' in value ? value.swatch : undefined);

/**
 * A colour's swatch picture, 20px high, inside a product-menu value's link. Decoration on both
 * surfaces: the colour's name sits beside it in the same link, so it carries no text of its own
 * (`alt=""`). Only for the menu: a lens's own picture uses `next/image` directly.
 *
 * @summary The swatch picture beside a colour in the header's product menu.
 */
export function Swatch({ src }: { src: string }) {
  // The picture keeps its own width, one circle or three, at the drawn 20px height.
  return <Image src={src} alt="" width={76} height={20} className="h-5" style={{ width: 'auto' }} />;
}
