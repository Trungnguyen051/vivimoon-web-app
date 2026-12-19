import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  ActiveFilters, CollectionFilters, CollectionFiltersSheet, CollectionImageView, CollectionSort, DefaultRxAutoApply, YourRxSheet,
} from './collection-filters';
import { useSessionStore } from '@/features/session/session-store';
import { GUEST_RX_KEY, useGuestRxStore } from '@/features/session/default-rx';
import { vi as viDict } from '@/lib/i18n/dictionaries/vi';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales } from '@/lib/i18n/config';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { LISTING_SORTS } from '@/lib/api/schemas/catalog';
import { readListing } from '@/lib/products/listing-url';
import { fill } from '@/lib/i18n/fill';

const push = vi.fn();
const replace = vi.fn();
let search = '';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace }),
  usePathname: () => '/vi/collection/all-lenses',
  useSearchParams: () => new URLSearchParams(search),
}));

const t = viDict.filters.sidebar;

// The Listing read's own answer: every option the column draws comes from it.
const { groups, powers, total: everyLens } = (await mockCatalog.getListing())!;
const option = (group: string, i = 0) => groups.find((g) => g.id === group)!.options[i];

/** How an option's control is found: a Dòng lens by its label, which its description line follows. */
const nameOf = (o: (typeof groups)[number]['options'][number], locale: 'vi' | 'en') =>
  o.description ? new RegExp(`^${o.label[locale]}`) : o.label[locale];
const roleOf = (group: string) => (['replacement', 'series', 'material'].includes(group) ? 'checkbox' : 'button');

const renderFilters = (locale: 'vi' | 'en' = 'vi') =>
  render(<CollectionFilters dict={getDictionary(locale)} locale={locale} groups={groups} powers={powers} />);
const lastUrl = () => decodeURIComponent(push.mock.lastCall![0] as string);

