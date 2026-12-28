import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, cleanup, configure, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CollectionPage from '@/app/[locale]/collection/[slug]/page';
import { DefaultRxAutoApply, FILTER_GROUPS } from './collection-filters';
import { lastToast, resetToasts } from '@/tests/toasts';
import { useSessionStore } from '@/features/session/session-store';
import { GUEST_RX_KEY, useGuestRxStore } from '@/features/session/default-rx';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales, type Locale } from '@/lib/i18n/config';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { FILTER_GROUP_IDS } from '@/lib/api/schemas/catalog';
import type { DefaultRx } from '@/lib/api/schemas/rx';
import { readListing } from '@/lib/products/listing-url';
import { chipPower } from '@/lib/products/rx-ranges';
import { fill } from '@/lib/i18n/fill';

// Most tests render the whole list page. On an idle CI runner the slowest takes under 4 s; on a busy machine the
// same tests take 4-5 times that, and the 1 s wait of `findBy*` and `waitFor` runs out too (#409).
vi.setConfig({ testTimeout: 30_000 });
configure({ asyncUtilTimeout: 10_000 });

const push = vi.fn();
const replace = vi.fn();
const refresh = vi.fn();
let search = '';
let pathname = '/vi/collection/all-lenses';

vi.mock('next/headers', () => import('@/tests/browser-cookies'));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push, replace, refresh, prefetch: vi.fn() }),
  usePathname: () => pathname,
  useSearchParams: () => new URLSearchParams(search),
}));

/** The product list as the server renders it at an address, with the real dictionary and the mock catalog. */
async function open(address: string, locale: Locale = 'vi') {
  cleanup();
  const url = new URL(address, 'https://vivimoon.test');
  search = url.search;
  pathname = url.pathname;
  return render(await CollectionPage({
    params: Promise.resolve({ locale, slug: url.pathname.split('/collection/')[1] }),
    searchParams: Promise.resolve(Object.fromEntries(url.searchParams)),
  }));
}

// The Listing read's own answer: every option the column draws comes from it.
const { groups, powers, total: everyLens } = (await mockCatalog.getListing())!;
type Option = (typeof groups)[number]['options'][number];
const optionsOf = (id: string) => groups.find((g) => g.id === id)!.options;
const option = (id: string, i = 0) => optionsOf(id)[i];

/** The control an option is picked with, as its group's description says. */
const ROLE = { one: 'radio', chips: 'button', checks: 'checkbox' } as const;
// Found by its label, then held to its role. A named `getByRole` recomputes styles for the accessible
// name after every DOM change in jsdom (~300 ms a query here, ~30 ms by label), which took the sheet
// tests past 5 s on CI (#383).
const control = (scope: HTMLElement, groupId: string, o: Option, locale: Locale = 'vi') => {
  const role = ROLE[FILTER_GROUPS.find((g) => g.id === groupId)!.control];
  // The kit's checkbox keeps a hidden native input beside it, which the label also names.
  const el = role === 'button' ? within(scope).getByText(o.label[locale], { selector: 'button' })
    : within(scope).getByLabelText(o.label[locale], { selector: ':not([aria-hidden])' });
  expect(el).toHaveRole(role);
  return el;
};

const column = () => screen.getByRole('complementary');
const lastUrl = () => decodeURIComponent(push.mock.lastCall![0] as string);
const chipNames = (scope: HTMLElement, locale: Locale = 'vi') =>
  within(scope).queryAllByRole('button', { name: new RegExp(`^${fill(getDictionary(locale).collection.removeFilter, { name: '' })}`) })
    .map((b) => b.textContent?.trim());
/** The desktop chips row: the one beside "Ẩn bộ lọc". */
const chipRow = (locale: Locale = 'vi') => screen.getByRole('button', { name: getDictionary(locale).filters.hide }).parentElement!.parentElement!;

beforeEach(() => {
  resetToasts();
  push.mockClear();
  replace.mockClear();
  refresh.mockClear();
  search = '';
  localStorage.clear();
  sessionStorage.clear();
  useSessionStore.setState({ user: null, status: 'anonymous' });
  useGuestRxStore.setState({ rx: null, loaded: false });
});

