import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { withProducts } from '@/components/commerce/history-lines';
import { mockOrders } from '@/lib/api/resources/orders/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { TrackOrderView } from './track-view';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }), usePathname: () => '/vi/orders/track' }));

const dict = getDictionary('vi');
const CODE = 'VVM-SEED0003';

/** The page as the browser loads it, whole, for the code in its address. */
async function load(code = '') {
  cleanup();
  const order = code ? await mockOrders.lookUp(code, null) : undefined;
  render(<TrackOrderView order={order} lines={order ? await withProducts(order.lines) : []} typed={code} locale="vi" dict={dict} />);
}
/** Presses the button; the browser then loads the page anew, which jsdom does not. */
const search = () => fireEvent.submit(screen.getByRole('search'));
const found = () => screen.getByRole('heading', { name: fill(dict.orders.card.code, { code: CODE }) });
const notFound = () => screen.getByRole('heading', { name: dict.tracking.notFoundTitle });

beforeEach(() => sessionStorage.clear());

describe('the answer of a search, which a laptop has below its screen (B11)', () => {
  it.each([['found', CODE, found], ['not found', 'VVM-SAI', notFound]] as const)('takes the focus when the order is %s, and again for the same code', async (_what, code, answer) => {
    await load();
    for (let time = 0; time < 2; time++) {
      search();
      await load(code);
      expect(answer()).toHaveFocus();
    }
  });

  it.each([['found', CODE], ['not found', 'VVM-SAI']])('leaves the shopper at the top when the address already has the code, %s: from a link, or after a reload', async (_what, code) => {
    await load(code);
    expect(document.body).toHaveFocus();
    search();
    await load(code);
    await load(code);
    expect(document.body).toHaveFocus();
  });

  it('does not wait for a later page when what was sent holds no code', async () => {
    await load();
    search();
    await load();
    await load(CODE);
    expect(document.body).toHaveFocus();
  });
});
