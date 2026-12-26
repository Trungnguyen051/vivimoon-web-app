import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import KnowledgeLayout from './layout';
import ArticlesPageAlone from './page';
import { ArrivalWatch } from '@/components/layout/arrive';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { atWidth } from '@/tests/at-width';
import { inLayout } from '@/tests/in-layout';
import { isDimmed, listCards, noteRises } from '@/tests/note-rises';

const ArticlesPage = inLayout(KnowledgeLayout, ArticlesPageAlone);

let search = '';
vi.mock('next/headers', () => import('@/tests/browser-cookies'));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/vi/articles',
  useSearchParams: () => new URLSearchParams(search),
}));

const LIST = '/vi/articles';
const t = getDictionary('vi').articles;
const rose = noteRises();

/** A visit's first page is the list at `address`; `land` brings the answer to a change of it. `isWatchLate`: `ArrivalWatch` wakes only at the first `land`. */
async function open(address = LIST, { isWatchLate = false } = {}) {
  let isWatching = !isWatchLate;
  const drawn = async (at: string) => {
    const url = new URL(at, window.location.href);
    window.history.replaceState(null, '', url);
    search = url.search;
    return <>{isWatching && <ArrivalWatch />}{await ArticlesPage({ params: Promise.resolve({ locale: 'vi' }), searchParams: Promise.resolve(Object.fromEntries(url.searchParams)) })}</>;
  };
  const view = render(await drawn(address));
  isWatching = true;
  return async (next: string) => {
    const page = await drawn(next);
    await act(async () => view.rerender(page));
  };
}
const chip = () => screen.getByRole('link', { name: t.readingThemes.natural });
const showMore = () => screen.getByRole('link', { name: t.showMore });
const searchBox = () => screen.getByRole('searchbox', { name: t.searchLabel });

beforeEach(() => { atWidth(false); });

describe('the Knowledge list changes in place (#619)', () => {
  it.each([
    ['a Reading Theme', () => userEvent.click(chip()), `${LIST}?theme=natural`],
    ['a search', () => userEvent.type(searchBox(), 'lens{Enter}'), `${LIST}?q=lens`],
    ['a sort', async () => {
      await userEvent.click(screen.getByRole('combobox', { name: t.sortLabel }));
      await userEvent.click(await screen.findByRole('option', { name: t.sorts.oldest }));
    }, `${LIST}?sort=oldest`],
  ])('%s dims it; the answer ends the dim and all its cards rise', async (_, change, next) => {
    const land = await open();
    await change();
    expect(isDimmed()).toBe(true);
    expect(rose).toEqual([]);
    await land(next);
    expect(isDimmed()).toBe(false);
    expect(listCards().length).toBeGreaterThan(0);
    expect(rose).toEqual(listCards());
  });

  it('a search sent before `ArrivalWatch` is awake keeps its dim as that wakes; the answer ends the dim and all its cards rise (#624)', async () => {
    const land = await open(LIST, { isWatchLate: true });
    await userEvent.type(searchBox(), 'lens{Enter}');
    await land(LIST);
    expect(isDimmed()).toBe(true);
    await land(`${LIST}?q=lens`);
    expect(isDimmed()).toBe(false);
    expect(listCards().length).toBeGreaterThan(0);
    expect(rose).toEqual(listCards());
  });

  it('a search answered before `ArrivalWatch` is awake leaves no dim behind (#624)', async () => {
    const land = await open(LIST, { isWatchLate: true });
    await userEvent.type(searchBox(), 'lens{Enter}');
    await land(`${LIST}?q=lens`);
    expect(isDimmed()).toBe(false);
  });

  it('a sort picked after Back, before the list that Back asked for is there, ends its dim as that list lands (#624)', async () => {
    const land = await open(`${LIST}?sort=oldest`);
    // The browser changes the address at once; the list on screen stays until the answer.
    window.history.replaceState(null, '', LIST);
    fireEvent.popState(window);
    await userEvent.click(screen.getByRole('combobox', { name: t.sortLabel }));
    await userEvent.click(await screen.findByRole('option', { name: t.sorts.newest }));
    expect(isDimmed()).toBe(true);
    await land(LIST);
    expect(isDimmed()).toBe(false);
  });

  it('a search for the words on screen brings no new list and dims none; the box lets the phone’s keyboard go', async () => {
    await open(`${LIST}?q=lens`);
    await userEvent.type(searchBox(), '{Enter}');
    expect(isDimmed()).toBe(false);
    expect(searchBox()).not.toHaveFocus();
  });

  it.each([
    ['tapped', () => userEvent.click(showMore())],
    ['pressed with the keyboard', async () => {
      act(() => showMore().focus());
      await userEvent.keyboard('{Enter}');
    }],
    // It drops the change on its way: the rows on screen stay.
    ['tapped with a Reading Theme on its way', async () => {
      await userEvent.click(chip());
      await userEvent.click(showMore());
    }],
  ])('"Xem thêm bài viết", %s, dims nothing, and only the rows it adds rise', async (_, ask) => {
    const land = await open();
    const before = listCards();
    await ask();
    expect(isDimmed()).toBe(false);
    await land(`${LIST}?shown=12`);
    const added = listCards().filter((card) => !before.includes(card));
    expect(added.length).toBeGreaterThan(0);
    expect(added.length).toBe(listCards().length - before.length);
    expect(rose).toEqual(added);
  });

  it('"Xem thêm bài viết" opened in another tab leaves the change on its way dimmed', async () => {
    await open();
    await userEvent.click(chip());
    fireEvent.click(showMore(), { metaKey: true });
    expect(isDimmed()).toBe(true);
  });

  it('all its cards rise when the shopper comes on from a search that found nothing', async () => {
    const land = await open(`${LIST}?q=zzzz`);
    expect(listCards()).toEqual([]);
    await userEvent.click(chip());
    await land(`${LIST}?theme=natural`);
    expect(listCards().length).toBeGreaterThan(0);
    expect(rose).toEqual(listCards());
  });

  it('nothing rises after Back', async () => {
    const land = await open();
    await userEvent.click(chip());
    await land(`${LIST}?theme=natural`);
    rose.length = 0;
    fireEvent.popState(window);
    await land(LIST);
    expect(rose).toEqual([]);
  });
});