describe('the description of the eight groups (spec #365)', () => {
  it('names every group of the read, in its order, with its param and control', () => {
    expect(FILTER_GROUPS.map((g) => g.id)).toEqual([...FILTER_GROUP_IDS]);
    for (const g of FILTER_GROUPS) expect(g.param, g.id).toBe(g.id);
    expect(Object.fromEntries(FILTER_GROUPS.map((g) => [g.id, g.control]))).toEqual({
      material: 'one', color: 'chips', replacement: 'checks', diameter: 'checks',
      makeupStyle: 'checks', series: 'checks', occasion: 'checks', price: 'checks',
    });
  });
});

describe('the desktop filter column (#371)', () => {
  it.each(locales)('shows the eight groups in the drawn order, named from the dictionary, each open (%s)', async (locale) => {
    const dict = getDictionary(locale);
    await open(`/${locale}/collection/all-lenses`, locale);
    const titles = within(column()).getAllByRole('button', { expanded: true }).map((b) => b.textContent);
    expect(titles).toEqual(FILTER_GROUPS.map((g) => g.name(dict)));
    if (locale === 'vi') {
      expect(titles).toEqual([
        'Dòng lens', 'Màu sắc', 'Hạn sử dụng', 'Đường kính (DIA)', 'Phong cách makeup', 'Bộ sưu tập', 'Dịp sử dụng', 'Khoảng giá',
      ]);
    }
  });

  it.each(locales)('shows every option of the read with its group’s control, Dòng lens with its line, no count (%s)', async (locale) => {
    await open(`/${locale}/collection/all-lenses`, locale);
    for (const g of FILTER_GROUPS) {
      for (const o of optionsOf(g.id)) {
        const input = control(column(), g.id, o, locale);
        if (o.description) expect(input).toHaveAccessibleDescription(o.description[locale]);
      }
    }
    expect(column().textContent).not.toMatch(/\(\d+\)/);
  });

  it('draws a colour chip with the lens picture the read gives it', async () => {
    await open('/vi/collection/all-lenses');
    for (const o of optionsOf('color')) {
      expect(control(column(), 'color', o).querySelector('img')?.getAttribute('src'), o.id).toContain(encodeURIComponent(o.image!));
    }
  });

  it('writes the price ranges with "₫"', async () => {
    await open('/vi/collection/all-lenses');
    const shown = optionsOf('price').map((o) => control(column(), 'price', o).closest('label')!.textContent);
    expect(shown.length).toBeGreaterThan(0);
    for (const text of shown) expect(text).toMatch(/\d₫/);
  });

  it('opens and closes each group', async () => {
    await open('/vi/collection/all-lenses');
    for (const g of FILTER_GROUPS) {
      const trigger = within(column()).getByRole('button', { name: g.name(getDictionary('vi')) });
      await userEvent.click(trigger);
      expect(trigger, g.id).toHaveAttribute('aria-expanded', 'false');
      await userEvent.click(trigger);
      expect(trigger, g.id).toHaveAttribute('aria-expanded', 'true');
    }
  });

  // Walks the description: a pick writes that option's id at once, back on page 1, and the read narrows.
  it.each(FILTER_GROUPS.map((g) => [g.id, g] as const))('applies a %s pick at once, on page 1, and the list follows', async (_id, g) => {
    const o = option(g.id);
    await open('/vi/collection/all-lenses?sort=newest&page=2');
    await userEvent.click(control(column(), g.id, o));
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?sort=newest&${g.param}=${o.id}`);
    expect(push.mock.lastCall![1]).toEqual({ scroll: false });

    await open(lastUrl());
    const picked = control(column(), g.id, o);
    if (g.control === 'chips') expect(picked).toHaveAttribute('aria-pressed', 'true');
    else expect(picked).toBeChecked();
    const narrowed = (await mockCatalog.getListing(readListing(new URLSearchParams(search)).query))!;
    expect(narrowed.total).toBeGreaterThan(0);
    expect(narrowed.total).toBeLessThan(everyLens);
  });

  it.each(FILTER_GROUPS.filter((g) => g.control !== 'one').map((g) => g.id))('lets several %s options be on at once', async (id) => {
    await open(`/vi/collection/all-lenses?${id}=${option(id, 0).id}`);
    await userEvent.click(control(column(), id, option(id, 1)));
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?${id}=${option(id, 0).id},${option(id, 1).id}`);
  });

  it('makes the colours one named set: arrow keys move along it, Space picks, and the last colour comes off again', async () => {
    const name = FILTER_GROUPS.find((g) => g.id === 'color')!.name(getDictionary('vi'));
    await open('/vi/collection/all-lenses');
    const [first, second] = within(within(column()).getByRole('group', { name })).getAllByRole('button');
    first.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(second).toHaveFocus();
    await userEvent.keyboard('[Space]');
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?color=${option('color', 1).id}`);
    await open(lastUrl());
    await userEvent.click(control(column(), 'color', option('color', 1)));
    expect(lastUrl()).toBe('/vi/collection/all-lenses');
  });

  it('holds one Dòng lens', async () => {
    await open(`/vi/collection/all-lenses?material=${option('material', 0).id}`);
    expect(control(column(), 'material', option('material', 0))).toBeChecked();
    await userEvent.click(control(column(), 'material', option('material', 1)));
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?material=${option('material', 1).id}`);
  });

  it('offers Trong suốt among the colours', async () => {
    await open('/vi/collection/all-lenses');
    expect(within(column()).getByRole('button', { name: 'Trong suốt' })).toBeInTheDocument();
  });

  it('has no brand group', async () => {
    await open('/vi/collection/all-lenses');
    expect(within(column()).getAllByRole('button', { expanded: true })).toHaveLength(8);
    expect(within(column()).queryByText(/Thương hiệu|Brand/)).not.toBeInTheDocument();
  });
});

