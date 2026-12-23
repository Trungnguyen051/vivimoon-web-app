import { z } from 'zod';

/**
 * Text in every supported locale. Articles are content, not UI chrome, so their
 * translations live beside them rather than in the dictionary — a dictionary key
 * per paragraph of every article would not scale, and an article is authored as a
 * whole in each language. Keys mirror `locales` in lib/i18n/config, which
 * `editorial.test.ts` holds them to.
 */
export const localizedTextSchema = z.object({
  vi: z.string().min(1),
  en: z.string().min(1),
});

/** Ids that tell a list's items apart: a repeat would key two cards alike. */
export const uniqueIds = <T extends { id: string }>(items: T[]) => new Set(items.map((item) => item.id)).size === items.length;

/** A text written as plain paragraphs: a Guide's notes, the About page's story. An Article or a Policy has blocks. */
export const localizedBodySchema = z.object({
  vi: z.array(z.string().min(1)).min(1),
  en: z.array(z.string().min(1)).min(1),
});

/**
 * One block of a body (ADR-0032): a paragraph, a subheading or a picture with its words for a screen reader. No markup,
 * so content cannot inject any. A paragraph keeps the line breaks in its text.
 */
export const bodyBlockSchema = z.discriminatedUnion('kind', [
  z.object({ id: z.string().min(1), kind: z.literal('paragraph'), text: z.string().min(1) }),
  z.object({ id: z.string().min(1), kind: z.literal('subheading'), text: z.string().min(1) }),
  z.object({ id: z.string().min(1), kind: z.literal('picture'), src: z.string().min(1), alt: z.string().min(1) }),
]);

const blocksSchema = z.array(bodyBlockSchema).min(1).refine(uniqueIds, 'two blocks of a body share an id');

/** A body written as blocks, one list per language. */
export const localizedBlocksSchema = z.object({ vi: blocksSchema, en: blocksSchema });

/**
 * The subject an Article is grouped under (GLOSSARY.md). It files Articles and nothing else:
 * the Knowledge list's chips, the Lead Article's eyebrow, a row's short label (ADR-0032).
 *
 * Named Reading Theme rather than Topic because the Support section's Topic files FAQ
 * Entries and Guides; the two are separated by what they file, and one word across both
 * would be ambiguous at every call site.
 */
export const readingThemeSchema = z.enum([
  'beginner',
  'comfort',
  'natural',
  'makeup',
  'occasion',
  'care',
]);

/**
 * An Article: one editorial piece behind the homepage's Kiến thức section. Body is
 * blocks rather than markup, so rendering needs no parser and the fixtures
 * cannot inject markup into the page.
 *
 * It carries no product reference by design (ADR-0018): that independence is what lets
 * editorial migrate to a CMS ahead of catalog.
 */
export const articleSchema = z.object({
  slug: z.string().min(1),
  image: z.string().min(1),
  /** ISO date, used for display order and the dateline. */
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'publishedAt must be YYYY-MM-DD'),
  /**
   * Who wrote it, as the dateline shows it beside the reading time and the date (#129).
   *
   * Not localized: a person's name is the same in both locales, and a `LocalizedText`
   * here would invite a translated byline, which is a different person.
   */
  author: z.string().min(1),
  readingTheme: readingThemeSchema,
  title: localizedTextSchema,
  excerpt: localizedTextSchema,
  body: localizedBlocksSchema,
});

/**
 * One finished makeup look, captioned with the lens worn in it (#131).
 *
 * Its own schema rather than a corner of `Article`: a Makeup Look leads with the look
 * and mentions the lens, where an Article leads with words and references no
 * Product. It is also not VIVIMOON TV, which leads with the product — `GLOSSARY.md` was
 * changed to draw that distinction and reusing either shape would blur it back.
 *
 * `productSlug` is the one place editorial names a catalog thing. It is a slug rather
 * than a product ID, and resolves to a route rather than to a Product, so this stays a
 * link into the catalog rather than a dependency on it — `DEPENDS_ON.editorial` is
 * still empty and ADR-0018 still holds.
 */
