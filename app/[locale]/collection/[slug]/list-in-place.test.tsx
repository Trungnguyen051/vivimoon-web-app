import { Suspense, use, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Link from 'next/link';
import ListingLayout from './layout';
import CollectionPage from './page';
import { ArrivalWatch } from '@/components/layout/arrive';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { markDesktop } from '@/lib/products/listing-marks';
import { atWidth } from '@/tests/at-width';
import { useGuestRxStore } from '@/features/session/default-rx';
import { useSessionStore } from '@/features/session/session-store';

let search = '';
const push = vi.fn();
const replace = vi.fn();
const refresh = vi.fn();
const { track } = vi.hoisted(() => ({ track: vi.fn() }));
vi.mock('@/lib/analytics/analytics', () => ({ track }));
vi.mock('next/headers', () => import('@/tests/browser-cookies'));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push, replace, refresh, prefetch: vi.fn() }),
  usePathname: () => '/vi/collection/all-lenses',
  useSearchParams: () => new URLSearchParams(search),
}));

const LIST = '/vi/collection/all-lenses';
const dict = getDictionary('vi');

/** The parts `Arrive` has made rise, in order. jsdom animates nothing: each one is asked for its animations as it begins (Base UI asks its own parts too). */
let rose: Element[] = [];
/** A link's own navigation is the router's, which is a stand-in here. */
const noRouter = (e: Event) => e.preventDefault();

/** The page as the server renders it at an address, which the browser shows by then. */
async function drawn(address: string) {
  const url = new URL(address, window.location.href);
  window.history.replaceState(null, '', url);
  search = url.search;
  const params = Promise.resolve({ locale: 'vi', slug: 'all-lenses' });
  return (
    <>
      <ArrivalWatch />
      {await ListingLayout({ params, children: await CollectionPage({ params, searchParams: Promise.resolve(Object.fromEntries(url.searchParams)) }) })}
    </>
  );
}

/** A visit's first page is the list at `address`; `land` brings the answer to a change of it. */
async function open(address = LIST) {
  const view = render(await drawn(address));
  return {
    ...view,
    async land(next: string) {
      const page = await drawn(next);
      await act(async () => view.rerender(page));
    },
  };
}

const isDimmed = () => 'listAsked' in document.documentElement.dataset;
const cards = () => [...document.querySelectorAll('[data-arrive="each"] > *')];
const pageLink = (n: number) => within(screen.getByRole('navigation', { name: dict.collection.pagination.label })).getByRole('link', { name: String(n) });
const colour = (name: string) => within(screen.getByRole('complementary')).getByRole('button', { name });
const viewCount = () => track.mock.calls.filter(([event]) => event.name === 'view_item_list').length;

beforeEach(() => {
  rose = [];
  [push, replace, refresh, track].forEach((mock) => mock.mockReset());
  atWidth(true);
  markDesktop(true);
  Element.prototype.getAnimations = function (this: HTMLElement) {
    if ('arriving' in this.dataset) rose.push(this);
    return [];
  };
  // jsdom lays nothing out: every part stands in the first view.
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 0, 100, 100));
  window.addEventListener('click', noRouter, true);
});
afterEach(() => {
  // While the page still listens: the next test's page is a visit's first again.
  fireEvent.popState(window);
  cleanup();
  window.removeEventListener('click', noRouter, true);
  vi.restoreAllMocks();
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
});

