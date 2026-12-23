import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { ActiveFilters } from './collection-filters';

const dict = getDictionary('vi');
const PATH = '/vi/collection/all-lenses';
const { groups } = (await mockCatalog.getListing())!;
const optionOf = (id: string, i = 0) => groups.find((g) => g.id === id)!.options[i];
const chipName = new RegExp(`^${fill(dict.collection.removeFilter, { name: '' })}`);

/**
 * The desktop chips row with "Xoá lọc", fed by the mock Listing read, in the 1024px the frame
 * gives it beside "Ẩn bộ lọc": one line (`1095:9685`) and two lines (`1095:10845`). With
 * nothing picked it renders nothing; that state is the page's `DefaultDesktop` (`1095:13929`).
 */
const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D4); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  title: 'Commerce/ActiveFilters',
  component: ActiveFilters,
  args: { dict, locale: 'vi', groups },
  decorators: [(Story) => <div className="w-[1024px] p-4"><Story /></div>],
} satisfies Meta<typeof ActiveFilters>;
export default meta;

type Story = StoryObj<typeof meta>;

const at = (query: Record<string, string>): Story => ({
  globals: { viewport: { value: 'desktop' } },
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: PATH, query } } },
});

/** One line of chips (1095:9685): two durations, a look and a price. */
const ONE_LINE = {
  replacement: [optionOf('replacement', 0).id, optionOf('replacement', 1).id].join(','),
  makeupStyle: optionOf('makeupStyle').id,
  price: optionOf('price').id,
};
/** Two lines (1095:10845): the line above, plus a Dòng lens, two more looks and two Occasions. */
const TWO_LINES = {
  ...ONE_LINE,
  material: optionOf('material').id,
  makeupStyle: [optionOf('makeupStyle', 0).id, optionOf('makeupStyle', 1).id, optionOf('makeupStyle', 2).id].join(','),
  occasion: [optionOf('occasion', 0).id, optionOf('occasion', 1).id].join(','),
};

/** @summary A few picks: one line of chips in group order, "Xoá lọc" at the right; the power is no chip. */
export const OneLineDesktop: Story = {
  ...at({ ...ONE_LINE, rx: '-2,-2' }),
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button', { name: chipName })).toHaveLength(4);
    await expect(canvas.getByRole('button', { name: dict.filters.clearFilters })).toBeVisible();
  },
};

/** @summary Enough picks that the chips wrap onto a second line. */
export const TwoLinesDesktop: Story = {
  ...at(TWO_LINES),
  play: async ({ canvas }) => {
    const chips = canvas.getAllByRole('button', { name: chipName });
    await expect(chips).toHaveLength(9);
    await expect(chips.at(-1)!.getBoundingClientRect().top).toBeGreaterThan(chips[0].getBoundingClientRect().top);
  },
};
