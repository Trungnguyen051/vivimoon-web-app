import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useState } from 'react';
import { expect, screen, waitFor } from 'storybook/test';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { useSessionStore } from '@/features/session/session-store';
import { useGuestRxStore } from '@/features/session/default-rx';
import { useCartStore } from '@/features/cart/cart-store';
import { ToastHost } from '@/features/toast/toast-host';
import { chipPower } from '@/lib/products/rx-ranges';
import { Button } from '@/components/ui/button';
import { swipeCloses } from '@/components/ui/drawer-play';
import { hintLetsGo } from './power-hint-play';
import { LensViewer } from './lens-viewer';
import { PowerSheet, ProductBuyBox } from './product-buy-box';
import { useBuyBox } from './use-buy-box';

const dict = getDictionary('vi');
const lens = (await mockCatalog.getProductBySlug('savage-gray'))!;
const firstPower = chipPower(lens.powers.find((p) => p.available)!.sph);

/**
 * The product page's buy box with its phone parts (#390): the sticky bar (`1129:4487`), the
 * "Chọn độ cận" sheet (`1129:4497`) and the toast after an add (`1129:4827`), fed by the mock
 * read's Savage Gray. The page around them is the whole product page's story (#394).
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
    useCartStore.setState({ lines: [], hydrated: true });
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

/** The sheet opened by the bar, holding the page's choice. */
function OpenSheet({ closed = false }: { closed?: boolean }) {
  const box = useBuyBox(lens.powers);
  const [open, setOpen] = useState(!closed);
  return (
    <>
      {closed ? <Button tone="black" onClick={() => setOpen(true)}>{lens.name}</Button> : null}
      <PowerSheet open={open} onOpenChange={setOpen} product={lens} locale="vi" dict={dict} box={box} />
    </>
  );
}

/** @summary Use when a phone shopper taps the bar with the power grid off screen: the "Chọn độ cận" sheet with the page's choice, no "Chi tiết" (1129:4497). */
export const ChooseRxSheetMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => <OpenSheet />,
  play: async ({ canvasElement, userEvent }) => {
    const sheet = await waitFor(() => {
      const found = canvasElement.ownerDocument.querySelector<HTMLElement>('[role="dialog"]')!;
      expect(found).toContainElement(document.activeElement as HTMLElement);
      return found;
    });
    await hintLetsGo(userEvent, sheet);
    await expect(sheet).toHaveTextContent(dict.pdp.chooseRx);
    await expect(sheet).toHaveTextContent(lens.name);
    await expect(sheet).not.toHaveTextContent(dict.collection.card.details);
  },
};

/** @summary Check on a phone that a swipe down from its title closes the "Chọn độ cận" sheet. */
export const SwipeClosesMobile: Story = {
  tags: ['!manifest'],
  globals: { viewport: { value: 'mobile' } },
  render: () => <OpenSheet closed />,
  play: async ({ canvas, userEvent }) => {
    const opener = canvas.getByRole('button', { name: lens.name });
    await userEvent.click(opener);
    await swipeCloses(await screen.findByRole('dialog', { name: dict.pdp.chooseRx }), opener);
  },
};

/** The gallery above the buy box, with the site's toast host, so the add from the bar flies and toasts as on the page. */
const withGalleryAndToast: Story['decorators'] = [
  (Story) => (
    <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[624px_minmax(0,1fr)] lg:gap-14">
      <LensViewer images={lens.images} alt={lens.name} common={dict.common} />
      <div><Story /></div>
      <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
    </div>
  ),
];

/** @summary Check what a phone confirms after "Thêm vào giỏ" from the bar: the toast names the lens and both powers (1129:4827). */
export const AddedToastMobile: Story = {
  // Scrolls and waits for the grid observer to show the toast: a test harness, not a use to copy.
  tags: ['!manifest'],
  globals: { viewport: { value: 'mobile' } },
  decorators: withGalleryAndToast,
  play: async ({ canvas, userEvent }) => {
    // The bar acts on the page only while the power grid is on screen.
    canvas.getByRole('group', { name: dict.rx.leftGrid }).scrollIntoView({ block: 'center', behavior: 'instant' });
    await new Promise((settled) => requestAnimationFrame(() => requestAnimationFrame(settled)));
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
    await userEvent.click(canvas.getByRole('button', { name: dict.common.addToCart }));
    const message = fill(dict.pdp.added.pair, { name: lens.name, left: firstPower, right: firstPower });
    await waitFor(() => expect(canvas.getByText(message)).toBeVisible());
    await expect(document.querySelectorAll('[data-slot="toast"]')).toHaveLength(1);
    await expect(useCartStore.getState().lines).toHaveLength(1);
  },
};
