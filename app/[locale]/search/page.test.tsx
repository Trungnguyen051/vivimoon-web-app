import { describe, it, expect, vi, beforeEach, onTestFinished } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SearchLayout from './layout';
import SearchPageAlone, { generateMetadata } from './page';
import { mockSearch } from '@/lib/api/resources/search/mock';
import { editorial } from '@/lib/api/resources/editorial';
import { SEARCH_MAX_LENGTH, SEARCH_PAGE_SIZES, SEARCH_SORTS, SEARCH_TABS, type SearchTab } from '@/lib/api/schemas/search';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { readingMinutes } from '@/lib/editorial/reading-time';
import { formatDate } from '@/lib/utils/format';
import { withLongResults } from '@/tests/long-results';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import { inLayout } from '@/tests/in-layout';

const SearchPage = inLayout(SearchLayout, SearchPageAlone);

const track = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/analytics', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/analytics/analytics')>()),
  track,
}));
/** The lists reported as seen; the words are the `search` event's alone (#553). */
const lists = () => track.mock.calls.map(([event]) => event).filter((event) => event.name === 'view_item_list');
/** The address the page is open at: what the sort control reads and edits. */
let at = new URL('https://vivimoon.test');
const push = vi.fn();
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => at.pathname,
  useSearchParams: () => at.searchParams,
}));

/** Goes to an address: what the route is asked for there, as Next hands it over. */
const propsAt = (address: string) => {
  const url = (at = new URL(address, 'https://vivimoon.test'));
  const [, locale, page] = url.pathname.split('/');
  expect(page).toBe('search');
  const query: Record<string, string | string[]> = {};
  for (const key of url.searchParams.keys()) {
    const all = url.searchParams.getAll(key);
    query[key] = all.length > 1 ? all : all[0];
  }
  return { params: Promise.resolve({ locale }), searchParams: Promise.resolve(query) };
};
async function open(address: string) {
  cleanup();
  return render(await SearchPage(propsAt(address)));
}

const tabs = (locale: Locale) => within(screen.getByRole('navigation', { name: getDictionary(locale).search.tabsLabel }));
const tabName = (locale: Locale, tab: SearchTab, count: number) => {
  const t = getDictionary(locale).search;
  return fill(t.tabLabel, { label: t.tabs[tab], count });
};
const lensSlugs = () =>
  [...document.querySelectorAll('a[aria-hidden="true"][href*="/product/"]')].map((a) => a.getAttribute('href')!.split('/product/')[1]);
const pager = (locale: Locale) => screen.queryByRole('navigation', { name: getDictionary(locale).collection.pagination.label });
const pageNumbers = (locale: Locale) => within(pager(locale)!).getAllByRole('link').filter((a) => /^\d+$/.test(a.textContent!));
const articleLinks = () => screen.queryAllByRole('link').filter((a) => a.getAttribute('href')!.includes('/articles/'));

