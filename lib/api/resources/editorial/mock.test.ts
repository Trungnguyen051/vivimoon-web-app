import { existsSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { articles } from '@/content/mock';
import { makeupLookSchema, readingThemeSchema } from '@/lib/api/schemas/editorial';
import { FEATURED_SLUG, mockEditorial } from './mock';

const slugs = (list: { slug: string }[]) => list.map((a) => a.slug);

describe('mockEditorial', () => {
  it('lists articles newest first', async () => {
    const dates = (await mockEditorial.listArticles()).articles.map((a) => a.publishedAt);

    expect(dates).toEqual([...dates].sort().reverse());
  });

  it('finds an article by slug, and nothing for an unknown one', async () => {
    const { articles: [first] } = await mockEditorial.listArticles();

    expect((await mockEditorial.getArticleBySlug(first.slug))?.slug).toBe(first.slug);
    expect(await mockEditorial.getArticleBySlug('nope')).toBeNull();
  });

  it('does not expose its own array for callers to sort in place', async () => {
    const { articles: once } = await mockEditorial.listArticles();
    once.reverse();

    expect(slugs((await mockEditorial.listArticles()).articles)).not.toEqual(slugs(once));
  });

  it('narrows to one Reading Theme', async () => {
    const { articles: comfort } = await mockEditorial.listArticles({ readingTheme: 'comfort' });

    expect(comfort.map((a) => a.slug)).toEqual([
      'mat-nhay-cam-deo-lens-mau',
      'silicone-hydrogel-vs-lens-thuong',
      'deo-lens-bao-lau-la-du',
    ]);
  });

  it('matches free text against titles and excerpts', async () => {
    const { articles: found } = await mockEditorial.listArticles({ q: 'gdia' });

    expect(found.map((a) => a.slug)).toEqual(['dia-va-gdia-la-gi']);
  });

  /**
   * The resource takes no locale, and matches every one. A shopper reading the English
   * storefront who half-remembers a Vietnamese phrase still finds the article, and a
   * search never silently depends on which storefront happens to be open.
   */
  it.each([['kỷ yếu'], ['yearbook']])('finds the same article from either language (%s)', async (term) => {
    const { articles: found } = await mockEditorial.listArticles({ q: term });

    expect(found.map((a) => a.slug)).toEqual(['lens-cho-ngay-ky-yeu']);
  });

  /**
   * Vietnamese is typed without tone marks far more often than with them — on a phone
   * keyboard it is the default. A search that only matches fully-accented input fails
   * the most common way a Vietnamese shopper actually types.
   *
   * `đ` is the case that a naive fold misses: it is its own letter rather than `d` with
   * a mark, so NFD leaves it alone and `'Đ'.toLowerCase()` is `'đ'`, not `'d'`.
   */
  it.each([
    ['ky yeu', 'lens-cho-ngay-ky-yeu'],
    ['kỷ yếu', 'lens-cho-ngay-ky-yeu'],
    ['deo lens bao lau', 'deo-lens-bao-lau-la-du'],
    ['Đeo lens bao lâu', 'deo-lens-bao-lau-la-du'],
  ])('matches "%s" however the shopper types the tones', async (term, slug) => {
    const { articles: found } = await mockEditorial.listArticles({ q: term });

    expect(found.map((a) => a.slug)).toContain(slug);
  });

  it('ignores case and surrounding whitespace in a search', async () => {
    const { articles: found } = await mockEditorial.listArticles({ q: '  YEARBOOK  ' });

    expect(found.map((a) => a.slug)).toEqual(['lens-cho-ngay-ky-yeu']);
  });

  /** A blank box is not a filter — typing and clearing must give the whole list back. */
  it('treats an empty search as no search at all', async () => {
    const all = await mockEditorial.listArticles();

    expect(await mockEditorial.listArticles({ q: '   ' })).toEqual(all);
  });

  it('orders oldest first when asked, and newest by default', async () => {
    const oldest = (await mockEditorial.listArticles({ sort: 'oldest' })).articles.map((a) => a.publishedAt);
    const newest = (await mockEditorial.listArticles({ sort: 'newest' })).articles.map((a) => a.publishedAt);

    expect(oldest).toEqual([...oldest].sort());
    expect(newest).toEqual([...oldest].reverse());
    expect(newest).toEqual((await mockEditorial.listArticles()).articles.map((a) => a.publishedAt));
  });

  it('combines a Reading Theme with a search and an order', async () => {
    const { articles: found } = await mockEditorial.listArticles({ readingTheme: 'comfort', q: 'lens', sort: 'oldest' });

    expect(found.map((a) => a.slug)).toEqual([
      'deo-lens-bao-lau-la-du',
      'silicone-hydrogel-vs-lens-thuong',
      'mat-nhay-cam-deo-lens-mau',
    ]);
    // "lens" is in every title of the theme; this word is in one, so the search counts too.
    const narrower = await mockEditorial.listArticles({ readingTheme: 'comfort', q: 'silicone', sort: 'oldest' });
    expect(slugs(narrower.articles)).toEqual(['silicone-hydrogel-vs-lens-thuong']);
  });

  it('returns nothing when a filter matches nothing, rather than everything', async () => {
    expect(await mockEditorial.listArticles({ q: 'khong-co-bai-nao-nhu-vay' })).toEqual({ featured: null, articles: [], total: 0 });
  });

  it('relates to each Article the newest others with its Reading Theme, never itself', async () => {
    // The featured Article relates and is related like any other, though the list read keeps it apart.
    const all = [...articles].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    expect(slugs(all)).toContain(FEATURED_SLUG);
    for (const article of all) {
      const related = await mockEditorial.listRelatedArticles(article.slug);
      expect(related, article.slug).not.toContain(article);
      expect(related, article.slug).toEqual(all.filter((a) => a.readingTheme === article.readingTheme && a.slug !== article.slug));
    }
  });

  it('relates nothing to an address no Article has', async () => {
    expect(await mockEditorial.listRelatedArticles('nope')).toEqual([]);
  });

  describe('the featured Article', () => {
    it('stands apart from the list, which never holds it, in any order and window', async () => {
      for (const query of [{}, { sort: 'oldest' as const }, { start: 2, size: 3 }, { q: '   ' }]) {
        const { featured, articles: list, total } = await mockEditorial.listArticles(query);
        expect(featured?.slug).toBe(FEATURED_SLUG);
        expect(slugs(list)).not.toContain(FEATURED_SLUG);
        expect(total).toBe(articles.length - 1);
      }
    });

    it('is the newest when the drawn one is gone, and nothing when there are no Articles', async () => {
      const kept = [...articles];
      try {
        articles.splice(articles.findIndex((a) => a.slug === FEATURED_SLUG), 1);
        const { featured, articles: list } = await mockEditorial.listArticles();
        const newest = [...articles].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0];
        expect(featured).toBe(newest);
        expect(list).not.toContain(newest);
        articles.length = 0;
        expect(await mockEditorial.listArticles()).toEqual({ featured: null, articles: [], total: 0 });
      } finally {
        articles.splice(0, articles.length, ...kept);
      }
    });

    it('is a match like any other while a search or a Reading Theme narrows the list, and is counted', async () => {
      const drawn = articles.find((a) => a.slug === FEATURED_SLUG)!;
      for (const title of Object.values(drawn.title)) {
        expect(await mockEditorial.listArticles({ q: title })).toEqual({ featured: null, articles: [drawn], total: 1 });
      }
      for (const readingTheme of readingThemeSchema.options) {
        const own = articles.filter((a) => a.readingTheme === readingTheme);
        const { featured, articles: list, total } = await mockEditorial.listArticles({ readingTheme });
        expect(featured, readingTheme).toBeNull();
        expect(slugs(list).sort(), readingTheme).toEqual(slugs(own).sort());
        expect(total, readingTheme).toBe(own.length);
      }
    });
  });

  it('returns one window of the list with the total of all of it', async () => {
    const { articles: all, total } = await mockEditorial.listArticles();
    expect(total).toBe(all.length);
    expect(await mockEditorial.listArticles({ start: 0, size: 6 })).toMatchObject({ articles: all.slice(0, 6), total });
    expect(await mockEditorial.listArticles({ start: 6, size: 3 })).toMatchObject({ articles: all.slice(6, 9), total });
    expect(await mockEditorial.listArticles({ start: total, size: 6 })).toMatchObject({ articles: [], total });
  });

  it('returns Makeup Looks with a sample video that is in the repo, and one without, so both states show', async () => {
    const looks = await mockEditorial.listMakeupLooks();
    for (const look of looks) expect(makeupLookSchema.safeParse(look).success, look.id).toBe(true);

    const videos = looks.flatMap((look) => look.video ?? []);
    expect(videos).toHaveLength(looks.length - 1);
    for (const video of videos) expect(existsSync(`public${video}`), video).toBe(true);
  });

  it('refuses a Makeup Look whose video is an empty address', async () => {
    const [look] = await mockEditorial.listMakeupLooks();
    expect(makeupLookSchema.safeParse({ ...look, video: '' }).success).toBe(false);
  });
});

describe('mockEditorial.getAbout', () => {
  it('returns as many of each thing as the frames draw', async () => {
    const page = await mockEditorial.getAbout();

    expect(page.figures.map((figure) => figure.value.vi)).toEqual(['30', '50k', '12 năm']);
    expect(page.opening.pictures).toHaveLength(4);
    expect(page.story.pictures).toHaveLength(6);
    expect(page.philosophy.cards).toHaveLength(3);
    expect(page.beliefs.items).toHaveLength(4);
  });

  /** Vivimoon owes the 14 pictures, so none is described yet; a stand-in that 404s would look the same as no picture. */
  it('stands a picture that exists in for each of the 14', async () => {
    const { opening, story, philosophy, beliefs } = await mockEditorial.getAbout();
    const pictures = [...opening.pictures, ...story.pictures, ...philosophy.cards.map((card) => card.picture), beliefs.picture];

    expect(pictures).toHaveLength(14);
    for (const { src, alt } of pictures) {
      expect(existsSync(`public${src}`), src).toBe(true);
      expect(alt).toBeUndefined();
    }
  });
});
