import type { FilterGroupId, FilterOption, Product } from '@/lib/api/schemas/catalog';
import { diameterMm } from '@/lib/api/schemas/catalog';
import { cheapestVariant } from '@/lib/products/cheapest-variant';
import { formatPrice } from '@/lib/utils/format';
import { products } from './products';

/**
 * PROVISIONAL — owner: Vivimoon. The mock's one list of the Listing's filter groups (spec #365):
 * each option as the Listing read returns it, beside the rule the mock matches a lens by. The
 * labels are the filter column's as drawn (Figma `1095:10530`). Which options exist and what each
 * matches is the backend's.
 */
export type MockFilterOption = FilterOption & { matches: (lens: Product) => boolean };
export type MockFilterGroup = { id: FilterGroupId; options: MockFilterOption[] };

const same = (text: string) => ({ vi: text, en: text });

/** A Color Family is one option: the catalog colours it gathers (GLOSSARY.md "Color Family"). */
const family = (id: string, label: { vi: string; en: string }, colors: string[]): MockFilterOption => {
  const matches = (lens: Product) => lens.variants.some((v) => v.color !== undefined && colors.includes(v.color));
  return { id, label, image: products.find(matches)?.images[0], matches };
};

const range = (id: string, min: number, max: number): MockFilterOption => ({
  id,
  label: same(`${min.toFixed(1)} - ${max.toFixed(1)}`),
  matches: (lens) => {
    // Which measure a range matches is the backend's (spec #365): the mock takes the coloured zone (GDIA), and a clear lens's DIA.
    const mm = diameterMm(lens.specs.graphicDiameter ?? lens.specs.diameter);
    // Both ends inclusive: the drawn ranges overlap at 13.5 and 14.0, and which range holds such a lens is the backend's.
    return mm !== null && mm >= min && mm <= max;
  },
});

const money = (n: number) => formatPrice(n, 'VND', 'vi');
/** Matched against a lens's cheapest variant, both ends inclusive. */
const priceRange = (id: string, label: string, min: number, max = Infinity): MockFilterOption => ({
  id,
  label: same(label),
  matches: (lens) => {
    const price = cheapestVariant(lens).price;
    return price >= min && price <= max;
  },
});

const tagged = (id: string, label: { vi: string; en: string }, of: (lens: Product) => readonly string[] | undefined): MockFilterOption => ({
  id, label, matches: (lens) => of(lens)?.includes(id) ?? false,
});

export const filterGroups: MockFilterGroup[] = [
  {
    id: 'material',
    options: [
      {
        id: 'moisture',
        label: { vi: 'Lens khoá ẩm', en: 'Moisture-lock lenses' },
        description: { vi: 'Giữ ẩm - Thoải mái cả ngày', en: 'Holds moisture - comfortable all day' },
        matches: (lens) => lens.specs.material === 'Hydrogel',
      },
      {
        id: 'breathable',
        label: { vi: 'Lens cho mắt thở', en: 'Breathable lenses' },
        description: { vi: '100% Silicone Hydrogel - oxy gấp 5 lần', en: '100% Silicone Hydrogel - 5 times the oxygen' },
        matches: (lens) => lens.specs.material === 'Silicone Hydrogel',
      },
    ],
  },
  {
    id: 'color',
    options: [
      family('brown', { vi: 'Nâu', en: 'Brown' }, ['brown']),
      family('black', { vi: 'Đen', en: 'Black' }, ['black']),
      family('gray', { vi: 'Xám', en: 'Gray' }, ['gray']),
      family('vivid', { vi: 'Sặc sỡ', en: 'Vivid' }, ['violet']),
      // Trong suốt is the clear Product Line, chosen by the absence of a colour (GLOSSARY.md "Không màu").
      (() => {
        const matches = (lens: Product) => lens.productLine === 'trongSuot';
        return { id: 'clear', label: { vi: 'Trong suốt', en: 'Clear' }, image: products.find(matches)?.images[0], matches };
      })(),
    ],
  },
  {
    id: 'replacement',
    options: ([
      ['daily', '1 ngày', '1 day'], ['monthly', '1 tháng', '1 month'],
      ['threeMonth', '3 tháng', '3 months'], ['sixMonth', '6 tháng', '6 months'],
    ] as const).map(([id, vi, en]) => tagged(id, { vi, en }, (lens) => [lens.replacement])),
  },
  {
    id: 'diameter',
    options: [range('13.0-13.5', 13.0, 13.5), range('13.5-14.0', 13.5, 14.0), range('14.0-14.5', 14.0, 14.5)],
  },
  {
    id: 'makeupStyle',
    options: ([
      // Worded as the dictionary's makeup styles, which Search still names them by until #375 moves it behind the mock.
      ['natural', 'Tự nhiên trong trẻo', 'Fresh natural'], ['pink', 'Make up tông hồng', 'Pink tones'],
      ['orange', 'Make up tông cam', 'Orange tones'], ['smoky', 'Tông Tây mắt khói', 'Western / Smoky eye'],
    ] as const).map(([id, vi, en]) => tagged(id, { vi, en }, (lens) => lens.makeupStyles)),
  },
  {
    // The frame draws placeholder names; the mock returns its existing lens series (spec #365, gap 11).
    id: 'series',
    options: ([
      ['lenspresso', 'Lenspresso - mắt thở phun màu', 'Lenspresso - breathable tinted'],
      ['eyeconic', 'Eyeconic - giãn to baby', 'Eyeconic - big baby eyes'],
      ['clear', 'Lens trong suốt', 'Clear lenses'],
    ] as const).map(([id, vi, en]) => tagged(id, { vi, en }, (lens) => lens.series)),
  },
  {
    id: 'occasion',
    options: ([
      ['daily', 'Hằng ngày', 'Every day'], ['graduation', 'Kỷ yếu', 'Yearbook'],
      ['party', 'Dự tiệc', 'Party'], ['wedding', 'Cô dâu', 'Bride'],
    ] as const).map(([id, vi, en]) => tagged(id, { vi, en }, (lens) => lens.occasions)),
  },
  {
    // Drawn with "đ"; written with "₫" through the shared formatter (owner's answer on #311, ADR-0040).
    id: 'price',
    options: [
      priceRange('0-100k', `0-${money(100_000)}`, 0, 100_000),
      priceRange('100k-300k', `${money(100_000)} - ${money(300_000)}`, 100_001, 300_000),
      priceRange('300k-500k', `${money(300_000)} - ${money(500_000)}`, 300_001, 500_000),
      priceRange('over-500k', `>${money(500_000)}`, 500_001),
    ],
  },
];

const optionsOf = (id: FilterGroupId) => filterGroups.find((group) => group.id === id)?.options ?? [];

/** The coloured Color Families, Trong suốt aside: what the deleted coloured-lens Collection held, as one `color=` set (spec #365). */
export const COLOURED_FAMILIES = optionsOf('color').filter((option) => option.id !== 'clear').map((option) => option.id);

/** A group's options as the Listing read returns them, without the mock's matching rule. */
export const listedOptions = (id: FilterGroupId): FilterOption[] =>
  optionsOf(id).map(({ matches: _matches, ...option }) => option);
