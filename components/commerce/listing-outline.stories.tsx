import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { FILTERS_HIDDEN_COOKIE, QUIZ_CLOSED_COOKIE, readListingMarks } from '@/lib/products/listing-marks';
import { pageBoxHidden } from './collection-filters';
import { ListingOutline } from './listing-outline';

/** What this browser has hidden, as the list's own controls write it. */
const hide = ({ filters = false, quiz = false, powerBox = false }) => {
  document.cookie = `${FILTERS_HIDDEN_COOKIE}=${filters ? 1 : 0}; path=/`;
  document.cookie = `${QUIZ_CLOSED_COOKIE}=${quiz ? 1 : 0}; path=/`;
  pageBoxHidden.set(powerBox);
};

const meta = {
  title: 'Commerce/ListingOutline',
  component: ListingOutline,
  args: { marks: readListingMarks({ get: () => undefined }) },
  parameters: { layout: 'fullscreen' },
  beforeEach: () => {
    hide({});
    return () => hide({});
  },
} satisfies Meta<typeof ListingOutline>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The tiles on screen, by row. */
const rows = (root: HTMLElement) => {
  const tiles = [...root.querySelector('[class*="grid-cols-2"]')!.children].filter((tile) => tile.checkVisibility());
  return Object.values(Object.groupBy(tiles, (tile) => Math.round(tile.getBoundingClientRect().top))).map((row) => row!.length);
};

/**
 * What stands in for the product list between the tap and the answer, on desktop.
 *
 * @summary The product list's outline at 1440.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvasElement }) => expect(rows(canvasElement)).toEqual([3, 3, 3]),
};

/**
 * The same on a phone: the power box above the toolbar, and the quiz card's row after four lenses.
 *
 * @summary The product list's outline at 375.
 */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvasElement }) => expect(rows(canvasElement)).toEqual([2, 2, 1, 2, 2]),
};

/**
 * For a shopper who has hidden the filters: no column, and four cards in a row.
 *
 * @summary The outline at 1440 with the filters hidden.
 */
export const DesktopFiltersHidden: Story = {
  globals: { viewport: { value: 'desktop' } },
  beforeEach: () => hide({ filters: true }),
  play: async ({ canvasElement }) => expect(rows(canvasElement)).toEqual([4, 4, 4]),
};

/**
 * For a shopper who has closed the power box and the quiz card: neither is drawn, and eight lenses fill the page.
 *
 * @summary The outline at 375 with the power box and the quiz card closed.
 */
export const MobileCardsClosed: Story = {
  globals: { viewport: { value: 'mobile' } },
  beforeEach: () => hide({ quiz: true, powerBox: true }),
  play: async ({ canvasElement }) => expect(rows(canvasElement)).toEqual([2, 2, 2, 2]),
};
