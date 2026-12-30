import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor, within } from 'storybook/test';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { useSessionStore } from '@/features/session/session-store';
import { useGuestRxStore } from '@/features/session/default-rx';
import { useCartStore } from '@/features/cart/cart-store';
import { ToastHost } from '@/features/toast/toast-host';
import { chipPower } from '@/lib/products/rx-ranges';
import { hintLetsGo } from './power-hint-play';
import { LensViewer } from './lens-viewer';
import { ProductBuyBox } from './product-buy-box';

const dict = getDictionary('vi');
const lens = (await mockCatalog.getProductBySlug('savage-gray'))!;
const firstPower = chipPower(lens.powers.find((p) => p.available)!.sph);

/**
 * The product page's buy box with its phone parts (#390): the sticky bar (`1129:4487`) and the
 * toast after an add (`1129:4827`) or a press with a power missing, fed by the mock read's Savage Gray. The page around them is the whole product page's story (#394).
 */
const meta = {
  title: 'Commerce/ProductBuyBox',
  component: ProductBuyBox,
  args: { product: lens, locale: 'vi', dict },
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D4); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'padded', nextjs: { appDirectory: true } },
  beforeEach: () => {
    useSessionStore.setState({ user: null, status: 'anonymous' });
    useGuestRxStore.setState({ rx: null, loaded: true });
    useCartStore.setState({ lines: [], buyNowLine: null, hydrated: true });
  },
} satisfies Meta<typeof ProductBuyBox>;
export default meta;

type Story = StoryObj<typeof meta>;

/** @summary Check how a phone reaches the buttons from anywhere on the product page: the bar fixed to the bottom (1129:4487). */
export const StickyBarMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    const bar = canvas.getByRole('button', { name: dict.common.buyNow }).parentElement!;
    await expect(getComputedStyle(bar).position).toBe('fixed');
    await expect(bar).toContainElement(canvas.getByRole('button', { name: dict.common.addToCart }));
  },
};

/** @summary Check that a desktop needs no bar: the buttons stay under the quantity, beside the gallery (1095:26210). */
export const NoBarDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  decorators: [(Story) => <div className="ml-[700px] w-[680px]"><Story /></div>],
  play: async ({ canvas, canvasElement, userEvent }) => {
    await hintLetsGo(userEvent, canvasElement);
    await expect(getComputedStyle(canvas.getByRole('button', { name: dict.common.buyNow }).parentElement!).position).toBe('static');
  },
};

/** The gallery above the buy box, with the site's toast host, so an add flies and toasts as on the page. */
const withGalleryAndToast: Story['decorators'] = [
  (Story) => (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[624px_minmax(0,1fr)] lg:gap-14">
      <LensViewer images={lens.images} alt={lens.name} common={dict.common} />
      <div><Story /></div>
      <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
    </div>
  ),
];

type Play = Pick<Parameters<NonNullable<Story['play']>>[0], 'canvas' | 'userEvent'>;

/** Chooses the first power the lens offers for both eyes. */
const pickPair = async ({ canvas, userEvent }: Play) => {
  for (const name of [dict.rx.leftGrid, dict.rx.rightGrid]) {
    await userEvent.click(within(canvas.getByRole('group', { name })).getByRole('button', { name: firstPower }));
  }
};

/** Presses "Thêm vào giỏ" with no power chosen: the grids scroll into view, the toast asks for the powers and the cart stays empty. */
const asksForPowers = async ({ canvas, userEvent }: Play) => {
  await userEvent.click(canvas.getByRole('button', { name: dict.common.addToCart }));
  await waitFor(() => expect(canvas.getByText(dict.pdp.needsRx)).toBeVisible());
  const top = () => canvas.getByRole('group', { name: dict.rx.leftGrid }).getBoundingClientRect().top;
  let last = NaN;
  // The page scrolls smoothly: wait until the grids stand still on screen.
  await waitFor(() => {
    const before = last;
    last = top();
    expect(last).toBe(before);
    expect(last).toBeGreaterThan(0);
    expect(last).toBeLessThan(window.innerHeight / 2);
  });
  await expect(useCartStore.getState()).toMatchObject({ lines: [], buyNowLine: null });
};

/** @summary Check a phone's "Thêm vào giỏ" with no power chosen, pressed from the gallery: the page scrolls to the grids and a black-edged toast asks for the powers (designer answer 18). */
export const PowerMissingMobile: Story = {
  tags: ['!manifest'],
  globals: { viewport: { value: 'mobile' } },
  decorators: withGalleryAndToast,
  play: asksForPowers,
};

/** @summary Check the same press on a desktop: the toast asks for the powers and nothing is added (designer answer 18). */
export const PowerMissingDesktop: Story = {
  tags: ['!manifest'],
  globals: { viewport: { value: 'desktop' } },
  decorators: withGalleryAndToast,
  play: asksForPowers,
};

/** @summary Check what a phone confirms after "Thêm vào giỏ" from the bar: the toast names the lens and both powers (1129:4827). */
export const AddedToastMobile: Story = {
  // Waits for the toast: a test harness, not a use to copy.
  tags: ['!manifest'],
  globals: { viewport: { value: 'mobile' } },
  decorators: withGalleryAndToast,
  play: async ({ canvas, userEvent }) => {
    await pickPair({ canvas, userEvent });
    await userEvent.click(canvas.getByRole('button', { name: dict.common.addToCart }));
    const message = fill(dict.pdp.added.pair, { name: lens.name, left: firstPower, right: firstPower });
    await waitFor(() => expect(canvas.getByText(message)).toBeVisible());
    await expect(useCartStore.getState().lines).toHaveLength(1);
  },
};

/** @summary Check what a desktop confirms after "Thêm vào giỏ": the same toast, top right (2520:67628 in 1095:23239; spec #526). */
export const AddedToastDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  decorators: withGalleryAndToast,
  // Waits for the toast: a test harness, not a use to copy.
  tags: ['!manifest'],
  play: async ({ canvas, userEvent }) => {
    await pickPair({ canvas, userEvent });
    await userEvent.click(canvas.getByRole('button', { name: dict.common.addToCart }));
    const message = fill(dict.pdp.added.pair, { name: lens.name, left: firstPower, right: firstPower });
    await waitFor(() => expect(canvas.getByText(message)).toBeVisible());
    await expect(document.querySelectorAll('[data-slot="toast"]')).toHaveLength(1);
    await expect(useCartStore.getState().lines).toHaveLength(1);
  },
};
