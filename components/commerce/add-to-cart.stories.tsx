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
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D4); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'padded', nextjs: { appDirectory: true } },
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
  quickMobile: { placement: 'quickMobile', viewport: 'mobile', column: 'w-[343px] max-w-[calc(100vw-2rem)]' },
  pageDesktop: { placement: 'page', viewport: 'desktop', column: 'ml-[700px] w-[680px]' },
  pageMobile: { placement: 'page', viewport: 'mobile', column: 'w-[343px] max-w-[calc(100vw-2rem)]' },
  sheet: { placement: 'sheet', viewport: 'mobile', column: 'w-[343px] max-w-[calc(100vw-2rem)]' },
} as const satisfies Record<string, { placement: BuyBoxPlacement; viewport: 'desktop' | 'mobile'; column: string }>;

const at = (place: keyof typeof PLACES, story: Story = {}): Story => {
  const { placement, viewport, column } = PLACES[place];
  return {
    ...story,
    args: { placement, ...story.args },
    globals: { viewport: { value: viewport } },
    decorators: [(Story) => <div data-column className={column}><Story /></div>],
  };
};

/** From the pair/single switch to the quantity buttons: one Tab stop for each grid and one for the hint (#455). Focus ends where it began, for the shot. */
const tabsPastThePowers = async ({ canvas, userEvent }: Pick<Parameters<NonNullable<Story['play']>>[0], 'canvas' | 'userEvent'>) => {
  const stops = [
    canvas.getByRole('group', { name: dict.rx.leftGrid }),
    canvas.getByRole('group', { name: dict.rx.rightGrid }),
    canvas.getByRole('button', { name: dict.rx.hint.title }),
    canvas.getByRole('button', { name: dict.common.decreaseQty }),
  ];
  canvas.getByRole('button', { name: dict.pdp.unitOptions.pair }).focus();
  for (const stop of stops) {
    await userEvent.tab();
    await expect(stop).toContainElement(document.activeElement as HTMLElement);
  }
  (document.activeElement as HTMLElement).blur();
};
const pair: Story = {
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: dict.pdp.unitOptions.pair })).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas.getByRole('group', { name: dict.rx.leftGrid })).toBeVisible();
    await expect(canvas.getByRole('group', { name: dict.rx.rightGrid })).toBeVisible();
    await tabsPastThePowers({ canvas, userEvent });
  },
};
/**
 * The page's column is 264px at 1024 wide (249 beside a scrollbar), 623 at 1383 and 624 at 1384, where two eyes of six chips first fit side by side: no
 * chip lies on another or leaves the column, and the labels stay in the switch (#555) and in the two buttons (#559).
 */
