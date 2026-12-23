import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen } from 'storybook/test';
import { QrTransferView } from '@/app/[locale]/checkout/(flow)/qr/[code]/qr-transfer-view';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { accessories } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { lineKey } from '@/lib/cart/line-key';
import type { CartLine } from '@/lib/api/schemas/cart';
import type { PaymentOrder } from '@/lib/api/schemas/orders';

const dict = getDictionary('vi');
const t = dict.qrPayment;
const lens = (await mockCatalog.getProductBySlug('sandkiss'))!;
const variant = lens.variants[0];
const accessory = accessories.find((a) => a.variants.length > 1)!;
const rx = { sameBothEyes: false, left: { sph: 0 }, right: { sph: -0.5 } } as const;

const lines: CartLine[] = [
  {
    lineKey: lineKey(variant.id, rx), productId: lens.id, variantId: variant.id, name: lens.name, sku: variant.sku, unitPrice: variant.price * 2,
    currency: 'VND', quantity: 1, image: lens.images[0], purchaseUnit: 'pair', rx, lensLine: 'moisture', replacement: lens.replacement,
  },
  {
    lineKey: lineKey(variant.id, { sph: -2.5 }), productId: lens.id, variantId: variant.id, name: lens.name, sku: variant.sku, unitPrice: variant.price,
    currency: 'VND', quantity: 2, image: lens.images[0], purchaseUnit: 'single', rx: { sph: -2.5 }, lensLine: 'moisture', replacement: lens.replacement,
  },
  {
    lineKey: lineKey(accessory.variants[0].id), productId: accessory.id, variantId: accessory.variants[0].id, name: accessory.name, sku: accessory.variants[0].sku,
    variantLabel: accessory.variants[0].label, unitPrice: accessory.variants[0].price, currency: 'VND', quantity: 1, image: accessory.images[0],
  },
];

const PLACED = '2026-12-21T10:00:00Z';
const order = (status: 'pending' | 'expired'): PaymentOrder => ({
  id: 'o1', code: 'VVM-ABC123', status: 'placed', placedAt: PLACED,
  lines: lines.map((l) => ({ lineKey: l.lineKey, variantId: l.variantId, quantity: l.quantity, unitPrice: l.unitPrice, lineTotal: l.unitPrice * l.quantity, currency: 'VND' as const, purchaseUnit: l.purchaseUnit, rx: l.rx, variantLabel: l.variantLabel })),
  totals: { subtotal: 608_000, discount: 30_000, appliedVouchers: [], shipping: 0, total: 578_000, currency: 'VND' },
  address: { recipient: 'Nguyễn Văn A', phone: '0938 123 123', line1: 'xxx đường yy', ward: 'phường Đại Mỗ', province: 'thành phố Hà Nội' },
  payment: { method: 'qr', status, intent: { id: 'pi-1', method: 'qr', status, qrCode: 'vivimoon-qr:pi-1' } },
});
// The countdown reads 14:52 when the page opens: 8 seconds after placement.
const NOW = Date.parse(PLACED) + 8_000;

/**
 * The QR payment page from props, under the route's own padding; the order, its lines and the option label are what the server page reads.
 * Desktop: guest `1097:69079`, member `1098:77598`; mobile (both): `1135:9727`.
 *
 * @summary The QR page pending, expired and on a phone with "Xem thêm", at 1440 and 375.
 */
const meta = {
  title: 'Checkout/QrPage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/checkout/qr/VVM-ABC123' } } },
  /** `-m-6` undoes the preview's padding, so the page has the screen's full width, its own gutter only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  render: (args) => <QrTransferView order={args.order} lines={lines} shippingLabel="Hoả tốc (1-2 giờ)" now={NOW} locale="vi" dict={dict} />,
  args: { order: order('pending') },
  /** The view re-reads the clock every second; freezing it keeps the countdown at 14:52 for the baseline. */
  beforeEach: () => {
    const real = Date.now;
    Date.now = () => NOW;
    return () => { Date.now = real; };
  },
} satisfies Meta<{ order: PaymentOrder }>;
export default meta;

type Story = StoryObj<typeof meta>;

/** @summary The QR page waiting for the transfer at 1440: the "Mã QR" placeholder, the countdown, the two buttons and the order card (1097:69079). */
export const PendingDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(t.qrPlaceholder)).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.cancel })).toBeEnabled();
    await expect(canvas.getByRole('button', { name: t.paid })).toBeEnabled();
    await expect(canvas.getByText('Hoả tốc (1-2 giờ)')).toBeVisible();
  },
};

/** @summary An expired QR at 1440 (not drawn): the message instead of the code, "Tạo mã QR mới" beside "Huỷ đơn hàng". */
export const ExpiredDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { order: order('expired') },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('alert')).toHaveTextContent(t.expiredTitle);
    await expect(canvas.getByRole('button', { name: t.newQr })).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.cancel })).toBeVisible();
  },
};

/** @summary The QR page on a phone (375) against `1135:9727`: confirm above cancel, the order card below with "Xem thêm 1 sản phẩm". */
export const PendingMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Xem thêm 1 sản phẩm' })).toBeVisible();
  },
};

/** @summary The same phone page after "Xem thêm 1 sản phẩm": every line shown, the button reads "Thu gọn". */
export const PendingMobileExpanded: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Xem thêm 1 sản phẩm' }));
    await expect(canvas.getByRole('button', { name: t.showLess })).toBeVisible();
  },
};

/** @summary "Huỷ đơn hàng" at 1440 asks first in the kit's confirm pop-up: "Huỷ đơn hàng?" with "Bỏ qua" and a red "Huỷ đơn hàng" (the page is not drawn with it; owner, on #411). */
export const CancelConfirmDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: t.cancel }));
    await expect(await screen.findByRole('alertdialog')).toHaveTextContent(t.cancelTitle);
  },
};
