import { describe, it, expect } from 'vitest';
import { localizedTextSchema, localizedBodySchema, localizedBlocksSchema, aboutSchema, articleSchema, type About } from './editorial';
import { locales } from '@/lib/i18n/config';
import { about, articles } from '@/content/mock';

const body = Object.fromEntries(locales.map((locale) => [locale, [{ id: 'a', kind: 'paragraph', text: 'a' }]]));

describe('editorial schemas', () => {
  /**
   * Article translations live in the fixtures rather than the dictionary, so they
   * miss the parity the `Dictionary` type gives UI copy. Adding a locale must fail
   * here rather than silently leave every article untranslated in it.
   */
  it.each([
    ['localizedText', localizedTextSchema],
    ['localizedBody', localizedBodySchema],
    ['localizedBlocks', localizedBlocksSchema],
  ])('%s covers exactly the supported locales', (_name, schema) => {
    expect(Object.keys(schema.shape).sort()).toEqual([...locales].sort());
  });

  it('rejects a publishedAt that is not a plain date', () => {
    const article = {
      slug: 'x', image: '/x.png', publishedAt: '28/09/2026', readingTheme: 'beginner', author: 'A',
      title: { vi: 'a', en: 'a' }, excerpt: { vi: 'a', en: 'a' }, body,
    };

    expect(articleSchema.safeParse(article).success).toBe(false);
    expect(articleSchema.safeParse({ ...article, publishedAt: '2026-09-28' }).success).toBe(true);
  });

  /**
   * A Reading Theme is what the Knowledge index filters by and what every card wears
   * as its eyebrow, so an Article without one has no place in the index and no label
   * on its card. Required rather than optional for that reason — and a free string
   * would let a typo file an article under a theme no chip can select.
   */
  it('requires a Reading Theme the taxonomy actually has', () => {
    const article = {
      slug: 'x', image: '/x.png', publishedAt: '2026-09-28', author: 'A',
      title: { vi: 'a', en: 'a' }, excerpt: { vi: 'a', en: 'a' }, body,
    };

    expect(articleSchema.safeParse(article).success).toBe(false);
    expect(articleSchema.safeParse({ ...article, readingTheme: 'nonsense' }).success).toBe(false);
    expect(articleSchema.safeParse({ ...article, readingTheme: 'care' }).success).toBe(true);
  });

  /**
   * The Knowledge index states, on every Article it lists, author · reading time · date
   * (#129). Reading time is derived and the date is already required, so the byline is
   * the only one of the three a fixture could omit — and an empty one renders as a
   * dangling separator rather than as anything a reader can see is missing.
   */
  it('requires a byline with something in it', () => {
    const article = {
      slug: 'x', image: '/x.png', publishedAt: '2026-09-28', readingTheme: 'care',
      title: { vi: 'a', en: 'a' }, excerpt: { vi: 'a', en: 'a' }, body,
    };

    expect(articleSchema.safeParse(article).success).toBe(false);
    expect(articleSchema.safeParse({ ...article, author: '' }).success).toBe(false);
    expect(articleSchema.safeParse({ ...article, author: 'Ngọc Hân' }).success).toBe(true);
  });

  it('takes a body of blocks, not of plain strings, and every sample Article is one', () => {
    for (const article of articles) expect(articleSchema.safeParse(article).error, article.slug).toBeUndefined();
    expect(articleSchema.safeParse({ ...articles[0], body: { vi: ['a'], en: ['a'] } }).success).toBe(false);
  });
});

describe('the About page', () => {
  it('takes what the mock returns', () => {
    expect(aboutSchema.safeParse(about).error).toBeUndefined();
  });

  /** Each list of the page, emptied and then with its first item twice. */
  const LISTS: [string, (page: About) => unknown[]][] = [
    ['opening pictures', (page) => page.opening.pictures],
    ['figures', (page) => page.figures],
    ['story pictures', (page) => page.story.pictures],
    ['philosophy cards', (page) => page.philosophy.cards],
    ['beliefs', (page) => page.beliefs.items],
  ];

  it.each(LISTS)('refuses no %s, and two that share an id', (_name, listOf) => {
    const empty = structuredClone(about);
    listOf(empty).length = 0;
    expect(aboutSchema.safeParse(empty).success).toBe(false);

    const repeated = structuredClone(about);
    listOf(repeated).push(structuredClone(listOf(repeated)[0]));
    expect(aboutSchema.safeParse(repeated).success).toBe(false);
  });

  it.each(locales)('refuses a story with no paragraph in one language (%s)', (locale) => {
    const page = structuredClone(about);
    page.story.paragraphs[locale] = [];
    expect(aboutSchema.safeParse(page).success).toBe(false);
  });

  it('refuses a title of one line or of three', () => {
    const [first, second] = about.opening.title;
    for (const title of [[first], [first, second, first]]) {
      expect(aboutSchema.safeParse({ ...about, opening: { ...about.opening, title } }).success, `${title.length} lines`).toBe(false);
    }
  });

  /** Every text of the page, wherever it is: an object with the languages as its keys. */
  function texts(node: unknown): Record<string, unknown>[] {
    if (!node || typeof node !== 'object') return [];
    if (locales.every((locale) => locale in node)) return [node as Record<string, unknown>];
    return Object.values(node).flatMap(texts);
  }

  it.each(locales)('refuses any text that is missing a language (%s)', (locale) => {
    // A description is optional, but one that arrives is in both languages too.
    const page = structuredClone(about);
    page.beliefs.picture.alt = { vi: 'a', en: 'a' };
    const count = texts(page).length;
    // Three in the opening, six in the figures, two in the story, seven in the philosophy, ten in the beliefs.
    expect(count).toBe(28);
    for (let i = 0; i < count; i++) {
      const broken = structuredClone(page);
      delete texts(broken)[i][locale];
      expect(aboutSchema.safeParse(broken).success, `text ${i}`).toBe(false);
    }
  });
});