const pairInEveryColumn: Story = {
  play: async (context) => {
    const { canvas, canvasElement } = context;
    const column = canvasElement.querySelector<HTMLElement>('[data-column]')!;
    const box = (el: Element) => el.getBoundingClientRect();
    const [left, right] = [dict.rx.leftGrid, dict.rx.rightGrid].map((name) => canvas.getByRole('group', { name }));
    const buttons = [dict.common.buyNow, dict.common.addToCart].map((name) => canvas.getByRole('button', { name }));
    for (const [width, isSideBySide] of [[249, false], [264, false], [440, false], [623, false], [624, true]] as const) {
      column.style.width = `${width}px`;
      await expect(box(left).top === box(right).top).toBe(isSideBySide);
      const end = { left: isSideBySide ? box(right).left : box(column).right, right: box(column).right };
      for (const chip of left.children) await expect(box(chip).right).toBeLessThanOrEqual(end.left);
      for (const chip of right.children) await expect(box(chip).right).toBeLessThanOrEqual(end.right);
      for (const el of [...canvas.getByRole('group', { name: dict.pdp.buyAs }).children, ...buttons]) await expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth);
    }
    column.style.width = '';
    await pair.play!(context);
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
/** A phone has no hover: the hint opens on a tap. */
const hintTapped: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.pointer({ keys: '[TouchA]', target: canvas.getByRole('button', { name: dict.rx.hint.title }) });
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

/** @summary Desktop quick-add as it opens from a product card: the pair, both eyes on the first power (1095:20870). */
export const PairQuickDesktop = at('quickDesktop', pair);
/** @summary Check desktop quick-add after "Mua theo chiếc": one "Độ cận" grid and the label "Số lượng (chiếc)" (1095:22102). */
export const SingleQuickDesktop = at('quickDesktop', single);
/** @summary Check desktop quick-add for a shopper with a saved Default Rx: each eye opens on its own power. */
export const SavedPowerQuickDesktop = at('quickDesktop', savedPower);
/** @summary Check how desktop quick-add draws powers the read cannot sell now: pale, unpickable chips. */
export const DisabledChipsQuickDesktop = at('quickDesktop', disabledChips);
/** @summary Check the three power-choice lines a mouse pointer opens over desktop quick-add (1095:28257). */
export const HintOpenQuickDesktop = at('quickDesktop', hintOpen);
/** @summary Check desktop quick-add for a product with no Rx: price, quantity and both buttons, no unit and no chips. */
export const AccessoryQuickDesktop = at('quickDesktop', accessoryStory);

/** @summary Mobile quick-add as the bottom sheet opens: seven chips a row, grids stacked, buttons pinned (1127:1444). */
export const PairQuickMobile = at('quickMobile', pair);
/** @summary Check mobile quick-add after "Mua theo chiếc": one grid and "Số lượng (chiếc)" (1127:1969). */
export const SingleQuickMobile = at('quickMobile', single);
/** @summary Check mobile quick-add for a shopper with a saved Default Rx, as the product list's power box sets it. */
export const SavedPowerQuickMobile = at('quickMobile', savedPower);
/** @summary Check how the seven-a-row mobile grid draws powers the read cannot sell now. */
export const DisabledChipsQuickMobile = at('quickMobile', disabledChips);
/** @summary Check the hint a tap opens on a phone, above the link (1253:59786). */
export const HintOpenQuickMobile = at('quickMobile', hintTapped);
/** @summary Check mobile quick-add for a product with no Rx: quantity and the pinned buttons only. */
export const AccessoryQuickMobile = at('quickMobile', accessoryStory);

/** @summary The desktop product page's buy box beside the gallery: six chips a row, grids side by side, "Số lượng" (1095:26210). */
export const PairPageDesktop = at('pageDesktop', pairInEveryColumn);
/** @summary Check the desktop page after "Mua theo chiếc": one six-a-row grid under the switch. */
export const SinglePageDesktop = at('pageDesktop', single);
/** @summary Check the desktop page for a returning shopper: the saved powers already picked. */
export const SavedPowerPageDesktop = at('pageDesktop', savedPower);
/** @summary Check how the desktop page's wider grids draw powers the read cannot sell now. */
export const DisabledChipsPageDesktop = at('pageDesktop', disabledChips);
/** @summary Check the hint centred over its icon on the desktop page, opened by a mouse pointer. */
export const HintOpenPageDesktop = at('pageDesktop', hintOpen);

/** @summary The mobile product page's buy box under the Gift Box: grids stacked, six a row (1129:2463). */
export const PairPageMobile = at('pageMobile', pair);
/** @summary Check the mobile page after "Mua theo chiếc": one grid, label stays "Số lượng". */
export const SinglePageMobile = at('pageMobile', single);
/** @summary Check the mobile page for a returning shopper: the saved powers already picked. */
export const SavedPowerPageMobile = at('pageMobile', savedPower);
/** @summary Check how the mobile page's stacked grids draw powers the read cannot sell now. */
export const DisabledChipsPageMobile = at('pageMobile', disabledChips);
/** @summary Check the hint a tap opens on the mobile page, left-aligned to the link. */
export const HintOpenPageMobile = at('pageMobile', hintTapped);

/** @summary The "Chọn độ cận" sheet the mobile bar opens: grids stacked, "Mua ngay" and "Thêm vào giỏ" pinned (1129:4497). */
export const PairSheet = at('sheet', pair);
/** @summary Check the sheet after "Mua theo chiếc", with the page's choice carried in. */
export const SingleSheet = at('sheet', single);
/** @summary Check the sheet for a returning shopper: the saved powers already picked. */
export const SavedPowerSheet = at('sheet', savedPower);
/** @summary Check how the sheet draws powers the read cannot sell now, above the pinned buttons. */
export const DisabledChipsSheet = at('sheet', disabledChips);
/** @summary Check the hint a tap opens inside the sheet. */
export const HintOpenSheet = at('sheet', hintTapped);
