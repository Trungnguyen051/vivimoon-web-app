import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Header } from '@/components/layout/header';
import { homePath, locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import type { CartLine } from '@/features/cart/cart.types';
import { useAuthStore } from '@/features/auth/auth-store';
import { useSessionStore } from '@/features/session/session-store';
import { ToastHost } from '@/features/toast/toast-host';
import { resetToasts } from '@/tests/toasts';
import { atWidth } from '@/tests/at-width';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { mockSearch } from '@/lib/api/resources/search/mock';

/** The product menu as the shell hands it over: the catalog's product-menu read. */
const MENU = await mockCatalog.getProductMenu();
/** What the search panel opens with, as the shell hands it over: Search's opening-content read. */
const OPENING = await mockSearch.getOpeningContent('vi');

/**
 * Sign-out, through the confirm (spec #343, "Testing Decisions"): driven from the Account Menu,
 * the way a member reaches it from any page, with the real dictionary and a mocked network.
 * Where the shopper ends depends only on the page they are on, so the page is what varies.
 */
const nav = vi.hoisted(() => ({ path: '/vi/about', push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({
  usePathname: () => nav.path,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: nav.push, refresh: nav.refresh }),
}));

const USER = { id: 'u-001', name: 'Nguyễn Minh Anh', phone: '0912345678', dob: '1998-04-12' };
const LINE: CartLine = {
  lineKey: 'l-1', productId: 'p-1', variantId: 'v-1', name: 'Aqua Daily', sku: 'SKU1',
  unitPrice: 125_000, currency: 'VND', quantity: 2,
};
const ok = (data: unknown) => new Response(JSON.stringify({ ok: true, data }), { headers: { 'content-type': 'application/json' } });
const fail = () => new Response(JSON.stringify({ ok: false, error: { code: 'internal', message: 'boom' } }), { status: 500 });

function network(logout: () => Response = () => ok(null)) {
  const fetchMock = vi.fn(async (path: string) => {
    if (path === '/api/auth/logout') return logout();
    if (path === '/api/loyalty') return fail();
    if (path === '/api/vouchers') return fail();
    throw new Error(`unexpected ${path}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
const signedOut = (fetchMock: ReturnType<typeof network>) => fetchMock.mock.calls.some(([path]) => path === '/api/auth/logout');

/** Opens the menu on `path` and taps "Đăng xuất"; returns the confirm. */
async function askToSignOut(locale: Locale = 'vi', path = `/${locale}/about`, tap: (row: HTMLElement) => unknown = userEvent.click) {
  nav.path = path;
  const dict = getDictionary(locale);
  render(
    <>
      <Header locale={locale} dict={dict} menu={MENU} opening={OPENING} />
      <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
    </>,
  );
  await userEvent.click(screen.getByRole('button', { name: dict.account.title }));
  const menu = await screen.findByRole('dialog');
  await tap(within(menu).getByRole('button', { name: dict.accountMenu.rows['sign-out'] }));
  const confirm = await screen.findByRole('alertdialog', { name: dict.accountMenu.signOut.title });
  return { dict, confirm: within(confirm) };
}

beforeEach(() => {
  nav.push.mockReset();
  nav.refresh.mockReset();
  useSessionStore.setState({ user: USER, status: 'authenticated' });
  useCartStore.setState({ lines: [LINE], hydrated: true, voucherCode: 'VIVI50' });
  resetToasts();
  useAuthStore.setState({ isOpen: false });
});
afterEach(() => {
  useSessionStore.setState({ user: null, status: 'unknown' });
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Backing out leaves everything as it was: still signed in, the menu still open behind, the cart and its voucher untouched. */
async function expectNothingChanged(fetchMock: ReturnType<typeof network>, title: string) {
  await waitFor(() => expect(screen.queryByRole('alertdialog', { name: title })).not.toBeInTheDocument());
  expect(signedOut(fetchMock)).toBe(false);
  expect(useSessionStore.getState().status).toBe('authenticated');
  expect(useCartStore.getState()).toMatchObject({ lines: [LINE], voucherCode: 'VIVI50' });
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(nav.push).not.toHaveBeenCalled();
}

describe('backing out', () => {
  it.each(locales)('"Bỏ qua" changes nothing, in %s', async (locale) => {
    const fetchMock = network();
    const { dict, confirm } = await askToSignOut(locale);
    await userEvent.click(confirm.getByRole('button', { name: dict.accountMenu.signOut.cancel }));
    await expectNothingChanged(fetchMock, dict.accountMenu.signOut.title);
  });

  it('X changes nothing', async () => {
    const fetchMock = network();
    const { dict, confirm } = await askToSignOut();
    await userEvent.click(confirm.getByRole('button', { name: dict.common.close }));
    await expectNothingChanged(fetchMock, dict.accountMenu.signOut.title);
  });

  it('focus goes back to "Đăng xuất" even when the tap did not focus it, as in Safari', async () => {
    network();
    const { dict, confirm } = await askToSignOut('vi', undefined, fireEvent.click); // a bare click moves no focus
    await userEvent.click(confirm.getByRole('button', { name: dict.accountMenu.signOut.cancel }));
    await waitFor(() => expect(screen.getByRole('button', { name: dict.accountMenu.rows['sign-out'] })).toHaveFocus());
  });

  it.each([['desktop', true], ['mobile', false]])('Esc changes nothing, on %s', async (_, desktop) => {
    atWidth(desktop);
    const fetchMock = network();
    const { dict } = await askToSignOut();
    await userEvent.keyboard('{Escape}');
    await expectNothingChanged(fetchMock, dict.accountMenu.signOut.title);
    // Back on the row that asked.
    await waitFor(() => expect(screen.getByRole('button', { name: dict.accountMenu.rows['sign-out'] })).toHaveFocus());
  });

  it('the backdrop does not close it: only "Bỏ qua", X and Esc do', async () => {
    const fetchMock = network();
    const { dict } = await askToSignOut();
    const backdrops = document.querySelectorAll('[data-slot="dialog-overlay"]');
    await userEvent.click(backdrops[backdrops.length - 1]);
    expect(screen.getByRole('alertdialog', { name: dict.accountMenu.signOut.title })).toBeInTheDocument();
    expect(signedOut(fetchMock)).toBe(false);
  });
});

const PLACES = [
  { where: 'an account page', path: (l: Locale) => `/${l}/account/orders`, home: true },
  { where: 'the account hub', path: (l: Locale) => `/${l}/account`, home: true },
  { where: 'checkout', path: (l: Locale) => `/${l}/checkout`, home: true },
  { where: 'another page', path: (l: Locale) => `/${l}/products/aqua-daily`, home: false },
];

describe('confirming', () => {
  it.each(locales.flatMap((locale) => PLACES.map((place) => ({ locale, ...place }))))(
    'from $where in $locale: signs out, keeps the cart, clears its voucher, shows the toast',
    async ({ locale, path, home }) => {
      const fetchMock = network();
      const { dict, confirm } = await askToSignOut(locale, path(locale));
      await userEvent.click(confirm.getByRole('button', { name: dict.accountMenu.signOut.confirm }));

      await waitFor(() => expect(useSessionStore.getState().status).toBe('anonymous'));
      expect(fetchMock).toHaveBeenCalledWith('/api/auth/logout', expect.objectContaining({ method: 'POST' }));
      expect(useCartStore.getState().lines).toEqual([LINE]);
      expect(useCartStore.getState().voucherCode).toBeUndefined();
      expect(await screen.findByText(dict.accountMenu.signOut.done)).toBeVisible();
      // Announced: by the time it shows, no pop-up hides the toast's region from screen readers.
      expect(screen.getByRole('region', { name: dict.common.notifications })).toHaveTextContent(dict.accountMenu.signOut.done);
      if (home) expect(nav.push).toHaveBeenCalledWith(homePath(locale));
      else expect(nav.push).not.toHaveBeenCalled();
      expect(nav.refresh).toHaveBeenCalled();
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

      // The header is signed-out again: its icon opens the sign-in pop-up.
      await userEvent.click(screen.getByRole('button', { name: dict.account.title }));
      expect(useAuthStore.getState()).toMatchObject({ isOpen: true, step: 'sign-in' });

      // Signing in again does not bring the menu back by itself.
      useSessionStore.setState({ user: USER, status: 'authenticated' });
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    },
  );

  it.each(locales)('a failed sign-out shows the failure and leaves the shopper signed in, in %s', async (locale) => {
    network(fail);
    const { dict, confirm: inConfirm } = await askToSignOut(locale);
    expect(inConfirm.getByRole('alert')).toBeEmptyDOMElement();
    await userEvent.click(inConfirm.getByRole('button', { name: dict.accountMenu.signOut.confirm }));

    // The red line inside the confirm, which stays so the member can try again.
    const confirm = screen.getByRole('alertdialog', { name: dict.accountMenu.signOut.title });
    expect(await within(confirm).findByRole('alert')).toHaveTextContent(dict.accountMenu.signOut.failed);
    expect(within(confirm).getByRole('button', { name: dict.accountMenu.signOut.confirm })).toBeEnabled();
    expect(useSessionStore.getState().status).toBe('authenticated');
    expect(useCartStore.getState().voucherCode).toBe('VIVI50');
    expect(nav.push).not.toHaveBeenCalled();
    expect(nav.refresh).not.toHaveBeenCalled();
  });

  it('sends one request however fast "Đăng xuất" is tapped', async () => {
    let answer!: (response: Response) => void;
    const fetchMock = vi.fn((path: string) => (path === '/api/auth/logout' ? new Promise<Response>((r) => { answer = r; }) : Promise.resolve(fail())));
    vi.stubGlobal('fetch', fetchMock);
    const { dict, confirm } = await askToSignOut();
    const button = confirm.getByRole('button', { name: dict.accountMenu.signOut.confirm });
    await userEvent.click(button);
    await userEvent.click(button);
    answer(ok(null));
    await waitFor(() => expect(useSessionStore.getState().status).toBe('anonymous'));
    expect(fetchMock.mock.calls.filter(([path]) => path === '/api/auth/logout')).toHaveLength(1);
  });
});
