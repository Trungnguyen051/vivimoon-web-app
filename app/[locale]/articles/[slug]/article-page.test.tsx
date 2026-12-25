import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import ArticlesLayout from '@/app/[locale]/articles/(list)/layout';
import ArticlesPageAlone from '@/app/[locale]/articles/(list)/page';
import { articles } from '@/content/mock';
import { catalog } from '@/lib/api/resources/catalog';
import { editorial } from '@/lib/api/resources/editorial';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import ArticleLayout from './layout';
import ArticlePageAlone from './page';
import { inLayout } from '@/tests/in-layout';

const ArticlePage = inLayout(ArticleLayout, ArticlePageAlone);
const ArticlesPage = inLayout(ArticlesLayout, ArticlesPageAlone);

vi.mock('next/navigation', async (orig) => ({
  ...(await orig<typeof import('next/navigation')>()),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => vi.restoreAllMocks());

/** The Article whose body has all three kinds of block, and one that is alone under its Reading Theme. */
const drawn = articles.find((a) => a.slug === 'savage-gray-hay-slayed-gray')!;
const alone = articles.find((a) => a.slug === 'lens-cho-ngay-ky-yeu')!;

const open = async (slug: string, locale: Locale = 'vi') =>
  render(await ArticlePage({ params: Promise.resolve({ locale, slug }) }));

/** The section under the text; its cards (desktop) come first, its rows (phone) second. */
const relatedLists = (locale: Locale = 'vi') => {
  const section = screen.getByRole('heading', { level: 2, name: getDictionary(locale).articles.relatedTitle }).closest('section')!;
  return within(section).getAllByRole('list');
};
const hrefsIn = (list: HTMLElement) => within(list).getAllByRole('link').map((a) => a.getAttribute('href'));

describe('an Article page', () => {
  it.each([['vi', 'Kiến thức', 'Bài viết'], ['en', 'Knowledge', 'Article']] as const)(
    'has a breadcrumb whose first part opens the Knowledge list and whose second is a fixed word (%s)',
    async (locale, first, second) => {
      await open(drawn.slug, locale);
      const crumbs = within(screen.getByRole('navigation', { name: getDictionary(locale).common.breadcrumb }));
      expect(crumbs.getAllByRole('link').map((a) => a.textContent)).toEqual([first, second]);
      expect(crumbs.getByRole('link', { current: 'page' })).toHaveTextContent(second);

      const href = crumbs.getByRole('link', { name: first }).getAttribute('href')!;
      expect(href).toBe(`/${locale}/articles`);
      // Followed: the address is the list's own page, and that page is the list.
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(href, { stripLocale: true }))).toEqual({ viaDynamic: false });
      cleanup();
      render(await ArticlesPage({ params: Promise.resolve({ locale }), searchParams: Promise.resolve({}) }));
      expect(screen.getByRole('heading', { level: 1, name: first })).toBeInTheDocument();
    },
  );

  it.each([['vi', '1 phút đọc · 18/11/2026'], ['en', '1 min read · 18/11/2026']] as const)(
    'shows the title, one line with the Reading Time and the date, the picture, then the text (%s)',
    async (locale, line) => {
      const { container } = await open(drawn.slug, locale);
      const article = container.querySelector('article')!;
      // The title and the picture stand in the layout, above the loading screen; the text names itself by the title.
      const header = container.querySelector('header')!;
      const [, picture] = header.parentElement!.children;
      expect(header.parentElement!.children).toHaveLength(2);
      expect(article).toHaveAccessibleName(drawn.title[locale]);
      const [body] = article.children;
      expect(article.children).toHaveLength(1);
      expect([...header.children].map((el) => el.textContent)).toEqual([drawn.title[locale], line]);
      expect(header.firstElementChild).toBe(screen.getByRole('heading', { level: 1 }));
      expect(within(picture as HTMLElement).getByRole('presentation').getAttribute('src')).toContain(encodeURIComponent(drawn.image));
      for (const part of [header, article]) expect(part).not.toHaveTextContent(drawn.author);

      // One subheading and two pictures between the paragraphs, so the frames' shape shows (`1091:1480`).
      expect(drawn.body[locale].map((b) => b.kind))
        .toEqual(['paragraph', 'subheading', 'paragraph', 'picture', 'paragraph', 'picture', 'paragraph']);
      const shown = [...body.children].map((el) => el.querySelector('img') ?? el).map((el) => [el.tagName, el.textContent || el.getAttribute('alt')]);
      const tags = { paragraph: 'P', subheading: 'H2', picture: 'IMG' };
      expect(shown).toEqual(drawn.body[locale].map((b) => [tags[b.kind], b.kind === 'picture' ? b.alt : b.text]));
    },
  );

  it.each(locales)('shows the related Articles as cards and as rows, each opening its Article (%s)', async (locale) => {
    const related = await editorial.listRelatedArticles(drawn.slug);
    const expected = related.map((a) => `/${locale}/articles/${a.slug}`);
    expect(expected.length).toBeGreaterThan(0);
    await open(drawn.slug, locale);
    const [cards, rows] = relatedLists(locale);
    expect(hrefsIn(cards)).toEqual(expected);
    expect(hrefsIn(rows)).toEqual(expected);
    // Followed: each address is the related Article's own page.
    for (const [i, href] of expected.entries()) {
      cleanup();
      await open(href.split('/').at(-1)!, locale);
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(related[i].title[locale]);
    }
  });

  it('shows the first three related Articles, in the order the read returns them', async () => {
    const answer = articles.filter((a) => a !== drawn).slice(0, 5).reverse();
    vi.spyOn(editorial, 'listRelatedArticles').mockResolvedValue(answer);
    await open(drawn.slug);
    for (const list of relatedLists()) {
      expect(hrefsIn(list)).toEqual(answer.slice(0, 3).map((a) => `/vi/articles/${a.slug}`));
    }
  });

  it('leaves the related section out whole when there are none', async () => {
    expect(await editorial.listRelatedArticles(alone.slug)).toEqual([]);
    const { container } = await open(alone.slug);
    expect(screen.queryByText(getDictionary('vi').articles.relatedTitle)).not.toBeInTheDocument();
    expect(container.querySelector('section')).toBeNull();
  });

  /** No lenses, closing banner, Reading Theme label or share control, on any Article: nothing on the page but what the frames draw. */
  it('links to the Knowledge list and to related Articles only, has no button, and never reads the catalog', async () => {
    const reads = Object.keys(catalog)
      .filter((key): key is keyof typeof catalog => typeof catalog[key as keyof typeof catalog] === 'function')
      .map((key) => vi.spyOn(catalog, key));
    expect(reads.length).toBeGreaterThan(0);

    for (const article of articles) {
      const { container } = await open(article.slug);
      const hrefs = [...container.querySelectorAll('a')].map((a) => a.getAttribute('href')!);
      expect(hrefs.filter((href) => !/^\/vi\/articles(\/[\w-]+)?$/.test(href)), article.slug).toEqual([]);
      expect(screen.queryAllByRole('button'), article.slug).toEqual([]);
      const tagsBeside = (selector: string) => [...container.querySelector(selector)!.parentElement!.children].map((el) => el.tagName);
      // The breadcrumb and the box of the title and picture; then the text and the related Articles.
      expect(tagsBeside('nav'), article.slug).toEqual(['NAV', 'DIV']);
      expect(tagsBeside('article'), article.slug)
        .toEqual(['ARTICLE', ...((await editorial.listRelatedArticles(article.slug)).length > 0 ? ['SECTION'] : [])]);
      for (const part of [container.querySelector('header')!, container.querySelector('article')!]) {
        expect(within(part).queryByText(getDictionary('vi').articles.readingThemes[article.readingTheme]), article.slug).toBeNull();
      }
      cleanup();
    }
    for (const spy of reads) expect(spy).not.toHaveBeenCalled();
  });

  it('shows the not-found page for an address no Article has', async () => {
    await expect(open('khong-co-bai-nao')).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  });
});