describe('the Listing changes in place (spec #585, #591)', () => {
  it.each([
    ['a page number', async () => userEvent.click(pageLink(2)), `${LIST}?page=2`],
    ['a filter', async () => userEvent.click(colour('Nâu')), `${LIST}?color=brown`],
    ['a sort', async () => {
      await userEvent.click(screen.getByRole('combobox', { name: dict.filters.sort }));
      await userEvent.click(await screen.findByRole('option', { name: dict.filters.sorts['price-asc'] }));
    }, `${LIST}?sort=price-asc`],
    // No click tells of it.
    ['a sort picked with the keyboard', async () => {
      act(() => screen.getByRole('combobox', { name: dict.filters.sort }).focus());
      await userEvent.keyboard('{Enter}');
      await screen.findAllByRole('option');
      await userEvent.keyboard('{ArrowDown}{Enter}');
    }, `${LIST}?sort=bestselling`],
  ])('%s dims the list on the tap; its answer ends the dim and the cards rise, nothing round them', async (_, change, next) => {
    const { land } = await open();
    await change();
    expect(isDimmed()).toBe(true);
    expect(rose).toEqual([]);
    await land(next);
    expect(isDimmed()).toBe(false);
    expect(cards().length).toBeGreaterThan(4);
    expect(rose).toEqual(cards());
  });

  it('a list with no lens rises too, and dims when its filters are cleared', async () => {
    const { land } = await open(`${LIST}?color=vivid`);
    await userEvent.click(within(screen.getByRole('complementary')).getAllByRole('checkbox')[0]);
    await land(`${LIST}?color=vivid&price=over-500k`);
    expect(rose).toContain(screen.getByText(dict.collection.noResults).closest('[data-arrive="each"] > *'));
    await userEvent.click(screen.getByRole('link', { name: dict.filters.clearFilters }));
    expect(isDimmed()).toBe(true);
    await land(LIST);
    expect(isDimmed()).toBe(false);
  });

  it('a picture view neither dims the list nor makes the cards rise', async () => {
    const { land } = await open();
    await userEvent.click(screen.getByRole('button', { name: dict.collection.views.face }));
    expect(replace).toHaveBeenCalledOnce();
    expect(isDimmed()).toBe(false);
    await land(`${LIST}?view=face`);
    expect(rose).toEqual([]);
  });

  it('a change that asks for the address on screen leaves the list as it is, and ends the dim of one on its way', async () => {
    // Typed by hand: the same list as the link's, written another way.
    await open(`${LIST}?color=brown,gray&rx=-1,-1`);
    await userEvent.click(pageLink(1));
    expect(isDimmed()).toBe(false);
    await userEvent.click(colour('Đen'));
    expect(isDimmed()).toBe(true);
    await userEvent.click(pageLink(1));
    expect(isDimmed()).toBe(false);
  });

  // The header's menu stands outside the list: a colour in it filters the list on screen, a group's name leads to its section.
  it('a link anywhere on the page counts: a colour in the menu dims the list, a group’s name drops it and ends the dim', async () => {
    await open();
    render(<><Link href={`${LIST}?color=brown`}>colour</Link><Link href={`${LIST}#color`}>group</Link></>);
    await userEvent.click(screen.getByText('colour'));
    expect(isDimmed()).toBe(true);
    await userEvent.click(screen.getByText('group'));
    expect(isDimmed()).toBe(false);
  });

  it('the X of the power box, tapped before the answer lands, leaves the list dimmed and all its cards rising', async () => {
    const { land } = await open();
    await userEvent.click(pageLink(2));
    await userEvent.click(screen.getByRole('button', { name: dict.filters.sidebar.yourRx.close }));
    expect(isDimmed()).toBe(true);
    await land(`${LIST}?page=2`);
    expect(rose).toEqual(cards());
    sessionStorage.clear();
  });

  it('a list the browser kept as it was left, dimmed, is shown undimmed', async () => {
    await open();
    await userEvent.click(pageLink(2));
    fireEvent(window, new PageTransitionEvent('pageshow', { persisted: true }));
    expect(isDimmed()).toBe(false);
  });

  it('a page opened in another tab does not dim this one', async () => {
    await open();
    fireEvent.click(pageLink(2), { metaKey: true });
    expect(isDimmed()).toBe(false);
  });

  it('Back ends the dim of a change on its way, and nothing rises on the list it brings', async () => {
    const { land } = await open();
    await userEvent.click(pageLink(2));
    await land(`${LIST}?page=2`);
    rose = [];
    await userEvent.click(pageLink(1));
    expect(isDimmed()).toBe(true);
    fireEvent.popState(window);
    expect(isDimmed()).toBe(false);
    await land(LIST);
    expect(rose).toEqual([]);
  });

  it('leaving for a lens with a change on its way ends the dim', async () => {
    await open();
    await userEvent.click(pageLink(2));
    await userEvent.click(document.querySelector('a[href*="/product/"]')!);
    expect(isDimmed()).toBe(false);
  });

  // Two presses in a row move the shopper by an address of their own, here the one on screen.
  it('a second press on the frame drops a page number on its way, and ends its dim', async () => {
    let hold!: (answer: Promise<void>) => void;
    function Answer() {
      const [answer, setAnswer] = useState<Promise<void> | null>(null);
      hold = setAnswer;
      if (answer) use(answer);
      return null;
    }
    refresh.mockImplementation(() => hold(new Promise(() => {})));
    render(<><Suspense><Answer /></Suspense>{await drawn(LIST)}</>);
    // In React's own `act`: `userEvent` would wait for the held answer.
    const press = (control: HTMLElement) => act(async () => control.click());
    await press(screen.getByRole('button', { name: dict.filters.hide }));
    await press(pageLink(2));
    expect(isDimmed()).toBe(true);
    await press(screen.getByRole('button', { name: dict.quiz.close }));
    expect(replace).toHaveBeenLastCalledWith(LIST, { scroll: false });
    expect(isDimmed()).toBe(false);
  });

  it('with a saved power put on as the list arrives, only the lenses it brings rise', async () => {
    const { land } = await open(`${LIST}?sort=newest`);
    await userEvent.click(pageLink(1));
    const before = cards();
    useSessionStore.setState({ user: null, status: 'anonymous' });
    await act(async () => useGuestRxStore.setState({ rx: { left: -10, right: -10 }, loaded: true }));
    expect(replace).toHaveBeenCalledOnce();
    expect(isDimmed()).toBe(false);
    await land(new URL(replace.mock.lastCall![0], window.location.href).href);
    useGuestRxStore.setState({ rx: null });
    useSessionStore.setState({ status: 'unknown' });
    const added = cards().filter((card) => !before.includes(card));
    expect(added.length).toBeGreaterThan(0);
    expect(added.length).toBeLessThan(cards().length);
    expect(rose).toEqual(added);
  });

  it('is counted as seen once for each list of lenses: not on the tap, nor again for other pictures of them', async () => {
    const { land } = await open();
    await waitFor(() => expect(viewCount()).toBe(1));
    const grid = cards()[0].parentElement;
    await userEvent.click(pageLink(2));
    expect(viewCount()).toBe(1);
    await land(`${LIST}?page=2`);
    expect(viewCount()).toBe(2);
    await land(`${LIST}?page=2&view=face`);
    expect(viewCount()).toBe(2);
    // Not drawn anew: a new grid would count its list again.
    expect(cards()[0].parentElement).toBe(grid);
  });
});
