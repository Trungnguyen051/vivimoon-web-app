import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, waitFor, within } from 'storybook/test';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useSessionStore } from '@/features/session/session-store';
import { useGuestRxStore } from '@/features/session/default-rx';
import { scrollsBeforeItCloses, swipeCloses } from '@/components/ui/drawer-play';
import { useCartStore } from '@/features/cart/cart-store';
import { ToastHost } from '@/features/toast/toast-host';
import { hintLetsGo } from './power-hint-play';
import { QuickAdd } from './quick-add';

const dict = getDictionary('vi');
/** A 6-month coloured lens with a sold count, as the frames draw Mocha Brown. */
const lens = (await mockCatalog.getProductBySlug('savage-gray'))!;

/**
 * Quick-add, fed by the mock read: the kit's Dialog on desktop (`1095:20870`, `1095:22102`) and its
 * Drawer on mobile (`1127:1444`, `1127:1969`). Each story taps the card's "Thêm vào giỏ";
 * quick-add renders in a portal, outside the story's canvas.
 */
const meta = {
  title: 'Commerce/QuickAdd',
  component: QuickAdd,
  args: { product: lens, locale: 'vi', dict, onSelect: fn() },
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D4); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'padded', nextjs: { appDirectory: true } },
  beforeEach: () => {
    useSessionStore.setState({ user: null, status: 'anonymous' });
    useGuestRxStore.setState({ rx: null, loaded: true });
  },
} satisfies Meta<typeof QuickAdd>;
export default meta;

type Story = StoryObj<typeof meta>;

type PlayContext = Parameters<NonNullable<Story['play']>>[0];

/** Escape on the open power hint closes the hint and leaves quick-add; nothing is left on screen for the shot. */
const escapeClosesOnlyTheHint = async ({ userEvent }: Pick<PlayContext, 'userEvent'>, quickAdd: HTMLElement) => {
  const hint = screen.getByRole('button', { name: dict.rx.hint.title });
  await userEvent.hover(hint);
  await waitFor(async () => expect(screen.getByRole('tooltip')).toBeVisible());
  await userEvent.keyboard('{Escape}');
  await waitFor(async () => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  await expect(quickAdd).toBeVisible();
  await userEvent.unhover(hint);
};

const opened = async ({ canvas, userEvent }: Pick<PlayContext, 'canvas' | 'userEvent'>) => {
  await userEvent.click(canvas.getByRole('button', { name: `${dict.common.addToCart} ${lens.name}` }));
  const quickAdd = await screen.findByRole('dialog', { name: dict.quickAdd.title });
  // Base UI focuses inside a frame after opening; wait for it, so nothing scrolls after the shot.
  await waitFor(async () => expect(quickAdd).toContainElement(document.activeElement as HTMLElement));
  // It fades in (#310); assert on what it shows only once it is fully shown.
  await waitFor(async () => expect(quickAdd).toBeVisible());
  return quickAdd;
};

const noPowerChosen = async () => {
  for (const name of [dict.rx.leftGrid, dict.rx.rightGrid]) {
    await expect(within(screen.getByRole('group', { name })).queryByRole('button', { pressed: true })).not.toBeInTheDocument();
  }
};

/** @summary Desktop quick-add as it opens: the gallery beside the buy box, a pair first with no power chosen, "Chi tiết" beside the name, "Mua ngay" and "Thêm vào giỏ" (1095:20870). */
export const DesktopPair: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, userEvent, args }) => {
    const quickAdd = await opened({ canvas, userEvent });
    await escapeClosesOnlyTheHint({ userEvent }, quickAdd);
    await hintLetsGo(userEvent, quickAdd);
    await expect(args.onSelect).toHaveBeenCalled();
    await expect(screen.getByRole('button', { name: dict.pdp.unitOptions.pair })).toHaveAttribute('aria-pressed', 'true');
    await noPowerChosen();
    await expect(screen.getByRole('link', { name: dict.collection.card.details })).toBeVisible();
    await expect(screen.getByRole('button', { name: dict.common.buyNow }).nextElementSibling).toHaveTextContent(dict.common.addToCart);
  },
};

