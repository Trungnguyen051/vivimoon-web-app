import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { scrollsBeforeItCloses, swipeCloses } from '@/components/ui/drawer-play';
import { CollectionFiltersSheet } from './collection-filters';

const dict = getDictionary('vi');
const PATH = '/vi/collection/all-lenses';
const { groups, powers } = (await mockCatalog.getListing())!;
const optionOf = (id: string, i = 0) => groups.find((g) => g.id === id)!.options[i];

/**
 * The product list's filters on a phone, fed by the mock Listing read: "Bộ lọc" opens the kit's
 * Drawer (`1253:44173`, `1253:50001`) with the power box first, then the groups, and
 * "Áp dụng" fixed at the bottom.
 * Each story opens it; the sheet renders in a portal, outside the story's canvas.
 */
const meta = {
  title: 'Commerce/CollectionFiltersSheet',
  component: CollectionFiltersSheet,
  args: { dict, locale: 'vi', groups, powers },
  globals: { viewport: { value: 'mobile' } },
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, nextjs: { appDirectory: true, navigation: { pathname: PATH, query: {} } } },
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
    const dialog = await screen.findByRole('dialog', { name: dict.filters.sidebar.title });
    // Base UI focuses the sheet's first control a frame after opening, and that focus scrolls the
    // list back to the top: scroll only once focus has landed, or a slow machine shoots the top (#379).
    await waitFor(async () => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    const last = screen.getByRole('checkbox', { name: optionOf('price', 3).label.vi });
    const apply = screen.getByRole('button', { name: dict.filters.apply });
    last.scrollIntoView({ block: 'end' });
    // toBeVisible ignores scroll clipping; the last option must sit above the fixed "Áp dụng" bar.
    await waitFor(async () => expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(apply.getBoundingClientRect().top));
    await waitFor(async () => expect(apply).toBeVisible());
  },
};

/** @summary Check on a phone that a swipe down closes the filters and drops what was not applied, as the X does, and that the long list scrolls first. */
export const SwipeClosesMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas, userEvent }) => {
    const t = dict.filters.sidebar;
    const open = async () => {
      await userEvent.click(canvas.getByRole('button', { name: t.title }));
      const sheet = await screen.findByRole('dialog', { name: t.title });
      await waitFor(() => expect(sheet).toContainElement(document.activeElement as HTMLElement));
      return sheet;
    };
    const pick = () => screen.getByRole('radio', { name: optionOf('material').label.vi });

    let sheet = await open();
    await userEvent.click(pick());
    await expect(pick()).toBeChecked();
    await swipeCloses(sheet, screen.getByRole('heading', { name: t.title }));

    sheet = await open();
    await expect(pick()).not.toBeChecked();
    // The height a 375 by 667 phone leaves it.
    sheet.style.maxHeight = '587px';
    await scrollsBeforeItCloses(sheet, screen.getByRole('region', { name: t.yourRx.title }).closest<HTMLElement>('.overflow-y-auto')!);
    (document.activeElement as HTMLElement).blur();
  },
};