describe('the chips and "Xoá lọc" (#371)', () => {
  it('shows no chip and no "Xoá lọc" with no filter on', async () => {
    await open('/vi/collection/all-lenses?rx=-2.5,-3&sort=newest');
    expect(chipNames(chipRow())).toEqual([]);
    expect(screen.queryByRole('button', { name: getDictionary('vi').filters.clearFilters })).not.toBeInTheDocument();
  });

  it.each(locales)('labels one chip per picked value from the read in %s, in group order; never the power', async (locale) => {
    await open(`/${locale}/collection/all-lenses?occasion=${option('occasion', 2).id},${option('occasion', 0).id}&rx=-2.5,-3&price=${option('price').id}&color=nope&material=${option('material').id}`, locale);
    expect(chipNames(chipRow(locale), locale)).toEqual([
      option('material').label[locale], option('occasion', 2).label[locale], option('occasion', 0).label[locale], option('price').label[locale],
    ]);
  });

  it('X removes only that value, back on page 1', async () => {
    await open(`/vi/collection/all-lenses?occasion=${option('occasion', 2).id},${option('occasion', 0).id}&rx=-2.5,-3&page=2`);
    await userEvent.click(within(chipRow()).getByRole('button', { name: fill(getDictionary('vi').collection.removeFilter, { name: option('occasion', 2).label.vi }) }));
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?occasion=${option('occasion', 0).id}&rx=-2.5,-3`);
  });

  it.each(locales)('"Xoá lọc" clears every chip and keeps the power, the sort and the view (%s)', async (locale) => {
    const dict = getDictionary(locale);
    await open(`/${locale}/collection/all-lenses?color=brown&price=${option('price').id}&rx=-1,-1&sort=newest&view=eye&page=2`, locale);
    await userEvent.click(within(chipRow(locale)).getByRole('button', { name: dict.filters.clearFilters }));
    expect(lastUrl()).toBe(`/${locale}/collection/all-lenses?rx=-1,-1&sort=newest&view=eye`);
    await open(lastUrl(), locale);
    expect(chipNames(chipRow(locale), locale)).toEqual([]);
  });
});

describe('the mobile filter sheet (#371)', () => {
  const dict = getDictionary('vi');
  const openSheet = async () => {
    await userEvent.click(screen.getByText(dict.filters.sidebar.title, { selector: 'button' })); // by text: see `control`
    return screen.findByRole('dialog', { name: dict.filters.sidebar.title });
  };

  it('opens from "Bộ lọc" as the kit’s Drawer titled "Bộ lọc", with the groups and "Áp dụng"', async () => {
    await open('/vi/collection/all-lenses');
    const sheet = await openSheet();
    for (const g of FILTER_GROUPS) expect(within(sheet).getByRole('button', { name: g.name(dict) })).toBeInTheDocument();
    expect(within(sheet).getByRole('button', { name: dict.filters.apply })).toBeInTheDocument();
  });

  it('holds the picks until "Áp dụng", then writes them all, back on page 1', async () => {
    await open('/vi/collection/all-lenses?sort=newest&page=2');
    const sheet = await openSheet();
    await userEvent.click(control(sheet, 'color', option('color')));
    await userEvent.click(control(sheet, 'replacement', option('replacement', 1)));
    await userEvent.click(control(sheet, 'material', option('material', 1)));
    expect(push).not.toHaveBeenCalled();
    // The held picks show as chips in the sheet.
    expect(chipNames(sheet)).toEqual([option('material', 1).label.vi, option('color').label.vi, option('replacement', 1).label.vi]);

    await userEvent.click(within(sheet).getByRole('button', { name: dict.filters.apply }));
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?sort=newest&color=${option('color').id}&replacement=${option('replacement', 1).id}&material=${option('material', 1).id}`);
  });

  it('X closes and drops the held picks; reopening shows the applied ones', async () => {
    await open(`/vi/collection/all-lenses?occasion=${option('occasion').id}`);
    let sheet = await openSheet();
    await userEvent.click(control(sheet, 'occasion', option('occasion')));
    await userEvent.click(control(sheet, 'price', option('price')));
    await userEvent.click(within(sheet).getByRole('button', { name: dict.common.close }));
    expect(push).not.toHaveBeenCalled();

    sheet = await openSheet();
    expect(control(sheet, 'occasion', option('occasion'))).toBeChecked();
    expect(control(sheet, 'price', option('price'))).not.toBeChecked();
  });

  it('"Xoá lọc" and a chip’s X in the sheet change the held picks only', async () => {
    await open(`/vi/collection/all-lenses?occasion=${option('occasion').id}&color=brown&rx=-1,-1`);
    const sheet = await openSheet();
    await userEvent.click(within(sheet).getByRole('button', { name: fill(dict.collection.removeFilter, { name: option('occasion').label.vi }) }));
    expect(chipNames(sheet)).toEqual(['Nâu']);
    await userEvent.click(within(sheet).getByRole('button', { name: dict.filters.clearFilters }));
    expect(chipNames(sheet)).toEqual([]);
    expect(push).not.toHaveBeenCalled();
    await userEvent.click(within(sheet).getByRole('button', { name: dict.filters.apply }));
    expect(lastUrl()).toBe('/vi/collection/all-lenses?rx=-1,-1');
  });
});