describe('CollectionFilters (#194, spec #365)', () => {
  beforeEach(() => {
    push.mockClear();
    search = '';
  });

  it('renders the read’s groups in the frame’s order, named from the dictionary', () => {
    renderFilters();
    const titles = screen.getAllByRole('button', { expanded: true }).map((b) => b.textContent);
    expect(titles).toEqual([
      t.lensLine, viDict.nav.facets.color, viDict.nav.facets.expiry, t.diameter,
      t.makeupStyle, t.series, t.occasion, t.price,
    ]);
  });

  it.each(locales)('shows every option the read lists, labelled in %s, with no count', (locale) => {
    const { container } = renderFilters(locale);
    for (const group of groups) {
      for (const o of group.options) {
        expect(screen.getByRole(roleOf(group.id), { name: nameOf(o, locale) }), `${group.id}:${o.id}`).toBeInTheDocument();
        if (o.description) expect(screen.getByText(o.description[locale])).toBeInTheDocument();
      }
    }
    expect(container.textContent).not.toMatch(/\(\d+\)/);
  });

  // Walks the read's groups: a pick writes that option's id, and the read narrows to it.
  it.each(groups.map((g) => [g.id, g] as const))('picks the first %s option through the URL, and the read narrows', async (_id, group) => {
    renderFilters();
    const o = group.options[0];
    await userEvent.click(screen.getByRole(roleOf(group.id), { name: nameOf(o, 'vi') }));
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?${group.id}=${o.id}`);
    expect(push.mock.lastCall![1]).toEqual({ scroll: false });
    const url = new URL(lastUrl(), 'https://vivimoon.test');
    const narrowed = (await mockCatalog.getListing(readListing(url.searchParams).query))!;
    expect(narrowed.total).toBeGreaterThan(0);
    expect(narrowed.total).toBeLessThan(everyLens);
  });

  it('adds a second option of a group to its set', async () => {
    search = `replacement=${option('replacement', 0).id}`;
    renderFilters();
    await userEvent.click(screen.getByRole('checkbox', { name: option('replacement', 1).label.vi }));
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?replacement=${option('replacement', 0).id},${option('replacement', 1).id}`);
  });

  it('holds one Dòng lens', async () => {
    const [a, b] = groups.find((g) => g.id === 'material')!.options;
    search = `material=${a.id}`;
    renderFilters();
    await userEvent.click(screen.getByRole('checkbox', { name: nameOf(b, 'vi') }));
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?material=${b.id}`);
  });

  it('offers Trong suốt among the colours', () => {
    renderFilters();
    expect(screen.getByRole('button', { name: 'Trong suốt' })).toBeInTheDocument();
  });

  it('collapses a group as drawn', async () => {
    renderFilters();
    const trigger = screen.getByRole('button', { name: t.occasion });
    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows an id the read does not list as no filter at all', () => {
    search = 'color=chartreuse&page=abc';
    renderFilters();
    expect(screen.queryByRole('button', { pressed: true })).not.toBeInTheDocument();
    const { container } = render(<ActiveFilters dict={viDict} locale="vi" groups={groups} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('"Xoá tất cả" removes the filters and keeps the power, the sort and the view', async () => {
    search = `color=brown&price=${option('price').id}&rx=-1,-1&sort=newest&view=eye&page=2`;
    renderFilters();
    await userEvent.click(screen.getByRole('button', { name: t.clearAll }));
    expect(lastUrl()).toBe('/vi/collection/all-lenses?rx=-1,-1&sort=newest&view=eye');
  });

  it('links the lens-line comparison', () => {
    renderFilters();
    expect(screen.getByRole('link', { name: t.compareLines })).toHaveAttribute(
      'href', '/vi/articles/silicone-hydrogel-vs-lens-thuong',
    );
  });
});

describe('CollectionFiltersSheet (#194)', () => {
  it('opens the same groups from the mobile "Bộ lọc" button', async () => {
    render(<CollectionFiltersSheet dict={viDict} locale="vi" groups={groups} />);
    await userEvent.click(screen.getByRole('button', { name: t.title }));
    const sheet = await screen.findByRole('dialog');
    expect(within(sheet).getByRole('button', { name: t.price })).toBeInTheDocument();
    expect(within(sheet).getByRole('button', { name: t.lensLine })).toBeInTheDocument();
  });
});

// Heavy: each case drives the real panel's two kit Selects (60-odd powers each) through the URL and storage; a busy full run needs more than 5 s.
describe('"Độ của bạn" (#196)', { timeout: 15_000 }, () => {
  const y = t.yourRx;
  const pickPower = async (eye: string, option: string) => {
    await userEvent.click(screen.getByRole('combobox', { name: eye }));
    await userEvent.click(await screen.findByRole('option', { name: option }));
  };

  beforeEach(() => {
    push.mockClear();
    replace.mockClear();
    search = '';
    localStorage.clear();
    sessionStorage.clear();
    useSessionStore.setState({ user: null, status: 'anonymous' });
    useGuestRxStore.setState({ rx: null, loaded: false });
  });

  it('narrows the grid once both eyes are set, and saves a guest’s Default Rx on the device', async () => {
    search = 'color=brown';
    renderFilters();
    expect(screen.getByRole('heading', { name: y.title })).toBeInTheDocument();
    await pickPower(viDict.rx.leftEye, '-2.50');
    expect(push).not.toHaveBeenCalled();

    await pickPower(viDict.rx.rightEye, '-3.00');
    expect(lastUrl()).toBe('/vi/collection/all-lenses?color=brown&rx=-2.5,-3');
    expect(JSON.parse(localStorage.getItem(GUEST_RX_KEY)!)).toEqual({ left: -2.5, right: -3 });
  });

  it('offers "Giống mắt trái" for the right eye, and heads the list with the steps it really uses', async () => {
    renderFilters();
    await pickPower(viDict.rx.leftEye, '-7.00');
    await userEvent.click(screen.getByRole('combobox', { name: viDict.rx.rightEye }));
    // The left list may still be leaving the DOM, so both headers can be present.
    expect((await screen.findAllByText('Bước 0.25 · 0.50 dưới -6.00')).length).toBeGreaterThan(0);
    expect(screen.queryByRole('option', { name: '-7.25' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('option', { name: `${viDict.rx.sameAsLeft} (-7.00)` }));
    expect(lastUrl()).toBe('/vi/collection/all-lenses?rx=-7,-7');
  });

  it('shows the applied powers from the URL', () => {
    search = 'rx=-1.5,-2';
    renderFilters();
    expect(screen.getByRole('combobox', { name: viDict.rx.leftEye })).toHaveTextContent('-1.50');
    expect(screen.getByRole('combobox', { name: viDict.rx.rightEye })).toHaveTextContent('-2.00');
  });

  it('offers 0 and then the powers the read lists', async () => {
    renderFilters();
    await userEvent.click(screen.getByRole('combobox', { name: viDict.rx.leftEye }));
    const options = (await screen.findAllByRole('option')).map((o) => o.textContent);
    expect(options).toHaveLength(powers.length + 1);
    expect(options[0]).toContain(viDict.rx.noPower);
  });

  it('writes no rx when both eyes are set to 0', async () => {
    search = 'color=brown';
    renderFilters();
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

    it('does not bring it back once the power chip is removed in the same session', async () => {
      localStorage.setItem(GUEST_RX_KEY, JSON.stringify({ left: -1, right: -2 }));
      search = 'rx=-1,-2';
      const { unmount } = render(<ActiveFilters dict={viDict} locale="vi" groups={groups} />);
      await userEvent.click(screen.getByRole('button', { name: /Độ: L -1.00/ }));
      unmount();
      search = '';
      render(<DefaultRxAutoApply />);
      await act(async () => {});
      expect(replace).not.toHaveBeenCalled();
    });
  });

  it('opens on mobile from "Nhập độ" as a sheet with the guide link', async () => {
    render(<YourRxSheet dict={viDict} powers={powers} />);
    await userEvent.click(screen.getByRole('button', { name: y.enter }));
    const sheet = await screen.findByRole('dialog', { name: y.title });
    expect(within(sheet).getByRole('combobox', { name: viDict.rx.leftEye })).toBeInTheDocument();
    expect(within(sheet).getByRole('link', { name: y.guide })).toHaveAttribute('href', '/vi/support/guides/chon-do-can-the-nao');
  });
});

describe('CollectionSort (#194, spec #365)', () => {
  beforeEach(() => {
    push.mockClear();
    search = '';
  });

  it('reads "Mặc định" by default, and offers the six sorts in order', async () => {
    render(<CollectionSort dict={viDict} />);
    const box = screen.getByRole('combobox', { name: viDict.filters.sort });
    expect(box).toHaveTextContent(`Sắp xếp: ${viDict.filters.sorts.default}`);
    await userEvent.click(box);
    expect((await screen.findAllByRole('option')).map((o) => o.textContent))
      .toEqual(LISTING_SORTS.map((sort) => viDict.filters.sorts[sort]));
  });

  it.each(LISTING_SORTS.filter((s) => s !== 'default'))('sorts by %s through the URL, back on page 1', async (sort) => {
    search = 'color=brown&page=2';
    render(<CollectionSort dict={viDict} />);
    await userEvent.click(screen.getByRole('combobox', { name: viDict.filters.sort }));
    await userEvent.click(await screen.findByRole('option', { name: viDict.filters.sorts[sort] }));
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?color=brown&sort=${sort}`);
  });

  it('writes nothing for "Mặc định"', async () => {
    search = 'sort=newest';
    render(<CollectionSort dict={viDict} />);
    await userEvent.click(screen.getByRole('combobox', { name: viDict.filters.sort }));
    await userEvent.click(await screen.findByRole('option', { name: viDict.filters.sorts.default }));
    expect(lastUrl()).toBe('/vi/collection/all-lenses');
  });
});

