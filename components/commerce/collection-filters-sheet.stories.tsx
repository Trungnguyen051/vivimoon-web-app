import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { CollectionFiltersSheet } from './collection-filters';

const dict = getDictionary('vi');
const PATH = '/vi/collection/all-lenses';
const { groups, powers } = (await mockCatalog.getListing())!;
const optionOf = (id: string, i = 0) => groups.find((g) => g.id === id)!.options[i];

/**
 * The product list's filters on a phone, fed by the mock Listing read: "Bộ lọc" opens the kit's
 * bottom Sheet (`1253:44173`, `1253:50001`) with the power box first, then the groups, and
 * "Áp dụng" fixed at the bottom.
 * Each story opens it; the sheet renders in a portal, outside the story's canvas.
 */
const meta = {
  title: 'Commerce/CollectionFiltersSheet',
  component: CollectionFiltersSheet,
  args: { dict, locale: 'vi', groups, powers },
  globals: { viewport: { value: 'mobile' } },
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: PATH, query: {} } } },
} satisfies Meta<typeof CollectionFiltersSheet>;
export default meta;

type Story = StoryObj<typeof meta>;

/** @summary The mobile sheet just opened: title, the power box, the groups, "Áp dụng" fixed at the bottom (1253:44173). */
export const TopMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.filters.sidebar.title }));
    // The sheet opens in a portal, outside the story's canvas.
    const dialog = await screen.findByRole('dialog', { name: dict.filters.sidebar.title });
    await waitFor(async () => expect(dialog).toBeVisible());
    await expect(screen.getByRole('region', { name: dict.filters.sidebar.yourRx.title })).toBeVisible();
    await waitFor(async () => expect(screen.getByRole('button', { name: dict.filters.apply })).toBeVisible());
  },
};

/** @summary The sheet scrolled to its last group, "Áp dụng" still fixed at the bottom (1253:50001). */
export const ScrolledMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.filters.sidebar.title }));
    const last = await screen.findByRole('checkbox', { name: optionOf('price', 3).label.vi });
    last.scrollIntoView({ block: 'end' });
    await waitFor(async () => expect(last).toBeVisible());
    await waitFor(async () => expect(screen.getByRole('button', { name: dict.filters.apply })).toBeVisible());
  },
};