describe('the power box "Độ cận của bạn" (#373)', () => {
  const dict = getDictionary('vi');
  const y = dict.filters.sidebar.yourRx;
  const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
  const member = {
    id: 'u-001', phone: '0912345678', name: 'Mai', createdAt: '2026-01-15T09:00:00.000Z', defaultRx: { left: -1.5, right: -2 },
  };
  /** The box on the mobile page: the one with an X. */
  const pageBox = () => screen.getByRole('button', { name: y.close }).closest('section')!;
  const pick = async (scope: HTMLElement, eye: string, sph: number) => {
    await userEvent.click(within(scope).getByRole('combobox', { name: eye }));
    await userEvent.click(await screen.findByRole('option', { name: chipPower(sph) }));
  };
  const openSheet = async () => {
    await userEvent.click(screen.getByText(dict.filters.sidebar.title, { selector: 'button' })); // by text: see `control`
    return screen.findByRole('dialog', { name: dict.filters.sidebar.title });
  };

  /** The account answers with `account`; the member's favourites, read on sign-in, are empty. */
  const stubAccount = (account: unknown) => {
    const fetchMock = vi.fn(async (path: string) => json(path === '/api/account' ? account : { ok: true, data: [] }));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };

  afterEach(() => vi.unstubAllGlobals());

  it('is one box in three places: the desktop column, the mobile page and the top of the sheet', async () => {
    await open('/vi/collection/all-lenses');
    expect(within(column()).getByRole('region', { name: y.title })).toBeInTheDocument();
    expect(within(pageBox()).getByRole('heading', { name: y.title })).toBeInTheDocument();
    // The column draws no X; only the mobile page's box has one.
    expect(screen.getAllByRole('button', { name: y.close })).toHaveLength(1);
    const sheet = await openSheet();
    const inSheet = within(sheet).getByRole('region', { name: y.title });
    // First in the sheet: before every group.
    expect(inSheet.compareDocumentPosition(within(sheet).getByRole('button', { name: FILTER_GROUPS[0].name(dict) })))
      .toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(within(sheet).queryByRole('button', { name: y.close })).not.toBeInTheDocument();
  });

  it.each(locales)('titles the box and labels its two Selects from the dictionary (%s)', async (locale) => {
    const d = getDictionary(locale);
    await open(`/${locale}/collection/all-lenses`, locale);
    const box = within(column()).getByRole('region', { name: d.filters.sidebar.yourRx.title });
    expect(within(box).getByText(d.filters.sidebar.yourRx.subtitle)).toBeInTheDocument();
    expect(within(box).getByRole('combobox', { name: d.rx.leftEye })).toHaveTextContent(/^0$/);
    expect(within(box).getByRole('combobox', { name: d.rx.rightEye })).toHaveTextContent(/^0$/);
  });

  it('lists 0 and then the powers the read offers, as magnitudes, a whole one with ".0"', async () => {
    await open('/vi/collection/all-lenses');
    await userEvent.click(within(column()).getByRole('combobox', { name: dict.rx.leftEye }));
    const options = (await screen.findAllByRole('option')).map((o) => o.textContent);
    expect(options).toEqual(['0', ...powers.map(chipPower)]);
    for (const text of options) expect(text).not.toContain('-');
    expect(options).toEqual(expect.arrayContaining(['0.5', '1.0', '1.25']));
  });

  it('on desktop writes the power to the address at once, on page 1, and saves a guest’s Default Rx on the device', async () => {
    await open('/vi/collection/all-lenses?color=brown&page=2');
    await pick(column(), dict.rx.leftEye, powers[1]);
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?color=brown&rx=${powers[1]},0`);
    expect(JSON.parse(localStorage.getItem(GUEST_RX_KEY)!)).toEqual({ left: powers[1], right: 0 });
  });

  it('sends the number -1 for the option written "1.0": the address and the saved Default Rx (#539)', async () => {
    await open('/vi/collection/all-lenses');
    await userEvent.click(within(column()).getByRole('combobox', { name: dict.rx.leftEye }));
    await userEvent.click(await screen.findByRole('option', { name: '1.0' }));
    expect(lastUrl()).toBe('/vi/collection/all-lenses?rx=-1,0');
    expect(JSON.parse(localStorage.getItem(GUEST_RX_KEY)!)).toEqual({ left: -1, right: 0 });
  });

  it('saves a member’s Default Rx to the account', async () => {
    const fetchMock = stubAccount({ ok: true, data: { ...member, defaultRx: { left: -1.5, right: powers[3] } } });
    useSessionStore.setState({ user: member, status: 'authenticated' });
    await open('/vi/collection/all-lenses?rx=-1.5,-2');
    await pick(column(), dict.rx.rightEye, powers[3]);
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?rx=-1.5,${powers[3]}`);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/account', expect.objectContaining({ method: 'PATCH' })));
    const [, init] = fetchMock.mock.calls.find(([path]) => path === '/api/account')! as unknown as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({ defaultRx: { left: -1.5, right: powers[3] } });
    await waitFor(() => expect(useSessionStore.getState().user?.defaultRx).toEqual({ left: -1.5, right: powers[3] }));
  });

  describe('when the cookie and this tab may differ on who is signed in', () => {
    const other = { ...member, id: 'u-002', phone: '0987654321', name: 'Bình', defaultRx: { left: -3, right: -3 } };
    /** Two accounts behind one cookie, as the routes answer: whoever `signedIn` names is read, and is saved to. `hold` keeps the first session answer back. */
    const twoAccounts = (signedIn: 'u-001' | 'u-002', hold?: Promise<void>) => {
      const accounts: Record<'u-001' | 'u-002', Omit<typeof member, 'defaultRx'> & { defaultRx?: DefaultRx }> = { 'u-001': member, 'u-002': { ...other } };
      let asked = 0;
      vi.stubGlobal('fetch', vi.fn(async (path: string, init?: RequestInit) => {
        if (path === '/api/auth/session') {
          if (asked++ === 0) await hold;
          return json({ ok: true, data: { user: accounts[signedIn] } });
        }
        if (path !== '/api/account') return json({ ok: true, data: [] });
        accounts[signedIn] = { ...accounts[signedIn], ...JSON.parse(init!.body as string) };
        return json({ ok: true, data: accounts[signedIn] });
      }));
      return accounts;
    };
    beforeEach(() => useSessionStore.setState({ user: member, status: 'authenticated' }));

    const becomesTheOther = async (accounts: ReturnType<typeof twoAccounts>) => {
      await waitFor(() => expect(useSessionStore.getState().user?.id).toBe('u-002'));
      expect(accounts['u-002'].defaultRx).toEqual({ left: -3, right: -3 });
      expect(accounts['u-001'].defaultRx).toEqual(member.defaultRx);
      expect(refresh).toHaveBeenCalledOnce();
      expect(lastToast()).toBeUndefined();
    };

    it('on desktop saves nothing in the account of one who signed in in a second tab; the address gets their own power', async () => {
      await open('/vi/collection/all-lenses?color=brown&rx=-1.5,-2');
      const accounts = twoAccounts('u-002');
      await pick(column(), dict.rx.rightEye, powers[3]);
      await becomesTheOther(accounts);
      expect(lastUrl()).toBe('/vi/collection/all-lenses?color=brown&rx=-3,-3');
      // Their next pick is one eye of theirs, with nothing of the first member's.
      await pick(column(), dict.rx.leftEye, powers[4]);
      await waitFor(() => expect(accounts['u-002'].defaultRx).toEqual({ left: powers[4], right: -3 }));
    });

    it('takes the power off the address when they have none', async () => {
      await open('/vi/collection/all-lenses?color=brown&rx=-1.5,-2');
      twoAccounts('u-002')['u-002'].defaultRx = undefined;
      await pick(column(), dict.rx.rightEye, powers[3]);
      await waitFor(() => expect(lastUrl()).toBe('/vi/collection/all-lenses?color=brown'));
    });

    it('nor does "Áp dụng" in the sheet, whose other picks stay, also when the list came before the answer', async () => {
      let answer = () => {};
      const view = await open('/vi/collection/all-lenses?rx=-1.5,-2');
      const accounts = twoAccounts('u-002', new Promise((r) => { answer = r; }));
      const sheet = await openSheet();
      await pick(within(sheet).getByRole('region', { name: y.title }), dict.rx.rightEye, powers[3]);
      await userEvent.click(control(sheet, 'color', option('color')));
      await userEvent.click(within(sheet).getByRole('button', { name: dict.filters.apply }));
      const applied = `rx=-1.5,${powers[3]}&color=${option('color').id}`;
      expect(lastUrl()).toBe(`/vi/collection/all-lenses?${applied}`);
      search = `?${applied}`;
      const page = await CollectionPage({ params: Promise.resolve({ locale: 'vi', slug: 'all-lenses' }), searchParams: Promise.resolve(Object.fromEntries(new URLSearchParams(search))) });
      await act(async () => view.rerender(page));
      // Opened again before the answer: what it holds is the first member's until then.
      const again = await openSheet();
      answer();
      await becomesTheOther(accounts);
      const box = within(again).getByRole('region', { name: y.title });
      expect(within(box).getByRole('combobox', { name: dict.rx.rightEye })).toHaveTextContent('3.0');
      const own = `/vi/collection/all-lenses?rx=-3,-3&color=${option('color').id}`;
      expect(decodeURIComponent(replace.mock.lastCall![0] as string)).toBe(own);
      await pick(box, dict.rx.leftEye, powers[4]);
      await userEvent.click(within(again).getByRole('button', { name: dict.filters.apply }));
      await waitFor(() => expect(accounts['u-002'].defaultRx).toEqual({ left: powers[4], right: -3 }));
    });

    it('keeps the last of two quick picks, also when the first one’s check answers late', async () => {
      let answer = () => {};
      await open('/vi/collection/all-lenses?rx=-1.5,-2');
      const accounts = twoAccounts('u-001', new Promise((r) => { answer = r; }));
      await pick(column(), dict.rx.rightEye, powers[3]);
      await pick(column(), dict.rx.rightEye, powers[4]);
      answer();
      await waitFor(() => expect(accounts['u-001'].defaultRx).toEqual({ left: -1.5, right: powers[4] }));
      await act(() => new Promise((r) => setTimeout(r, 50)));
      expect(accounts['u-001'].defaultRx).toEqual({ left: -1.5, right: powers[4] });
    });
  });

  it.each(locales)('says so when a member’s Default Rx could not be saved (%s)', async (locale) => {
    const d = getDictionary(locale);
    stubAccount({ ok: false, error: { code: 'internal', message: 'x' } });
    useSessionStore.setState({ user: member, status: 'authenticated' });
    await open(`/${locale}/collection/all-lenses?rx=-1.5,-2`, locale);
    await pick(column(), d.rx.rightEye, powers[3]);
    await waitFor(() => expect(lastToast()).toMatchObject({ tone: 'error', message: d.filters.sidebar.yourRx.saveFailed }));
  });

  it('shows a power the read does not offer as its magnitude', async () => {
    expect(powers).not.toContain(-6.25);
    await open('/vi/collection/all-lenses?rx=-6.25,0');
    expect(within(column()).getByRole('combobox', { name: dict.rx.leftEye })).toHaveTextContent(/^6\.25$/);
  });

  it('writes no rx= once both eyes are back at 0', async () => {
    await open('/vi/collection/all-lenses?color=brown&rx=0,-1');
    expect(within(column()).getByRole('combobox', { name: dict.rx.rightEye })).toHaveTextContent('1.0');
    await pick(column(), dict.rx.rightEye, 0);
    expect(lastUrl()).toBe('/vi/collection/all-lenses?color=brown');
    expect(JSON.parse(localStorage.getItem(GUEST_RX_KEY)!)).toEqual({ left: 0, right: 0 });
  });

  it('reads the list again with the power and shows what the read returns, as it is', async () => {
    await open('/vi/collection/all-lenses');
    await pick(column(), dict.rx.leftEye, -3);
    await open(lastUrl());
    expect(within(column()).getByRole('combobox', { name: dict.rx.leftEye })).toHaveTextContent('3.0');
    const answer = (await mockCatalog.getListing(readListing(new URLSearchParams(search)).query))!;
    const shownSlugs = [...document.querySelectorAll('a[aria-hidden="true"][href*="/product/"]')].map((a) => a.getAttribute('href')!.split('/product/')[1]);
    expect(shownSlugs).toEqual(answer.products.map((p) => p.slug));
  });

  it('on the mobile page writes the power at once too', async () => {
    await open('/vi/collection/all-lenses?sort=newest&page=3');
    await pick(pageBox(), dict.rx.rightEye, powers[2]);
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?sort=newest&rx=0,${powers[2]}`);
  });

  it.each(locales)('names the mobile X from the dictionary (%s)', async (locale) => {
    const d = getDictionary(locale);
    await open(`/${locale}/collection/all-lenses`, locale);
    expect(screen.getByRole('button', { name: d.filters.sidebar.yourRx.close }).closest('section'))
      .toHaveAccessibleName(d.filters.sidebar.yourRx.title);
  });

  it('mobile X hides the page’s box for the visit; the sheet’s box still shows', async () => {
    await open('/vi/collection/all-lenses');
    await userEvent.click(within(pageBox()).getByRole('button', { name: y.close }));
    expect(screen.queryByRole('button', { name: y.close })).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();

    // Another list in the same visit: still hidden.
    await open('/vi/collection/all-lenses?color=brown');
    expect(screen.queryByRole('button', { name: y.close })).not.toBeInTheDocument();
    const sheet = await openSheet();
    expect(within(sheet).getByRole('region', { name: y.title })).toBeInTheDocument();

    // A new visit: the box is back.
    sessionStorage.clear();
    await open('/vi/collection/all-lenses');
    expect(screen.getByRole('button', { name: y.close })).toBeInTheDocument();
  });

  it('in the sheet is held with the picks and written only on "Áp dụng"', async () => {
    await open('/vi/collection/all-lenses?sort=newest&page=2');
    const sheet = await openSheet();
    const box = within(sheet).getByRole('region', { name: y.title });
    await pick(box, dict.rx.leftEye, powers[4]);
    await userEvent.click(control(sheet, 'occasion', option('occasion')));
    expect(within(box).getByRole('combobox', { name: dict.rx.leftEye })).toHaveTextContent(chipPower(powers[4]));
    expect(push).not.toHaveBeenCalled();
    expect(localStorage.getItem(GUEST_RX_KEY)).toBeNull();

    await userEvent.click(within(sheet).getByRole('button', { name: dict.filters.apply }));
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?sort=newest&rx=${powers[4]},0&occasion=${option('occasion').id}`);
    expect(JSON.parse(localStorage.getItem(GUEST_RX_KEY)!)).toEqual({ left: powers[4], right: 0 });
  });

  it('in the sheet is dropped by X; reopening shows the power in the address', async () => {
    await open('/vi/collection/all-lenses?rx=-1,-1');
    let sheet = await openSheet();
    await pick(within(sheet).getByRole('region', { name: y.title }), dict.rx.leftEye, powers[4]);
    await userEvent.click(within(sheet).getByRole('button', { name: dict.common.close }));
    expect(push).not.toHaveBeenCalled();
    expect(localStorage.getItem(GUEST_RX_KEY)).toBeNull();

    sheet = await openSheet();
    expect(within(sheet).getByRole('combobox', { name: dict.rx.leftEye })).toHaveTextContent('1.0');
  });

  it('is never a chip, and "Xoá lọc" in the sheet leaves it', async () => {
    await open(`/vi/collection/all-lenses?rx=-1,-1&color=brown`);
    const sheet = await openSheet();
    expect(chipNames(sheet)).toEqual(['Nâu']);
    await userEvent.click(within(sheet).getByRole('button', { name: dict.filters.clearFilters }));
    expect(within(sheet).getByRole('combobox', { name: dict.rx.leftEye })).toHaveTextContent('1.0');
  });

  it('has no "Nhập độ" sheet any more', async () => {
    await open('/vi/collection/all-lenses');
    expect(screen.queryByRole('button', { name: /Nhập độ|Enter power/ })).not.toBeInTheDocument();
    expect(Object.keys(await import('./collection-filters'))).not.toContain('YourRxSheet');
  });

  describe('a saved Default Rx, on a list opened without rx=', () => {
    it('chooses a guest’s device power, keeping the page', async () => {
      localStorage.setItem(GUEST_RX_KEY, JSON.stringify({ left: -1, right: -2 }));
      search = 'color=brown&page=2';
      render(<DefaultRxAutoApply />);
      await waitFor(() => expect(replace).toHaveBeenCalledWith('/vi/collection/all-lenses?color=brown&page=2&rx=-1%2C-2', { scroll: false }));
    });

    it('chooses a member’s saved power, keeping the page', async () => {
      useSessionStore.setState({ user: member, status: 'authenticated' });
      search = 'page=3';
      render(<DefaultRxAutoApply />);
      await waitFor(() => expect(replace).toHaveBeenCalledWith('/vi/collection/all-lenses?page=3&rx=-1.5%2C-2', { scroll: false }));
    });

    it('does not put back the power the shopper just chose before the address follows', async () => {
      search = 'page=2';
      render(<DefaultRxAutoApply />);
      await act(async () => {});
      // The pick saves the Default Rx at once; the push to rx= lands a moment later.
      act(() => useGuestRxStore.setState({ rx: { left: -1.25, right: 0 }, loaded: true }));
      await act(async () => {});
      expect(replace).not.toHaveBeenCalled();
    });

    it('leaves an rx already in the URL alone', async () => {
      localStorage.setItem(GUEST_RX_KEY, JSON.stringify({ left: -1, right: -2 }));
      search = 'rx=-3,-3';
      render(<DefaultRxAutoApply />);
      await act(async () => {});
      expect(replace).not.toHaveBeenCalled();
    });

    it('does not bring it back once the power leaves the address in the same session', async () => {
      localStorage.setItem(GUEST_RX_KEY, JSON.stringify({ left: -1, right: -2 }));
      search = 'rx=-1,-2';
      const { rerender } = render(<DefaultRxAutoApply />);
      await act(async () => {});
      search = '';
      rerender(<DefaultRxAutoApply />);
      await act(async () => {});
      expect(replace).not.toHaveBeenCalled();
    });
  });
});
