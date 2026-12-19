import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CollectionPage from '@/app/[locale]/collection/[slug]/page';
import { DefaultRxAutoApply, FILTER_GROUPS, YourRxSheet } from './collection-filters';
import { useSessionStore } from '@/features/session/session-store';
import { GUEST_RX_KEY, useGuestRxStore } from '@/features/session/default-rx';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales, type Locale } from '@/lib/i18n/config';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { FILTER_GROUP_IDS } from '@/lib/api/schemas/catalog';
import { readListing } from '@/lib/products/listing-url';
import { fill } from '@/lib/i18n/fill';

const push = vi.fn();
const replace = vi.fn();
let search = '';
let pathname = '/vi/collection/all-lenses';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push, replace, prefetch: vi.fn() }),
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
const control = (scope: HTMLElement, groupId: string, o: Option, locale: Locale = 'vi') =>
  within(scope).getByRole(ROLE[FILTER_GROUPS.find((g) => g.id === groupId)!.control], { name: o.label[locale] });

const column = () => screen.getByRole('complementary');
const lastUrl = () => decodeURIComponent(push.mock.lastCall![0] as string);
const chipNames = (scope: HTMLElement, locale: Locale = 'vi') =>
  within(scope).queryAllByRole('button', { name: new RegExp(`^${fill(getDictionary(locale).collection.removeFilter, { name: '' })}`) })
    .map((b) => b.textContent?.trim());
/** The desktop chips row: the one beside "Ẩn bộ lọc". */
const chipRow = (locale: Locale = 'vi') => screen.getByRole('button', { name: getDictionary(locale).filters.hide }).parentElement!.parentElement!;

beforeEach(() => {
  push.mockClear();
  replace.mockClear();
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
    expect(control(column(), g.id, o)).toHaveAttribute(g.control === 'chips' ? 'aria-pressed' : 'checked', g.control === 'chips' ? 'true' : '');
    const narrowed = (await mockCatalog.getListing(readListing(new URLSearchParams(search)).query))!;
    expect(narrowed.total).toBeGreaterThan(0);
    expect(narrowed.total).toBeLessThan(everyLens);
  });

  it.each(FILTER_GROUPS.filter((g) => g.control !== 'one').map((g) => g.id))('lets several %s options be on at once', async (id) => {
    await open(`/vi/collection/all-lenses?${id}=${option(id, 0).id}`);
    await userEvent.click(control(column(), id, option(id, 1)));
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?${id}=${option(id, 0).id},${option(id, 1).id}`);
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
    await userEvent.click(screen.getByRole('button', { name: dict.filters.sidebar.title }));
    return screen.findByRole('dialog', { name: dict.filters.sidebar.title });
  };

  it('opens from "Bộ lọc" as the kit’s Sheet titled "Bộ lọc", with the groups and "Áp dụng"', async () => {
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

// Heavy: each case drives the real panel's two kit Selects (60-odd powers each) through the URL and storage; a busy full run needs more than 5 s.
describe('"Độ của bạn" (#196)', { timeout: 15_000 }, () => {
  const viDict = getDictionary('vi');
  const y = viDict.filters.sidebar.yourRx;
  const pickPower = async (eye: string, name: string) => {
    await userEvent.click(within(column()).getByRole('combobox', { name: eye }));
    await userEvent.click(await screen.findByRole('option', { name }));
  };

  it('narrows the grid once both eyes are set, and saves a guest’s Default Rx on the device', async () => {
    await open('/vi/collection/all-lenses?color=brown');
    expect(within(column()).getByRole('heading', { name: y.title })).toBeInTheDocument();
    await pickPower(viDict.rx.leftEye, '-2.50');
    expect(push).not.toHaveBeenCalled();

    await pickPower(viDict.rx.rightEye, '-3.00');
    expect(lastUrl()).toBe('/vi/collection/all-lenses?color=brown&rx=-2.5,-3');
    expect(JSON.parse(localStorage.getItem(GUEST_RX_KEY)!)).toEqual({ left: -2.5, right: -3 });
  });

  it('offers "Giống mắt trái" for the right eye, and heads the list with the steps it really uses', async () => {
    await open('/vi/collection/all-lenses');
    await pickPower(viDict.rx.leftEye, '-7.00');
    await userEvent.click(within(column()).getByRole('combobox', { name: viDict.rx.rightEye }));
    // The left list may still be leaving the DOM, so both headers can be present.
    expect((await screen.findAllByText('Bước 0.25 · 0.50 dưới -6.00')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('option', { name: '-7.25' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('option', { name: `${viDict.rx.sameAsLeft} (-7.00)` }));
    expect(lastUrl()).toBe('/vi/collection/all-lenses?rx=-7,-7');
  });

  it('shows the applied powers from the URL', async () => {
    await open('/vi/collection/all-lenses?rx=-1.5,-2');
    expect(within(column()).getByRole('combobox', { name: viDict.rx.leftEye })).toHaveTextContent('-1.50');
    expect(within(column()).getByRole('combobox', { name: viDict.rx.rightEye })).toHaveTextContent('-2.00');
  });

  it('offers 0 and then the powers the read lists', async () => {
    await open('/vi/collection/all-lenses');
    await userEvent.click(within(column()).getByRole('combobox', { name: viDict.rx.leftEye }));
    const options = (await screen.findAllByRole('option')).map((o) => o.textContent);
    expect(options).toHaveLength(powers.length + 1);
    expect(options[0]).toContain(viDict.rx.noPower);
  });

  it('writes no rx when both eyes are set to 0', async () => {
    await open('/vi/collection/all-lenses?color=brown');
    await pickPower(viDict.rx.leftEye, `${viDict.rx.noPower} (0.00)`);
    await pickPower(viDict.rx.rightEye, `${viDict.rx.noPower} (0.00)`);
    expect(lastUrl()).toBe('/vi/collection/all-lenses?color=brown');
  });

  describe('DefaultRxAutoApply', () => {
    it('applies a saved Default Rx to a collection opened without one', async () => {
      localStorage.setItem(GUEST_RX_KEY, JSON.stringify({ left: -1, right: -2 }));
      search = 'color=brown';
      render(<DefaultRxAutoApply />);
      await vi.waitFor(() => expect(replace).toHaveBeenCalledWith('/vi/collection/all-lenses?color=brown&rx=-1%2C-2', { scroll: false }));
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

  it('opens on mobile from "Nhập độ" as a sheet with the guide link', async () => {
    pathname = '/vi/collection/all-lenses';
    render(<YourRxSheet dict={viDict} powers={powers} />);
    await userEvent.click(screen.getByRole('button', { name: y.enter }));
    const sheet = await screen.findByRole('dialog', { name: y.title });
    expect(within(sheet).getByRole('combobox', { name: viDict.rx.leftEye })).toBeInTheDocument();
    expect(within(sheet).getByRole('link', { name: y.guide })).toHaveAttribute('href', '/vi/support/guides/chon-do-can-the-nao');
  });
});
