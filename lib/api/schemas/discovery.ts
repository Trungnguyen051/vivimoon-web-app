import { z } from 'zod';
import { filterGroupIdSchema, filterOptionSchema, productSchema } from './catalog';
import { localizedTextSchema } from './editorial';

// Products Home (spec #365): one read returns the whole page. Every list may be empty, and the
// page then leaves that section out whole.

/** A picture whose words are part of the picture (a hero slide, the returns banner): `alt` says them for a screen reader. */
export const pictureSchema = z.object({
  src: z.string().min(1),
  alt: localizedTextSchema,
});

/**
 * The filter a tile applies: one option of one filter group, as the Listing read lists them. The quiz
 * options and the header menu carry the same shape; the page turns it into an address through the
 * Listing URL module.
 */
export const tileFilterSchema = z.object({
  group: filterGroupIdSchema,
  option: filterOptionSchema.shape.id,
});

/**
 * One answer of the quiz (spec #365): the filters it applies on the product list, which may be none
 * ("Lens không độ" narrows nothing). The section look draws a colour option's dots beside its label.
 */
/** A colour the read sends for drawing only (ADR-0041). */
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i, 'a colour is #rrggbb');

export const quizOptionSchema = z.object({
  id: z.string().min(1),
  label: localizedTextSchema,
  filters: z.array(tileFilterSchema),
  /** The colour dots the section look draws beside the label, as CSS colours; the grid card draws none. */
  swatches: z.array(hexColor).optional(),
});

export const quizQuestionSchema = z.object({
  id: z.string().min(1),
  prompt: localizedTextSchema,
  options: z.array(quizOptionSchema).min(2),
});

/** How many questions the quiz asks: the card draws one card stacked behind per question still to come. */
export const QUIZ_LENGTH = 3;

/** The quiz read: three questions, answered on one card. There is no submit call: the answers are filters. */
export const quizDefinitionSchema = z.object({
  questions: z.array(quizQuestionSchema).length(QUIZ_LENGTH),
});

export const heroSlideSchema = z.object({
  id: z.string().min(1),
  picture: pictureSchema,
  /** The page the slide advertises, as a path without the locale. */
  href: z.string().startsWith('/'),
});

/** A round picture of "Đổi lens, đổi vibe" (`2788:70719`). It opens nothing yet: the designer has still to draw what it opens. */
export const vibeSchema = z.object({
  id: z.string().min(1),
  picture: pictureSchema,
});

/** An Occasion or a makeup look: a picture that opens the product list with one filter on. */
export const pictureTileSchema = z.object({
  id: z.string().min(1),
  label: localizedTextSchema,
  image: z.string().min(1),
  filter: tileFilterSchema,
});

/** A colour or duration tile: how many lenses its filter holds, and the lens pictures it shows (none for a duration). */
export const countedTileSchema = z.object({
  id: z.string().min(1),
  label: localizedTextSchema,
  count: z.number().int().nonnegative(),
  images: z.array(z.string().min(1)),
  filter: tileFilterSchema,
});

export const featuredLensSchema = z.object({
  product: productSchema,
  eyebrow: localizedTextSchema,
  text: localizedTextSchema,
  image: z.string().min(1),
  /** The lens alone, a transparent PNG drawn over the key visual (ADR-0041); absent, no lens is drawn there. */
  lensImage: z.string().min(1).optional(),
  specs: z.array(z.object({ label: localizedTextSchema, value: z.string().min(1) })).length(3),
});

/**
 * A tag under a VIVIMOON TV clip. The desktop frame (`1094:5897`) draws a colour tag in its own
 * text colour on its own fill; the read sends the pair (ADR-0041), or none for a grey tag.
 */
export const tvTagSchema = z.object({
  label: localizedTextSchema,
  color: z.object({ text: hexColor, background: hexColor }).optional(),
});

/** A VIVIMOON TV clip. Without a video the card shows its poster and no play control. */
export const tvItemSchema = z.object({
  id: z.string().min(1),
  video: z.string().min(1).optional(),
  poster: z.string().min(1),
  product: productSchema,
  tags: z.array(tvTagSchema),
});

export const productsHomeSchema = z.object({
  heroSlides: z.array(heroSlideSchema),
  vibes: z.array(vibeSchema),
  occasions: z.array(pictureTileSchema),
  makeupLooks: z.array(pictureTileSchema),
  featuredLenses: z.array(featuredLensSchema),
  colorTiles: z.array(countedTileSchema),
  durationTiles: z.array(countedTileSchema),
  tvItems: z.array(tvItemSchema),
  /** Absent leaves the section out, as an empty list does. */
  returnsBanner: pictureSchema.optional(),
});

export type QuizQuestion = z.infer<typeof quizQuestionSchema>;
export type QuizDefinition = z.infer<typeof quizDefinitionSchema>;
export type Picture = z.infer<typeof pictureSchema>;
export type TileFilter = z.infer<typeof tileFilterSchema>;
export type HeroSlide = z.infer<typeof heroSlideSchema>;
export type Vibe = z.infer<typeof vibeSchema>;
export type PictureTile = z.infer<typeof pictureTileSchema>;
export type CountedTile = z.infer<typeof countedTileSchema>;
export type FeaturedLens = z.infer<typeof featuredLensSchema>;
export type TvItem = z.infer<typeof tvItemSchema>;
export type ProductsHome = z.infer<typeof productsHomeSchema>;
