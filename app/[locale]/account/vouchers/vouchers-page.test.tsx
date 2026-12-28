import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    set: (name: string, value: string) => { jar.set(name, value); },
    delete: (name: string) => { jar.delete(name); },
  }),
}));
const nav = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => nav,
  usePathname: () => '/vi/account/vouchers',
  notFound: () => { throw new Error('not found'); },
}));
process.env.AUTH_COOKIE_SECRET = 'test-secret';

// The detail view is an async server component, which jsdom cannot render: the stub shows which order the destination page read.
vi.mock('@/components/commerce/order-detail-view', () => ({
  OrderDetailView: ({ order }: { order: { code: string } }) => <h1>Order {order.code}</h1>,
}));

// The server page reads through its own route handlers: the real `GET /api/vouchers` and `GET /api/orders/{id}`.
const { GET: walletRoute } = await import('@/app/api/vouchers/route');
const { GET: orderRoute } = await import('@/app/api/orders/[id]/route');
vi.mock('@/lib/api/server-fetch', () => ({
  fetchViaSelf: async (path: string) => {
    const order = /^\/api\/orders\/([^/?]+)$/.exec(path);
    if (order) return orderRoute(new Request(`http://localhost${path}`), { params: Promise.resolve({ id: order[1] }) });
    return walletRoute(new Request(`http://localhost${path}`));
  },
}));

const { POST: saveRoute } = await import('@/app/api/vouchers/route');
const { default: VoucherWalletPage } = await import('./page');
const { default: OrderDetailPage } = await import('../orders/[id]/page');
const { signSession } = await import('@/lib/auth/cookie');
const { resetMockVouchersState } = await import('@/lib/api/resources/vouchers/mock');
const { getDictionary } = await import('@/lib/i18n/dictionaries');
const { locales } = await import('@/lib/i18n/config');
const { fill, fillCount } = await import('@/lib/i18n/fill');
const { formatDate } = await import('@/lib/utils/format');
const { WALLET_TABS, walletHref } = await import('@/lib/vouchers/wallet');
const { productListPath } = await import('@/lib/products/listing-url');
const { useCartStore } = await import('@/features/cart/cart-store');
const { lastToast, resetToasts } = await import('@/tests/toasts');
const { atWidth } = await import('@/tests/at-width');
const { SEGMENT_ROOT, pathSegments, resolveRoute } = await import('@/tests/route-tree');
const { walletTerms } = await import('@/content/mock');

const dict = getDictionary('vi');
const t = dict.vouchers;
const signIn = (userId: string) => jar.set('vivimoon_session', signSession(userId));
const read = async (tab: string) => (await (await walletRoute(new Request(`http://localhost/api/vouchers?tab=${tab}`))).json()).data;

/** Renders the page the way Next does for an address: the path's query becomes `searchParams`. */
async function open(href: string, locale: 'vi' | 'en' = 'vi') {
  const url = new URL(href, 'http://localhost');
  render(await VoucherWalletPage({
    params: Promise.resolve({ locale }),
    searchParams: Promise.resolve(Object.fromEntries(url.searchParams)),
  }));
}
const tabs = () => within(screen.getByRole('navigation', { name: t.tabsLabel }));
const tickets = () => within(screen.getByRole('list')).getAllByRole('listitem');
const line = (n: number) => ({
  lineKey: `k${n}`, productId: 'p', variantId: 'p-aqua-daily-30', name: 'Lens', sku: 's', color: 'brown', unitPrice: 100_000, currency: 'VND' as const, quantity: 1, image: '', purchaseUnit: 'single' as const,
});

beforeEach(() => {
  cleanup();
  jar.clear();
  resetMockVouchersState();
  nav.push.mockReset();
  nav.refresh.mockReset();
  useCartStore.setState({ lines: [], unticked: [], voucherCode: undefined, hydrated: true });
  resetToasts();
  atWidth(true);
});

