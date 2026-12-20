import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { accessories } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useSessionStore } from '@/features/session/session-store';
import { useGuestRxStore } from '@/features/session/default-rx';
import type { Product } from '@/lib/types';
import { AddToCart } from './add-to-cart';
import type { BuyBoxPlacement } from './rx-selector';

const dict = getDictionary('vi');
const lens = (await mockCatalog.getProductBySlug('aqua-daily-clear'))!;
const kit = accessories[0];
/** An accessory as the buy box meets it: no Rx, so no unit and no powers. */
const accessory: Product = { ...lens, id: kit.id, name: kit.name, images: kit.images, variants: kit.variants, requiresRx: false, powers: [] };

/**
 * The buy box in its four places, fed by the mock read's powers: desktop quick-add (`1095:20870`),
 * mobile quick-add (`1127:1444`), the product page (`1095:26210`, `1129:2463`) and the mobile
 * "Chọn độ cận" sheet (`1129:4497`). Each story is drawn at its frame's width and column.
 */
const meta = {
  title: 'Commerce/AddToCart',
  component: AddToCart,
  args: { product: lens, locale: 'vi', dict, placement: 'page' },
  parameters: { layout: 'padded', nextjs: { appDirectory: true } },
  // No saved power unless a story sets one.
  beforeEach: () => {
    useSessionStore.setState({ user: null, status: 'anonymous' });
    useGuestRxStore.setState({ rx: null, loaded: true });
  },
} satisfies Meta<typeof AddToCart>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Each place: its placement, its frame's width and the column the frame gives the buy box, beside the gallery on desktop. */
const PLACES = {
  quickDesktop: { placement: 'quickDesktop', viewport: 'desktop', column: 'ml-[440px] w-[496px]' },
  quickMobile: { placement: 'quickMobile', viewport: 'mobile', column: 'w-[343px]' },
  pageDesktop: { placement: 'page', viewport: 'desktop', column: 'ml-[700px] w-[680px]' },
  pageMobile: { placement: 'page', viewport: 'mobile', column: 'w-[343px]' },
  sheet: { placement: 'sheet', viewport: 'mobile', column: 'w-[343px]' },
} as const satisfies Record<string, { placement: BuyBoxPlacement; viewport: 'desktop' | 'mobile'; column: string }>;

const at = (place: keyof typeof PLACES, story: Story = {}): Story => {
  const { placement, viewport, column } = PLACES[place];
  return {
    ...story,
    args: { placement, ...story.args },
    globals: { viewport: { value: viewport } },
    decorators: [(Story) => <div className={column}><Story /></div>],
  };
};

const pair: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: dict.pdp.unitOptions.pair })).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas.getByRole('group', { name: dict.rx.leftGrid })).toBeVisible();
    await expect(canvas.getByRole('group', { name: dict.rx.rightGrid })).toBeVisible();
  },
};
const single: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.pdp.unitOptions.single }));
    await expect(canvas.getByRole('group', { name: dict.rx.power })).toBeVisible();
    await expect(canvas.queryByRole('group', { name: dict.rx.leftGrid })).not.toBeInTheDocument();
  },
};
const savedPower: Story = {
  beforeEach: () => {
    useSessionStore.getState().setUser({ id: 'u1', name: 'Mai', phone: '0900000000', defaultRx: { left: -2.25, right: -3.75 } });
  },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole('button', { name: '2.25', pressed: true })).toHaveLength(1);
    await expect(canvas.getAllByRole('button', { name: '3.75', pressed: true })).toHaveLength(1);
  },
};
const disabledChips: Story = {
  play: async ({ canvas }) => {
    for (const chip of canvas.getAllByRole('button', { name: '3.5' })) await expect(chip).toBeDisabled();
    for (const chip of canvas.getAllByRole('button', { name: '1.25' })) await expect(chip).toBeEnabled();
  },
};
const hintOpen: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.hover(canvas.getByRole('button', { name: dict.rx.hint.title }));
    await expect(canvas.getByRole('tooltip')).toBeVisible();
  },
};
const accessoryStory: Story = {
  args: { product: accessory },
  play: async ({ canvas }) => {
    await expect(canvas.queryByRole('group', { name: dict.pdp.buyAs })).not.toBeInTheDocument();
    await expect(canvas.getByRole('button', { name: dict.common.addToCart })).toBeEnabled();
  },
};

