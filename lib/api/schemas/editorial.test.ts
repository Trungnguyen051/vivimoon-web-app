import { describe, it, expect } from 'vitest';
import { localizedTextSchema, localizedBodySchema, localizedBlocksSchema, articleSchema } from './editorial';
import { locales } from '@/lib/i18n/config';
import { articles } from '@/content/mock';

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
