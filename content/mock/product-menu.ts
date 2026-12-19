import type { LocalizedText } from '@/lib/api/schemas/editorial';
import type { ProductMenu } from '@/lib/api/schemas/catalog';
import { ACCESSORY_CATEGORIES } from '@/lib/products/accessory-categories';
import { vi } from '@/lib/i18n/dictionaries/vi';
import { en } from '@/lib/i18n/dictionaries/en';
import { listedOptions } from './filter-groups';

/**
 * PROVISIONAL — owner: Vivimoon. The header's product menu as the mock returns it (spec #365):
 * the three lens groups built from the Listing read's own filter groups, so a menu value never
 * opens a filter the list does not offer, and Phụ kiện's three categories.
 */

/** Where the menu draws its own word for an option: "Không màu" where the filter column says "Trong suốt". */
const MENU_WORDS: Record<string, LocalizedText> = { clear: { vi: 'Không màu', en: 'Clear' } };

export const productMenu: ProductMenu = {
  groups: [
    {
      id: 'color',
      values: listedOptions('color').map((option) => ({
        label: MENU_WORDS[option.id] ?? option.label,
        filter: { group: 'color', option: option.id },
        swatch: `/images/menu/swatch-${option.id}.svg`,
      })),
    },
    {
      id: 'expiry',
      values: listedOptions('replacement').map((option) => ({ label: option.label, filter: { group: 'replacement', option: option.id } })),
    },
    {
      id: 'diameter',
      values: listedOptions('diameter').map((option) => ({ label: option.label, filter: { group: 'diameter', option: option.id } })),
    },
    {
      id: 'accessories',
      values: ACCESSORY_CATEGORIES.map((category) => ({
        label: { vi: vi.accessoryCategories[category], en: en.accessoryCategories[category] },
        category,
      })),
    },
  ],
};