/** @summary Desktop quick-add on a pair, the state it opens in (1095:20870). */
export const PairQuickDesktop = at('quickDesktop', pair);
/** @summary Desktop quick-add switched to one lens: one "Độ cận" grid (1095:22102). */
export const SingleQuickDesktop = at('quickDesktop', single);
/** @summary Desktop quick-add opening on a member's saved powers, one per eye. */
export const SavedPowerQuickDesktop = at('quickDesktop', savedPower);
/** @summary Desktop quick-add's chips the read marks not available, drawn disabled. */
export const DisabledChipsQuickDesktop = at('quickDesktop', disabledChips);
/** @summary Desktop quick-add with "Lưu ý khi chọn độ cận" hovered (1095:28257). */
export const HintOpenQuickDesktop = at('quickDesktop', hintOpen);
/** @summary Desktop quick-add for an accessory: no unit switch and no grid. */
export const AccessoryQuickDesktop = at('quickDesktop', accessoryStory);

/** @summary Mobile quick-add on a pair, seven chips a row and the grids stacked (1127:1444). */
export const PairQuickMobile = at('quickMobile', pair);
/** @summary Mobile quick-add switched to one lens (1127:1969). */
export const SingleQuickMobile = at('quickMobile', single);
/** @summary Mobile quick-add opening on a member's saved powers. */
export const SavedPowerQuickMobile = at('quickMobile', savedPower);
/** @summary Mobile quick-add's chips the read marks not available. */
export const DisabledChipsQuickMobile = at('quickMobile', disabledChips);
/** @summary Mobile quick-add with the hint open (1253:59786). */
export const HintOpenQuickMobile = at('quickMobile', hintOpen);
/** @summary Mobile quick-add for an accessory: quantity and the buttons only. */
export const AccessoryQuickMobile = at('quickMobile', accessoryStory);

/** @summary The desktop product page's buy box on a pair, six chips a row side by side (1095:26210). */
export const PairPageDesktop = at('pageDesktop', pair);
/** @summary The desktop product page's buy box on one lens. */
export const SinglePageDesktop = at('pageDesktop', single);
/** @summary The desktop product page's buy box on a member's saved powers. */
export const SavedPowerPageDesktop = at('pageDesktop', savedPower);
/** @summary The desktop product page's disabled chips. */
export const DisabledChipsPageDesktop = at('pageDesktop', disabledChips);
/** @summary The desktop product page's hint, hovered. */
export const HintOpenPageDesktop = at('pageDesktop', hintOpen);

/** @summary The mobile product page's buy box on a pair, the grids stacked (1129:2463). */
export const PairPageMobile = at('pageMobile', pair);
/** @summary The mobile product page's buy box on one lens. */
export const SinglePageMobile = at('pageMobile', single);
/** @summary The mobile product page's buy box on a member's saved powers. */
export const SavedPowerPageMobile = at('pageMobile', savedPower);
/** @summary The mobile product page's disabled chips. */
export const DisabledChipsPageMobile = at('pageMobile', disabledChips);
/** @summary The mobile product page's hint after a tap. */
export const HintOpenPageMobile = at('pageMobile', hintOpen);

/** @summary The "Chọn độ cận" sheet's buy box on a pair, buttons pinned at the bottom (1129:4497). */
export const PairSheet = at('sheet', pair);
/** @summary The sheet's buy box on one lens. */
export const SingleSheet = at('sheet', single);
/** @summary The sheet's buy box on a member's saved powers. */
export const SavedPowerSheet = at('sheet', savedPower);
/** @summary The sheet's disabled chips. */
export const DisabledChipsSheet = at('sheet', disabledChips);
/** @summary The sheet's hint, open. */
export const HintOpenSheet = at('sheet', hintOpen);