export const makeupLookSchema = z.object({
  id: z.string().min(1),
  /** Its picture, and what its card shows until the video plays. */
  image: z.string().min(1),
  /** A short portrait video. Without one the card shows its picture and no play button. */
  video: z.string().min(1).optional(),
  title: localizedTextSchema,
  /** The lens worn in the look, as a shopper reads it on the product page. */
  lensName: z.string().min(1),
  productSlug: z.string().min(1),
});

const aboutPictureSchema = z.object({
  id: z.string().min(1),
  src: z.string().min(1),
  /** What a screen reader says for it; a picture without one is decorative (display only, ADR-0041). */
  alt: localizedTextSchema.optional(),
});

const aboutPicturesSchema = z.array(aboutPictureSchema).min(1).refine(uniqueIds, 'picture ids repeat');

/**
 * The About page (GLOSSARY "About", spec #520), all of it: the page holds no text, figure or picture of its own.
 * No list may be empty, since the frames draw no empty section.
 */
export const aboutSchema = z.object({
  opening: z.object({
    /** Two lines, as drawn. */
    title: z.tuple([localizedTextSchema, localizedTextSchema]),
    text: localizedTextSchema,
    pictures: aboutPicturesSchema,
  }),
  /** `value` is a text ("50k", "12 năm"), shown as sent. */
  figures: z.array(z.object({ id: z.string().min(1), value: localizedTextSchema, caption: localizedTextSchema }))
    .min(1).refine(uniqueIds, 'figure ids repeat'),
  story: z.object({ title: localizedTextSchema, paragraphs: localizedBodySchema, pictures: aboutPicturesSchema }),
  philosophy: z.object({
    title: localizedTextSchema,
    cards: z.array(z.object({ id: z.string().min(1), title: localizedTextSchema, text: localizedTextSchema, picture: aboutPictureSchema }))
      .min(1).refine(uniqueIds, 'philosophy card ids repeat'),
  }),
  beliefs: z.object({
    title: localizedTextSchema,
    picture: aboutPictureSchema,
    items: z.array(z.object({ id: z.string().min(1), title: localizedTextSchema, text: localizedTextSchema }))
      .min(1).refine(uniqueIds, 'belief ids repeat'),
  }),
});

/** How the index orders results. Newest is the default the design shows. */
export const articleSortSchema = z.enum(['newest', 'oldest']);

/**
 * What the Knowledge list asks for. The chip row, the search box and the sort control are three spellings of this one
 * query, which is why filtering lives in the resource rather than in the page.
 */
export const articleQuerySchema = z.object({
  readingTheme: readingThemeSchema.optional(),
  /** Free text. Matched across every locale, so a search never depends on which one is open. */
  q: z.string().optional(),
  sort: articleSortSchema.optional(),
  /** Where the window opens in the list, from 0; the list's start without it. */
  start: z.number().int().min(0).optional(),
  /** How many Articles the window holds; without it, all that follow. */
  size: z.number().int().min(1).optional(),
});

/**
 * What the list read returns (spec #499). `featured` is the Lead Article, apart from the list and never in it; while a
 * Reading Theme or a search narrows the list it is null, and the featured Article is a match like any other.
 */
export const articleListSchema = z.object({
  featured: articleSchema.nullable(),
  /** The Articles of the asked window. */
  articles: z.array(articleSchema),
  /** How many Articles the whole list holds, whatever the window. `featured` is not counted; while the list is narrowed it is a match like any other. */
  total: z.number().int().min(0),
});

export type BodyBlock = z.infer<typeof bodyBlockSchema>;
export type LocalizedText = z.infer<typeof localizedTextSchema>;
export type Article = z.infer<typeof articleSchema>;
export type ReadingTheme = z.infer<typeof readingThemeSchema>;
export type ArticleSort = z.infer<typeof articleSortSchema>;
export type ArticleQuery = z.infer<typeof articleQuerySchema>;
export type ArticleList = z.infer<typeof articleListSchema>;
export type MakeupLook = z.infer<typeof makeupLookSchema>;
export type About = z.infer<typeof aboutSchema>;