describe.each(locales)('the results page (%s)', (locale) => {
  const dict = getDictionary(locale);
  const t = dict.search;

  beforeEach(() => track.mockClear());

  it('titles the page and the browser tab with the words as typed', async () => {
    await open(`/${locale}/search?q=Gr%C3%A0y`);
    const title = screen.getByRole('heading', { level: 1 });
    // One wording per width; CSS shows one of them.
    expect(title).toHaveTextContent(fill(t.title, { q: 'Grày' }));
    expect(title).toHaveTextContent(fill(t.resultsFor, { q: 'Grày' }));
    expect(await generateMetadata(propsAt(`/${locale}/search?q=Gr%C3%A0y`))).toEqual({ title: fill(t.title, { q: 'Grày' }), robots: { index: false, follow: false } });
  });

  // A share preview is followed to its share address: without the words that is the product list, not these results.
  it('gives a shared link the words, the tab, the order and the page of its own address', async () => {
    vi.stubEnv('SITE_URL', 'https://example.com');
    onTestFinished(() => void vi.unstubAllEnvs());
    const asked = '/search?q=gray&tab=lens&sort=price-asc&page=2';
    const { openGraph, alternates } = await generateMetadata(propsAt(`/${locale}${asked}`));
    expect(openGraph?.url).toBe(`https://example.com/${locale}${asked}`);
    expect(alternates).toBeUndefined();
  });

  it('shows the first lenses, then the first Articles, in the order received', async () => {
    const found = await mockSearch.getResults({ q: 'lens', tab: 'all' });
    await open(`/${locale}/search?q=lens`);

    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([t.tabs.lens, t.tabs.blog]);
    expect(lensSlugs()).toEqual(found.lenses.map((lens) => lens.slug));
    expect(lensSlugs()).toHaveLength(SEARCH_PAGE_SIZES.all.lenses);
    expect(articleLinks().map((a) => a.getAttribute('href'))).toEqual(found.articles.map((a) => `/${locale}/articles/${a.slug}`));
    expect(articleLinks()).toHaveLength(SEARCH_PAGE_SIZES.all.articles);
  });

  it('loads the first lens’s picture at once and the others as they near the screen', async () => {
    const { container } = await open('/vi/search?q=gray');
    const pictures = [...container.querySelectorAll('a[aria-hidden="true"][href*="/product/"] img')];
    expect(pictures.length).toBeGreaterThan(1);
    expect(pictures.map((img) => img.getAttribute('loading'))).toEqual(['eager', ...Array(pictures.length - 1).fill('lazy')]);
  });

  it('each tab carries its total and opens its own results for the same words', async () => {
    const { lensTotal, articleTotal } = await mockSearch.getResults({ q: 'lens', tab: 'all' });
    const counts = { all: lensTotal + articleTotal, lens: lensTotal, blog: articleTotal };
    // A sort and a page on the address are dropped by every tab's link.
    await open(`/${locale}/search?q=lens&tab=lens&sort=price-asc&page=2`);
    const hrefs = SEARCH_TABS.map((tab) => tabs(locale).getByRole('link', { name: tabName(locale, tab, counts[tab]) }).getAttribute('href')!);
    expect(hrefs).toEqual([`/${locale}/search?q=lens`, `/${locale}/search?q=lens&tab=lens`, `/${locale}/search?q=lens&tab=blog`]);

    for (const [i, tab] of SEARCH_TABS.entries()) {
      await open(hrefs[i]);
      expect(tabs(locale).getByRole('link', { current: 'page' })).toHaveTextContent(tabName(locale, tab, counts[tab]));
      expect(lensSlugs()).toHaveLength(Math.min(SEARCH_PAGE_SIZES[tab].lenses, lensTotal));
      expect(articleLinks()).toHaveLength(Math.min(SEARCH_PAGE_SIZES[tab].articles, articleTotal));
    }
  });

  const sortBox = () => screen.queryByRole('combobox', { name: dict.filters.sort });

  it('offers the product list’s sorts without "discount" on the Lens tab', () => withLongResults(async () => {
    await open(`/${locale}/search?q=lens&tab=lens`);
    expect(sortBox()).toHaveTextContent(dict.filters.sorts.default);
    await userEvent.click(sortBox()!);
    expect((await screen.findAllByRole('option')).map((o) => o.textContent)).toEqual(
      (['default', 'bestselling', 'price-asc', 'price-desc', 'newest'] as const).map((sort) => dict.filters.sorts[sort]),
    );
  }));

  it.each(SEARCH_SORTS)('sorts the Lens tab by %s, in the address and back on page 1', (sort) => withLongResults(async () => {
    await open(`/${locale}/search?q=lens&tab=lens&sort=${sort === 'newest' ? 'price-asc' : 'newest'}&page=2`);
    push.mockClear();
    await userEvent.click(sortBox()!);
    await userEvent.click(await screen.findByRole('option', { name: dict.filters.sorts[sort] }));
    const next = push.mock.lastCall![0] as string;
    expect(next).toBe(`/${locale}/search?q=lens&tab=lens${sort === 'default' ? '' : `&sort=${sort}`}`);
    await open(next);
    expect(sortBox()).toHaveTextContent(dict.filters.sorts[sort]);
    expect(lensSlugs()).toEqual((await mockSearch.getResults({ q: 'lens', tab: 'lens', sort })).lenses.map((lens) => lens.slug));
  }));

  it('draws the sort above found lenses on the Lens tab only', async () => {
    for (const [query, shown] of [['q=gray&tab=lens', true], ['q=gray', false], ['q=gray&tab=blog', false], ['q=đeo lens&tab=lens', false]] as const) {
      await open(`/${locale}/search?${query}`);
      expect(sortBox() !== null, query).toBe(shown);
    }
  });

  it.each(['lens', 'blog'] as const)('numbers the pages of the %s tab, each number followed to its page with the sort kept', (tab) => withLongResults(async () => {
    const sorted = tab === 'lens' ? '&sort=price-asc' : '';
    const first = `/${locale}/search?q=lens&tab=${tab}${sorted}`;
    const shown = () => (tab === 'lens' ? lensSlugs() : articleLinks().map((a) => a.getAttribute('href')!.split('/articles/')[1]));
    const answer = async (page: number) => {
      const found = await mockSearch.getResults({ q: 'lens', tab, page, sort: tab === 'lens' ? 'price-asc' : undefined });
      return (tab === 'lens' ? found.lenses : found.articles).map((item) => item.slug);
    };
    await open(first);
    const hrefs = pageNumbers(locale).map((a) => a.getAttribute('href')!);
    expect(hrefs).toEqual([first, `${first}&page=2`, `${first}&page=3`]);
    for (const [i, href] of hrefs.entries()) {
      await open(href);
      expect(within(pager(locale)!).getByRole('link', { current: 'page' })).toHaveTextContent(String(i + 1));
      expect(shown()).toEqual(await answer(i + 1));
    }
    // Past the last page: the last one, as on the product list.
    await open(`${first}&page=99`);
    expect(within(pager(locale)!).getByRole('link', { current: 'page' })).toHaveTextContent('3');
    expect(shown()).toEqual(await answer(3));
  }));

  it('draws no page numbers for one page, nor on "Tất cả"', async () => {
    for (const tab of ['lens', 'blog']) {
      await open(`/${locale}/search?q=lens&tab=${tab}`);
      expect(pager(locale), tab).toBeNull();
    }
    await withLongResults(async () => {
      await open(`/${locale}/search?q=lens&page=2`);
      expect(pager(locale)).toBeNull();
      expect(lensSlugs()).toEqual((await mockSearch.getResults({ q: 'lens', tab: 'all' })).lenses.map((lens) => lens.slug));
    });
  });

  it('reads a sort or a page that is not valid as absent', () => withLongResults(async () => {
    await open(`/${locale}/search?q=lens&tab=lens&sort=discount&page=abc`);
    expect(sortBox()).toHaveTextContent(dict.filters.sorts.default);
    expect(within(pager(locale)!).getByRole('link', { current: 'page' })).toHaveTextContent('1');
    expect(lensSlugs()).toEqual((await mockSearch.getResults({ q: 'lens', tab: 'lens' })).lenses.map((lens) => lens.slug));
    expect(pageNumbers(locale)[1]).toHaveAttribute('href', `/${locale}/search?q=lens&tab=lens&page=2`);
  }));

  it('reads an unknown tab as "Tất cả"', async () => {
    await open(`/${locale}/search?q=gray&tab=guides`);
    expect(tabs(locale).getByRole('link', { current: 'page' })).toHaveAttribute('href', `/${locale}/search?q=gray`);
  });

  /** What each kind's empty block is found by: "đeo lens" is in Article titles only, "trong suốt" in lenses only (spec #484). */
  const oneKind = { lens: 'đeo lens', blog: 'trong suốt' } as const;
  const headings = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
  const productList = () => screen.queryAllByRole('link').filter((a) => a.getAttribute('href') === `/${locale}/collection/all-lenses`);

  it.each(['lens', 'blog'] as const)('shows the empty block for the kind not found, and its tab reads (0) (%s)', async (missing) => {
    const q = encodeURIComponent(oneKind[missing]);
    await open(`/${locale}/search?q=${q}`);
    expect(tabs(locale).getByRole('link', { name: tabName(locale, missing, 0) })).toBeInTheDocument();
    expect(headings()).toEqual(missing === 'lens'
      ? [t.tabs.lens, t.empty.title.lens, t.tabs.blog]
      : [t.tabs.lens, t.tabs.blog, t.empty.title.blog]);
    expect(screen.getByText(t.empty.text)).toBeInTheDocument();
    expect((missing === 'lens' ? articleLinks() : lensSlugs()).length).toBeGreaterThan(0);

    // The kind's own tab holds that block and nothing else.
    await open(`/${locale}/search?q=${q}&tab=${missing}`);
    expect(tabs(locale).getByRole('link', { current: 'page' })).toHaveTextContent(tabName(locale, missing, 0));
    expect(headings()).toEqual([t.tabs[missing], t.empty.title[missing]]);
    expect([...lensSlugs(), ...articleLinks()]).toEqual([]);
  });

  it('offers the product list where no lens was found, and only there', async () => {
    await open(`/${locale}/search?q=${encodeURIComponent(oneKind.lens)}`);
    // One wording per width; CSS shows one of them.
    expect(productList().map((a) => [...a.children].map((span) => span.textContent))).toEqual([[t.empty.shop.mobile, t.empty.shop.desktop]]);
    expect(resolveRoute(SEGMENT_ROOT, pathSegments(productList()[0].getAttribute('href')!, { stripLocale: true }))).not.toBeNull();
    await open(`/${locale}/search?q=${encodeURIComponent(oneKind.blog)}`);
    expect(productList()).toEqual([]);
  });

  it.each(SEARCH_TABS)('with nothing found shows no tabs, the empty state, the popular keywords and four best-selling lenses (tab %s)', async (tab) => {
    const opening = await mockSearch.getOpeningContent(locale);
    await open(`/${locale}/search?q=${encodeURIComponent('kính râm')}&tab=${tab}`);
    expect(screen.queryByRole('navigation', { name: t.tabsLabel })).not.toBeInTheDocument();
    expect(headings()).toEqual([t.empty.title.all, t.popularKeywords, t.suggested]);
    expect(screen.getByText(t.empty.text)).toBeInTheDocument();
    expect(productList()).toEqual([]);
    expect(within(screen.getByRole('region', { name: t.popularKeywords })).getAllByRole('link').map((a) => a.textContent)).toEqual(opening.keywords);
    expect(lensSlugs()).toEqual(opening.lenses.map((lens) => lens.slug));
    expect(lensSlugs()).toHaveLength(4);
  });

  it('leaves out the keywords or the lenses, heading included, when the read has none', async () => {
    vi.spyOn(mockSearch, 'getOpeningContent').mockResolvedValueOnce({ keywords: [], lenses: [] });
    await open(`/${locale}/search?q=${encodeURIComponent('kính râm')}`);
    expect(headings()).toEqual([t.empty.title.all]);
  });

  it('each popular keyword opens its results', async () => {
    await open(`/${locale}/search?q=${encodeURIComponent('kính râm')}`);
    const chips = within(screen.getByRole('region', { name: t.popularKeywords })).getAllByRole('link')
      .map((a) => ({ keyword: a.textContent!, href: a.getAttribute('href')! }));
    expect(chips).toHaveLength(6);
    for (const { keyword, href } of chips) {
      await open(href);
      expect(screen.getByRole('searchbox', { name: t.field.label })).toHaveValue(keyword);
      expect(tabs(locale).getByRole('link', { current: 'page' })).toHaveAttribute('href', href);
      expect([...lensSlugs(), ...articleLinks()].length).toBeGreaterThan(0);
    }
  });

  it('draws an Article as its picture, title, reading time and date, opening the Article', async () => {
    await open(`/${locale}/search?q=gray&tab=blog`);
    const [article] = (await mockSearch.getResults({ q: 'gray', tab: 'blog' })).articles;
    const [card] = articleLinks();
    const minutes = fill(dict.articles.readingTime, { count: readingMinutes(article.body[locale]) });
    expect(card).toHaveTextContent(`${article.title[locale]}${minutes} · ${formatDate(article.publishedAt)}`);
    expect(await editorial.getArticleBySlug(card.getAttribute('href')!.split('/articles/')[1])).toEqual(article);
    // Every "gray" of the title, as it is written there.
    expect([...card.querySelectorAll('mark')].map((m) => m.textContent)).toEqual(article.title[locale].match(/gray/gi));
  });

  it('fills the field with the words, a GET form to this page', async () => {
    await open(`/${locale}/search?q=%20gray%20&tab=lens`);
    const field = screen.getByRole('searchbox', { name: t.field.label });
    expect(field).toHaveValue('gray');
    expect(field).toHaveAttribute('maxlength', String(SEARCH_MAX_LENGTH));
    const form = field.closest('form')!;
    expect(form.getAttribute('action')).toBe(`/${locale}/search`);
    expect(form.method).toBe('get');
    // Only the words: a new Search opens "Tất cả".
    expect([...new FormData(form).keys()]).toEqual(['q']);
  });

  it('empties the field with its × and keeps the cursor there', async () => {
    await open(`/${locale}/search?q=gray`);
    await userEvent.click(screen.getByRole('button', { name: t.field.clear }));
    const field = screen.getByRole('searchbox', { name: t.field.label });
    expect(field).toHaveValue('');
    expect(field).toHaveFocus();
    expect(screen.queryByRole('button', { name: t.field.clear })).not.toBeInTheDocument();
  });

  it.each(['tab=blog', 'tab=lens&sort=newest', 'tab=lens&page=2'])('fills the field with the words again when a tab, a sort or a page opens (%s)', async (next) => {
    const page = await open(`/${locale}/search?q=gray&tab=lens`);
    await userEvent.click(screen.getByRole('button', { name: t.field.clear }));
    page.rerender(await SearchPage(propsAt(`/${locale}/search?q=gray&${next}`)));
    expect(screen.getByRole('searchbox', { name: t.field.label })).toHaveValue('gray');
  });

  it('reports its lenses as the list "search"', async () => {
    await open(`/${locale}/search?q=gray`);
    expect(track).toHaveBeenCalledWith(expect.objectContaining({
      name: 'view_item_list', params: expect.objectContaining({ item_list_id: 'search' }),
    }));
  });

  // Every word has to match, so more words find some of the same lenses: a list that only shrank, yet another Search.
  it('reports the lenses of a narrower Search again, without its words', async () => {
    track.mockClear();
    const page = await open(`/${locale}/search?q=hazel&tab=lens`);
    const wide = lensSlugs();
    page.rerender(await SearchPage(propsAt(`/${locale}/search?q=hazel%20brown&tab=lens`)));
    const narrow = lensSlugs();
    expect(narrow.length).toBeGreaterThan(0);
    expect(wide).toEqual(expect.arrayContaining(narrow));
    expect(lists()).toHaveLength(2);
    for (const event of lists()) expect(event.params).toEqual({ item_list_id: 'search', items: expect.any(Array) });
  });

  it('reports the suggested lenses again for another Search that finds nothing, without its words', async () => {
    const page = await open(`/${locale}/search?q=zzqx`);
    const suggested = lensSlugs();
    page.rerender(await SearchPage(propsAt(`/${locale}/search?q=qqxz`)));
    expect(suggested.length).toBeGreaterThan(0);
    expect(lensSlugs()).toEqual(suggested);
    expect(lists()).toHaveLength(2);
    for (const event of lists()) expect(event.params).toEqual({ item_list_id: 'search', items: expect.any(Array) });
  });

  it.each(['', '?q=', '?q=%20%20', '?tab=lens', `?q=${'a'.repeat(SEARCH_MAX_LENGTH + 1)}`])('opens the product list without words (%s)', async (query) => {
    await expect(SearchPage(propsAt(`/${locale}/search${query}`)))
      .rejects.toMatchObject({ digest: expect.stringContaining(`;/${locale}/collection/all-lenses;`) });
    expect(await generateMetadata(propsAt(`/${locale}/search${query}`))).toEqual({ title: t.noWordsTitle, robots: { index: false, follow: false } });
  });

  it('takes the first of repeated words', async () => {
    await open(`/${locale}/search?q=gray&q=brown`);
    expect(screen.getByRole('searchbox')).toHaveValue('gray');
  });
});