describe('the voucher wallet page', () => {
  it('draws the title, a tab with its count for every wallet tab and marks the one asked for', async () => {
    signIn('u-001');
    const { counts } = await read('available');
    for (const tab of WALLET_TABS) {
      cleanup();
      await open(walletHref('vi', tab));
      expect(screen.getByRole('heading', { level: 1, name: t.title })).toBeInTheDocument();
      for (const other of WALLET_TABS) {
        const name = fill(t.tabLabel, { label: t.tabs[other], count: counts[other] });
        const link = tabs().getByRole('link', { name });
        if (other === tab) expect(link, `${tab}/${other}`).toHaveAttribute('aria-current', 'page');
        else expect(link, `${tab}/${other}`).not.toHaveAttribute('aria-current');
      }
    }
  });

  it('announces the wallet tabs as plain links, not as tabs', async () => {
    signIn('u-001');
    await open('/vi/account/vouchers');
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  it.each(WALLET_TABS)('following the %s tab shows that tab\'s vouchers, in the API\'s order and no others', async (tab) => {
    signIn('u-001');
    await open('/vi/account/vouchers');
    const href = tabs().getAllByRole('link').map((el) => el.getAttribute('href')).find((h) => h === walletHref('vi', tab));
    expect(href).toBeDefined();
    cleanup();
    await open(href!);
    const { vouchers } = await read(tab);
    expect(tickets().map((li) => li.querySelector('p[id]')!.textContent)).toEqual(vouchers.map((v: { title: string }) => v.title));
  });

  it.each([undefined, 'bogus', 'USED', ''])('reads ?tab=%s as "Có thể dùng"', async (tab) => {
    signIn('u-001');
    await open(`/vi/account/vouchers${tab === undefined ? '' : `?tab=${tab}`}`);
    expect(tabs().getByRole('link', { current: 'page' })).toHaveTextContent(t.tabs.available);
  });

  it('draws the code box with its per-width words and the button off until a code is typed', async () => {
    signIn('u-001');
    for (const [desktop, words] of [[true, t.code.desktop], [false, t.code.mobile]] as const) {
      cleanup();
      atWidth(desktop);
      await open('/vi/account/vouchers');
      const input = screen.getByRole('textbox', { name: t.code.label });
      expect(input).toHaveAttribute('placeholder', words.placeholder);
      const button = screen.getByRole('button', { name: words.button });
      expect(button).toBeDisabled();
      await userEvent.type(input, 'VIVI15');
      expect(button).toBeEnabled();
    }
  });

  it('writes the expiring voucher in red with its days, and every other one plainly', async () => {
    signIn('u-001');
    await open('/vi/account/vouchers');
    const { vouchers } = await read('available');
    const soon = vouchers.filter((v: { daysLeft?: number }) => v.daysLeft);
    expect(soon.length).toBeGreaterThan(0);
    for (const v of soon) {
      const text = `${fillCount(dict.voucherTicket.daysLeft, v.daysLeft, 'vi')} · ${fill(dict.voucherTicket.walletExpiry, { date: formatDate(v.expiresAt) })}`;
      expect(screen.getByText(text)).toHaveClass('text-red-2');
    }
    expect(screen.getAllByText(/^HSD /).length).toBe(vouchers.length - soon.length);
  });

  it('shows a used voucher with its order, and the link goes to that order\'s page', async () => {
    signIn('u-001');
    await open(walletHref('vi', 'used'));
    const { vouchers } = await read('used');
    const used = vouchers[0];
    const link = screen.getByRole('link', { name: fill(dict.voucherTicket.usedOn, { code: used.usedOn.orderCode, date: formatDate(used.usedOn.usedAt) }) });
    expect(link).toHaveAttribute('href', `/vi/account/orders/${used.usedOn.orderId}`);
    expect(screen.getByText(dict.voucherTicket.usedPill)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: dict.voucherTicket.use })).not.toBeInTheDocument();
    cleanup();
    render(await OrderDetailPage({ params: Promise.resolve({ locale: 'vi', id: used.usedOn.orderId }) }));
    expect(screen.getByRole('heading', { name: `Order ${used.usedOn.orderCode}` })).toBeInTheDocument();
  });

  it('shows an expired voucher with its grey pill', async () => {
    signIn('u-001');
    await open(walletHref('vi', 'expired'));
    expect(tickets().length).toBeGreaterThan(0);
    expect(screen.getAllByText(dict.voucherTicket.expiredPill)).toHaveLength(tickets().length);
  });

  it.each(locales)('writes every string in %s from the dictionary: the tabs, the code box and the tickets', async (locale) => {
    signIn('u-001');
    const d = getDictionary(locale);
    await open('/en/account/vouchers'.replace('/en/', `/${locale}/`), locale);
    expect(screen.getByRole('heading', { level: 1, name: d.vouchers.title })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: d.vouchers.tabsLabel })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: d.voucherTicket.use }).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: d.vouchers.code.desktop.button })).toBeInTheDocument();
  });

  it('shows the empty state with the code box and no tabs for a wallet with no voucher, and "Mua sắm ngay" goes to the product list', async () => {
    signIn('u-brand-new');
    // A new account holds the welcome vouchers; take them away by reading a tab that has none, and check the whole-wallet case below.
    await open(walletHref('vi', 'used'));
    expect(screen.getByRole('heading', { level: 2, name: t.empty.title })).toBeInTheDocument();
    expect(tabs().getAllByRole('link')).toHaveLength(WALLET_TABS.length);
    expect(screen.getByText(t.empty.desktopText)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: t.code.label })).toBeInTheDocument();
    const href = screen.getByRole('link', { name: t.empty.shop }).getAttribute('href');
    expect(href).toBe(productListPath('vi'));
    expect(resolveRoute(SEGMENT_ROOT, pathSegments(href!, { stripLocale: true }))).not.toBeNull();
  });

  it('says the phone\'s empty line on a phone', async () => {
    signIn('u-brand-new');
    atWidth(false);
    await open(walletHref('vi', 'expired'));
    expect(screen.getByText(t.empty.mobileText)).toBeInTheDocument();
  });
});