/** @summary Desktop quick-add after "Mua theo chiếc": one "Độ cận" grid and "Số lượng (chiếc)" (1095:22102). */
export const DesktopSingle: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, userEvent }) => {
    await opened({ canvas, userEvent });
    await userEvent.click(screen.getByRole('button', { name: dict.pdp.unitOptions.single }));
    await expect(screen.getByRole('group', { name: dict.rx.power })).toBeVisible();
    await expect(screen.getByText(dict.pdp.quantityOf.single)).toBeVisible();
    await expect(screen.getByRole('button', { name: dict.common.buyNow })).toBeEnabled();
  },
};

/** @summary Mobile quick-add as it opens: the small picture, "Chi tiết", a pair first with no power chosen, "Mua ngay" and "Thêm vào giỏ" pinned (1127:1444). */
export const MobilePair: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas, userEvent }) => {
    const quickAdd = await opened({ canvas, userEvent });
    await expect(quickAdd).toHaveAttribute('data-slot', 'drawer-content');
    await escapeClosesOnlyTheHint({ userEvent }, quickAdd);
    await hintLetsGo(userEvent, quickAdd);
    await noPowerChosen();
    await expect(screen.getByRole('link', { name: dict.collection.card.details })).toBeVisible();
    await waitFor(async () => expect(screen.getByRole('button', { name: dict.common.buyNow })).toBeVisible());
  },
};

/** @summary Mobile quick-add after "Mua theo chiếc": one "Độ cận" grid, the buttons still pinned (1127:1969). */
export const MobileSingle: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas, userEvent }) => {
    await opened({ canvas, userEvent });
    await userEvent.click(screen.getByRole('button', { name: dict.pdp.unitOptions.single }));
    await expect(screen.getByRole('group', { name: dict.rx.power })).toBeVisible();
    await waitFor(async () => expect(screen.getByRole('button', { name: dict.common.addToCart })).toBeVisible());
  },
};

/** "Thêm vào giỏ" with no power chosen, with the site's toast host: quick-add stays open and nothing is added. */
const powerMissing = {
  // Waits for the toast: a test harness, not a use to copy.
  tags: ['!manifest'],
  decorators: [(Story) => <><Story /><ToastHost label={dict.common.notifications} closeLabel={dict.common.close} /></>],
  beforeEach: () => { useCartStore.setState({ lines: [], buyNowLine: null, hydrated: true }); },
  play: async ({ canvas, userEvent }) => {
    const quickAdd = await opened({ canvas, userEvent });
    await userEvent.click(within(quickAdd).getByRole('button', { name: dict.common.addToCart }));
    await waitFor(() => expect(screen.getByText(dict.pdp.needsRx)).toBeVisible());
    await expect(quickAdd).toBeVisible();
    await expect(screen.getByRole('group', { name: dict.rx.leftGrid })).toBeVisible();
    await expect(useCartStore.getState()).toMatchObject({ lines: [], buyNowLine: null });
  },
} satisfies Story;

/** @summary Check desktop quick-add's "Thêm vào giỏ" with no power chosen: it stays open and a black-edged toast asks for the powers (designer answer 18). */
export const PowerMissingDesktop: Story = { ...powerMissing, globals: { viewport: { value: 'desktop' } } };
/** @summary Check the same press in mobile quick-add: the sheet stays open under the toast (designer answer 18). */
export const PowerMissingMobile: Story = { ...powerMissing, globals: { viewport: { value: 'mobile' } } };

/** @summary Check on a small phone that quick-add closes by a swipe down, and that its long body scrolls first. */
export const SwipeClosesMobile: Story = {
  tags: ['!manifest'],
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas, userEvent }) => {
    const opener = canvas.getByRole('button', { name: `${dict.common.addToCart} ${lens.name}` });
    await swipeCloses(await opened({ canvas, userEvent }), opener);
    const sheet = await opened({ canvas, userEvent });
    // The height a 375 by 667 phone leaves it: 92% of the screen.
    sheet.style.maxHeight = '613px';
    await scrollsBeforeItCloses(sheet, opener);
  },
};
