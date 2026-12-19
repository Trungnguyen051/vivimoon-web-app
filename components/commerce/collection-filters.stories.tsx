import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { CollectionFilters, CollectionFiltersSheet } from './collection-filters';

const dict = getDictionary('vi');
const PATH = '/vi/collection/all-lenses';
const { groups, powers } = (await mockCatalog.getListing())!;
const optionOf = (id: string, i = 0) => groups.find((g) => g.id === id)!.options[i];

/** The picks drawn in the column with picks (1095:11511): a line, two colours, durations, ranges, looks, an Occasion, prices. */
const PICKS = {
  material: optionOf('material').id,
  color: [optionOf('color', 0).id, optionOf('color', 1).id].join(','),
  replacement: [optionOf('replacement', 0).id, optionOf('replacement', 1).id].join(','),
  diameter: [optionOf('diameter', 0).id, optionOf('diameter', 1).id].join(','),
  makeupStyle: [optionOf('makeupStyle', 0).id, optionOf('makeupStyle', 1).id, optionOf('makeupStyle', 2).id].join(','),
  series: optionOf('series').id,
  occasion: optionOf('occasion', 1).id,
  price: [optionOf('price', 0).id, optionOf('price', 2).id].join(','),
};

/**
 * The product list's filters fed by the mock Listing read: the desktop column (`1095:10530`,
 * `1095:11511`) in a 296px column as tall as the screen allows, and the mobile sheet
 * (`1253:44173`, `1253:50001`), opened from its "Bộ lọc" button.
 */
const meta = {
  title: 'Commerce/CollectionFilters',
  component: CollectionFilters,
  args: { dict, locale: 'vi', groups, powers },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof CollectionFilters>;
export default meta;

type Story = StoryObj<typeof meta>;

/** The address the router hooks read, so the column shows these picks. */
const at = (query: Record<string, string>, viewport: 'desktop' | 'mobile') => ({
  globals: { viewport: { value: viewport } },
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: PATH, query } } },
});

/** The column in the sticky aside's box: the groups scroll by themselves under the pinned power box. */
const column: Story['render'] = (args) => (
  <aside className="flex h-[800px] w-74 flex-col">
    <CollectionFilters {...args} />
  </aside>
);

/** @summary The column as a shopper first meets it: power box on top, every group open, nothing picked. */
export const EmptyDesktop: Story = {
  ...at({}, 'desktop'),
  render: column,
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button', { expanded: true })).toHaveLength(8);
    await expect(canvas.queryByRole('checkbox', { checked: true })).not.toBeInTheDocument();
  },
};

/** @summary The column with picks in every group: radio, black colour chips and ticked boxes, as 1095:11511 draws it. */
export const WithPicksDesktop: Story = {
  ...at(PICKS, 'desktop'),
  render: column,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('radio', { name: optionOf('material').label.vi })).toBeChecked();
    await expect(canvas.getByRole('button', { name: optionOf('color').label.vi })).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas.getByRole('checkbox', { name: optionOf('price', 2).label.vi })).toBeChecked();
  },
};

/** @summary The groups scrolled inside the column, the power box still pinned (1095:18640). */
export const ScrolledDesktop: Story = {
  ...at(PICKS, 'desktop'),
  render: column,
  play: async ({ canvas }) => {
    const last = canvas.getByRole('checkbox', { name: optionOf('price', 3).label.vi });
    last.scrollIntoView({ block: 'end' });
    await expect(last).toBeVisible();
    await expect(canvas.getByRole('heading', { name: dict.filters.sidebar.yourRx.title })).toBeVisible();
  },
};

const sheet = () => <CollectionFiltersSheet dict={dict} locale="vi" groups={groups} />;

/** @summary The mobile sheet just opened: title, groups from the top, "Áp dụng" fixed at the bottom (1253:44173). */
export const SheetTopMobile: Story = {
  ...at({}, 'mobile'),
  render: sheet,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.filters.sidebar.title }));
    // The sheet opens in a portal, outside the story's canvas.
    const dialog = await screen.findByRole('dialog', { name: dict.filters.sidebar.title });
    await waitFor(async () => expect(dialog).toBeVisible());
    await waitFor(async () => expect(screen.getByRole('button', { name: dict.filters.apply })).toBeVisible());
  },
};

/** @summary The sheet scrolled to its last group, "Áp dụng" still fixed at the bottom (1253:50001). */
export const SheetScrolledMobile: Story = {
  ...at({}, 'mobile'),
  render: sheet,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.filters.sidebar.title }));
    const last = await screen.findByRole('checkbox', { name: optionOf('price', 3).label.vi });
    last.scrollIntoView({ block: 'end' });
    await waitFor(async () => expect(last).toBeVisible());
    await waitFor(async () => expect(screen.getByRole('button', { name: dict.filters.apply })).toBeVisible());
  },
};