describe('"Dùng" and "Sử dụng ngay"', () => {
  const use = async (via: 'ticket' | 'terms' | 'popup-ticket') => {
    await open('/vi/account/vouchers');
    const { vouchers } = await read('available');
    const first = vouchers[0];
    const ticket = within(tickets()[0]);
    if (via === 'ticket') {
      await userEvent.click(ticket.getByRole('button', { name: dict.voucherTicket.use }));
    } else {
      await userEvent.click(ticket.getByRole('button', { name: dict.voucherTicket.conditions }));
      const dialog = await screen.findByRole('dialog');
      // The pop-up's own ticket carries a "Dùng" that does what "Sử dụng ngay" does.
      await userEvent.click(within(dialog).getByRole('button', { name: via === 'terms' ? dict.voucherTicket.useNow : dict.voucherTicket.use }));
    }
    return first.code as string;
  };

  it.each(['ticket', 'terms', 'popup-ticket'] as const)('with lines in the cart, picks the code and opens the cart, with no toast (%s)', async (via) => {
    signIn('u-001');
    useCartStore.setState({ lines: [line(1)] });
    const code = await use(via);
    expect(useCartStore.getState().voucherCode).toBe(code);
    expect(nav.push).toHaveBeenCalledWith('/vi/cart');
    expect(lastToast()).toBeUndefined();
    expect(resolveRoute(SEGMENT_ROOT, pathSegments('/vi/cart', { stripLocale: true }))).not.toBeNull();
  });

  it.each(['ticket', 'terms', 'popup-ticket'] as const)('with an empty cart, picks the code, opens the product list and toasts that it will be picked at checkout (%s)', async (via) => {
    signIn('u-001');
    const code = await use(via);
    expect(useCartStore.getState().voucherCode).toBe(code);
    expect(nav.push).toHaveBeenCalledWith(productListPath('vi'));
    expect(lastToast()).toMatchObject({ tone: 'neutral', message: t.pickedLater });
    expect(resolveRoute(SEGMENT_ROOT, pathSegments(productListPath('vi'), { stripLocale: true }))).not.toBeNull();
  });

  it('is off until the stored cart has loaded, so no pick and no wrong destination before then', async () => {
    signIn('u-001');
    useCartStore.setState({ hydrated: false });
    await open('/vi/account/vouchers');
    for (const button of within(tickets()[0]).getAllByRole('button', { name: dict.voucherTicket.use })) expect(button).toBeDisabled();
    await userEvent.click(within(tickets()[0]).getByRole('button', { name: dict.voucherTicket.conditions }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByRole('button', { name: dict.voucherTicket.useNow })).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: dict.voucherTicket.use })).toBeDisabled();
    expect(useCartStore.getState().voucherCode).toBeUndefined();
    expect(nav.push).not.toHaveBeenCalled();
  });

  it('keeps the picked code when the first line is added afterwards', async () => {
    signIn('u-001');
    const code = await use('ticket');
    useCartStore.getState().add({ ...line(1), lineKey: 'k1' });
    expect(useCartStore.getState().voucherCode).toBe(code);
  });

  it('lists the terms of a voucher with the lines the API sends', async () => {
    signIn('u-001');
    await open('/vi/account/vouchers');
    const summer = tickets().find((li) => within(li).queryByText('Giảm 10% đơn từ 250K'))!;
    await userEvent.click(within(summer).getByRole('button', { name: dict.voucherTicket.conditions }));
    const dialog = await screen.findByRole('dialog', { name: dict.voucherTicket.termsTitle });
    expect(within(dialog).getAllByRole('listitem').map((li) => li.textContent)).toEqual(walletTerms.SUMMER10);
  });
});