describe('CollectionImageView (#195)', () => {
  beforeEach(() => {
    push.mockClear();
    replace.mockClear();
    search = '';
  });

  it('defaults to Người mẫu and writes the chosen view to the URL', async () => {
    search = 'page=2';
    render(<CollectionImageView dict={viDict} />);
    expect(screen.getByRole('button', { name: 'Người mẫu' })).toHaveAttribute('aria-pressed', 'true');

    await userEvent.click(screen.getByRole('button', { name: 'Cận mắt' }));
    expect(replace).toHaveBeenLastCalledWith('/vi/collection/all-lenses?page=2&view=closeUp', { scroll: false });
    // A view switch replaces the history entry rather than adding one.
    expect(push).not.toHaveBeenCalled();
  });

  it('shows the view the URL holds', () => {
    search = 'view=eye';
    render(<CollectionImageView dict={viDict} />);
    expect(screen.getByRole('button', { name: 'Vân lens' })).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('"Đang lọc:" chips (#246, spec #365)', () => {
  beforeEach(() => {
    push.mockClear();
    sessionStorage.clear();
    search = '';
  });

  it('renders nothing when no filter is applied', () => {
    const { container } = render(<ActiveFilters dict={viDict} locale="vi" groups={groups} />);
    expect(container).toBeEmptyDOMElement();
  });

  it.each(locales)('labels each picked option from the read in %s, in group order, the Default Rx first', (locale) => {
    search = `occasion=${option('occasion', 2).id},${option('occasion', 0).id}&rx=-2.5,-3&price=${option('price').id}&color=nope&sort=newest`;
    render(<ActiveFilters dict={getDictionary(locale)} locale={locale} groups={groups} />);
    expect(screen.getAllByRole('button').map((b) => b.textContent?.trim())).toEqual([
      fill(getDictionary(locale).collection.rx.chip, { rx: 'L -2.50 / R -3.00' }),
      option('occasion', 2).label[locale], option('occasion', 0).label[locale], option('price').label[locale],
    ]);
  });

  it('removing a chip drops only that value', async () => {
    search = `occasion=${option('occasion', 2).id},${option('occasion', 0).id}&rx=-2.5,-3`;
    render(<ActiveFilters dict={viDict} locale="vi" groups={groups} />);
    await userEvent.click(screen.getByRole('button', { name: fill(viDict.collection.removeFilter, { name: option('occasion', 2).label.vi }) }));
    expect(lastUrl()).toBe(`/vi/collection/all-lenses?occasion=${option('occasion', 0).id}&rx=-2.5,-3`);
  });

  it('removing the power chip keeps the saved Default Rx and stops it coming straight back', async () => {
    localStorage.setItem(GUEST_RX_KEY, JSON.stringify({ left: -2.5, right: -3 }));
    search = 'rx=-2.5,-3&occasion=party';
    render(<ActiveFilters dict={viDict} locale="vi" groups={groups} />);
    await userEvent.click(screen.getByRole('button', { name: /Độ: L -2.50/ }));
    expect(lastUrl()).toBe('/vi/collection/all-lenses?occasion=party');
    expect(localStorage.getItem(GUEST_RX_KEY)).not.toBeNull();
    expect(sessionStorage.getItem('vivimoon-default-rx-cleared')).toBe('1');
  });
});
