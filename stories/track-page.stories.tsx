import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { TrackOrderView } from '@/app/[locale]/orders/track/track-view';
import { withProducts } from '@/components/commerce/history-lines';
import { mockOrders } from '@/lib/api/resources/orders/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';

const dict = getDictionary('vi');
const t = dict.tracking;

/** `code` is what the shopper typed; `found` reads a seeded order and types its own code. */
type Args = { code: string; found: boolean };

/**
 * The order tracking page from its read, under the route's own padding. Desktop `1075:1297` (before), `1075:1384` (not
 * found); phone `1138:11635`, `1138:11706`. The result under the hero keeps its old look until the next ticket of #466.
 *
 * @summary The tracking page before a lookup, not found and found, at 1440 and 375.
 */
const meta = {
  title: 'Lookups/TrackOrderPage',
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/orders/track' } } },
  /** `-m-6` undoes the preview's padding: the hero's band runs edge to edge. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  loaders: [
    async ({ args }) => {
      if (!args.found) return { order: args.code ? null : undefined, lines: [] };
      // The tracking result is the public order: the owner's `actions` are not on it.
      const { actions: _actions, ...order } = (await mockOrders.get('order-seed-3'))!;
      return { order, lines: await withProducts(order.lines) };
    },
  ],
  render: (args, { loaded }) => (
    <TrackOrderView order={loaded.order} lines={loaded.lines} typed={loaded.order?.code ?? args.code} signedIn={false} locale="vi" dict={dict} />
  ),
  args: { code: '', found: false },
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use for the page before a lookup at 1440 (`1075:1297`). */
export const IdleDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(t.idle)).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.submitDesktop })).toBeVisible();
    await expect(canvas.queryByRole('link')).not.toBeInTheDocument();
  },
};

/** @summary Use for the page before a lookup on a phone (`1138:11635`). */
export const IdleMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(t.idle)).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.submit })).toBeVisible();
  },
};

/** What both widths show for a code that matches no order: the red circle, the Support link, the code still in the field. */
async function expectNotFound(canvas: Parameters<NonNullable<Story['play']>>[0]['canvas']) {
  const heading = canvas.getByRole('heading', { level: 2, name: t.notFoundTitle });
  await expect(heading).toBeVisible();
  const circle = heading.parentElement!.querySelector('[data-slot="empty-icon"]')!;
  await expect(getComputedStyle(circle).backgroundColor).toBe('rgb(255, 215, 215)');
  await expect(getComputedStyle(circle).color).toBe('rgb(212, 46, 46)');
  await expect(canvas.getByRole('link', { name: t.contactSupport })).toHaveAttribute('href', '/vi/support');
  await expect(canvas.getByRole('textbox', { name: t.code })).toHaveValue('#VV000000');
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
}

/** @summary Use for a code that matches no order at 1440 (`1075:1384`): the code stays in the field, support is linked. */
export const NotFoundDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { code: '#VV000000' },
  play: async ({ canvas }) => expectNotFound(canvas),
};

/** @summary Use for a code that matches no order on a phone (`1138:11706`). */
export const NotFoundMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  args: { code: '#VV000000' },
  play: async ({ canvas }) => expectNotFound(canvas),
};

async function expectFound(canvas: Parameters<NonNullable<Story['play']>>[0]['canvas'], code: string) {
  await expect(canvas.getByRole('heading', { level: 2, name: fill(dict.orders.card.code, { code }) })).toBeVisible();
  await expect(canvas.getByRole('textbox', { name: t.code })).toHaveValue(code);
}

/** @summary Use to check the found order under the new hero at 1440; the result's own look changes in the next ticket. */
export const FoundDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { found: true },
  play: async ({ canvas, loaded }) => expectFound(canvas, loaded.order.code),
};

/** @summary Use to check the found order under the new hero on a phone. */
export const FoundMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  args: { found: true },
  play: async ({ canvas, loaded }) => expectFound(canvas, loaded.order.code),
};