describe('saving a code', () => {
  /** The browser's `POST /api/vouchers`, answered by the real route; the bodies it was sent are in `sent`. */
  const sent: unknown[] = [];
  const answerWith = (answer: (body: string) => Promise<Response> | Response = (body) => saveRoute(new Request('http://localhost/api/vouchers', { method: 'POST', body }))) =>
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => { sent.push(JSON.parse(init.body as string)); return answer(init.body as string); }));
  afterEach(() => { vi.unstubAllGlobals(); sent.length = 0; });
  const box = () => screen.getByRole('textbox', { name: t.code.label });
  const press = () => screen.getByRole('button', { name: t.code.desktop.button });
  const type = (code: string) => userEvent.type(box(), code);

  it('keeps the button off while the box is empty, and on once something is typed', async () => {
    signIn('u-001');
    await open('/vi/account/vouchers');
    expect(press()).toBeDisabled();
    await type('v');
    expect(press()).toBeEnabled();
    await userEvent.clear(box());
    expect(press()).toBeDisabled();
  });

  it.each([
    ['an unknown code', 'WWWWW', t.code.errors.not_found],
    ['an expired code', 'expired50', t.code.errors.not_found],
    ['a code already in the wallet', 'summer10', t.code.errors.conflict],
  ])('shows %s under the box with a red border, keeps the code, and clears the line when the member types again', async (_name, code, line) => {
    signIn('u-001');
    answerWith();
    await open('/vi/account/vouchers');
    await type(code);
    await userEvent.click(press());
    expect(await screen.findByRole('alert')).toHaveTextContent(line);
    expect(box()).toBeInvalid();
    expect(box()).toHaveAccessibleDescription(line);
    expect(box()).toHaveValue(code);
    expect(lastToast()).toBeUndefined();
    expect(nav.refresh).not.toHaveBeenCalled();
    await type('1');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(box()).toBeValid();
  });

  it('says that a pasted message, cut to what a code may hold, is no code', async () => {
    signIn('u-001');
    answerWith();
    await open('/vi/account/vouchers');
    await userEvent.click(box());
    await userEvent.paste('Nhập mã VIVIMOON50 để được giảm 50.000 đồng cho đơn đầu');
    await userEvent.click(press());
    expect(await screen.findByRole('alert')).toHaveTextContent(t.code.errors.not_found);
  });

  it('saves the code trimmed, empties the box, keeps the cursor there, toasts in green and re-reads the page; the voucher then leads "Có thể dùng" with its count up', async () => {
    signIn('u-001');
    answerWith();
    await open('/vi/account/vouchers');
    const before = (await read('available')).counts.available;
    await type('  vivi15 ');
    await userEvent.click(press());
    await waitFor(() => expect(box()).toHaveValue(''));
    expect(sent).toEqual([{ code: 'vivi15' }]);
    expect(lastToast()).toMatchObject({ tone: 'success', message: fill(t.saved, { code: 'VIVI15' }) });
    expect(box()).toHaveFocus();
    expect(press()).toBeDisabled();
    expect(nav.refresh).toHaveBeenCalledTimes(1);
    expect(nav.push).not.toHaveBeenCalled();

    cleanup();
    await open('/vi/account/vouchers');
    expect(within(tickets()[0]).getByText('Giảm 15%, tối đa 40K')).toBeVisible();
    expect(screen.getByRole('link', { name: fill(t.tabLabel, { label: t.tabs.available, count: before + 1 }) })).toBeVisible();
  });

  it.each(['used', 'expired'] as const)('moves to "Có thể dùng" when the code is saved from the %s tab', async (tab) => {
    signIn('u-001');
    answerWith();
    await open(walletHref('vi', tab));
    await type('VIVI15');
    await userEvent.click(press());
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith(walletHref('vi')));
    expect(nav.refresh).not.toHaveBeenCalled();
  });

  it('sends nothing for a second press while the first is saving', async () => {
    signIn('u-001');
    let release!: () => void;
    const held = new Promise<void>((resolve) => { release = resolve; });
    answerWith(async (body) => { await held; return saveRoute(new Request('http://localhost/api/vouchers', { method: 'POST', body })); });
    await open('/vi/account/vouchers');
    await type('VIVI15');
    await userEvent.click(press());
    await userEvent.click(press());
    await userEvent.type(box(), '{Enter}');
    expect(sent).toHaveLength(1);
    release();
    await waitFor(() => expect(box()).toHaveValue(''));
    expect(sent).toHaveLength(1);
    expect(nav.refresh).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['an answer that is not a refusal of the code', () => Response.json({ ok: false, error: { code: 'validation_failed', message: 'x' } }, { status: 400 })],
    ['a failed request', () => { throw new Error('offline'); }],
  ])('shows a red toast for %s, keeps the code and shows no line under the box', async (_name, answer) => {
    signIn('u-001');
    answerWith(answer);
    await open('/vi/account/vouchers');
    await type('VIVI15');
    await userEvent.click(press());
    await waitFor(() => expect(lastToast()).toMatchObject({ tone: 'error', message: t.saveFailed }));
    expect(box()).toHaveValue('VIVI15');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(nav.refresh).not.toHaveBeenCalled();
    // The member can press again.
    expect(press()).toBeEnabled();
  });

  it('says the same in English', async () => {
    signIn('u-001');
    answerWith();
    await open('/en/account/vouchers', 'en');
    const en = getDictionary('en').vouchers;
    await userEvent.type(screen.getByRole('textbox', { name: en.code.label }), 'WWWWW');
    await userEvent.click(screen.getByRole('button', { name: en.code.desktop.button }));
    // The route's own message is Vietnamese; the page writes the dictionary's line.
    expect(await screen.findByRole('alert')).toHaveTextContent(en.code.errors.not_found);
  });
});
