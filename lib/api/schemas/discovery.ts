import { z } from 'zod';
import { filterGroupIdSchema, filterOptionSchema, productSchema } from './catalog';
import { localizedTextSchema } from './editorial';

// Quiz (spec §4, §11). Lands under `discovery` per spec §5's Group C, same
// split as the comparison matrix: schemas here, resource key `discovery`.
export const quizOptionSchema = z.object({
  id: z.string(),
  label: localizedTextSchema,
  /** A short line under the label saying who the option is for ("Đi học, đi làm"). */
  sublabel: localizedTextSchema.optional(),
  // Tag weights drawn from real product fields (type/replacement/badges) —
  // e.g. "type:colored": 2. Keys are free-form so content stays a data edit.
  tags: z.record(z.string(), z.number()),
});

export const quizQuestionSchema = z.object({
  id: z.string(),
  prompt: localizedTextSchema,
  /** What the answer will be used for, shown under the prompt. */
  helper: localizedTextSchema.optional(),
  options: z.array(quizOptionSchema).min(2),
});

export const quizDefinitionSchema = z.object({
  questions: z.array(quizQuestionSchema).min(1),
});

export const quizAnswerSchema = z.object({
  questionId: z.string(),
  optionId: z.string(),
});

export const quizSubmitRequestSchema = z.object({
  answers: z.array(quizAnswerSchema).min(1),
});

export const quizSubmitResponseSchema = z.object({
  recommendations: z.array(productSchema),
});

export type QuizOption = z.infer<typeof quizOptionSchema>;
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;
export type QuizDefinition = z.infer<typeof quizDefinitionSchema>;
export type QuizAnswer = z.infer<typeof quizAnswerSchema>;
export type QuizSubmitRequest = z.infer<typeof quizSubmitRequestSchema>;
export type QuizSubmitResponse = z.infer<typeof quizSubmitResponseSchema>;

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

export const heroSlideSchema = z.object({
  id: z.string().min(1),
  picture: pictureSchema,
  /** The page the slide advertises, as a path without the locale. */
  href: z.string().startsWith('/'),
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
  specs: z.array(z.object({ label: localizedTextSchema, value: z.string().min(1) })).length(3),
});

/** A VIVIMOON TV clip. Without a video the card shows its poster and no play control. */
export const tvItemSchema = z.object({
  id: z.string().min(1),
  video: z.string().min(1).optional(),
  poster: z.string().min(1),
  product: productSchema,
  tags: z.array(localizedTextSchema),
});

export const productsHomeSchema = z.object({
  heroSlides: z.array(heroSlideSchema),
  occasions: z.array(pictureTileSchema),
  makeupLooks: z.array(pictureTileSchema),
  featuredLenses: z.array(featuredLensSchema),
  colorTiles: z.array(countedTileSchema),
  durationTiles: z.array(countedTileSchema),
  tvItems: z.array(tvItemSchema),
  returnsBanner: pictureSchema,
});

export type Picture = z.infer<typeof pictureSchema>;
export type TileFilter = z.infer<typeof tileFilterSchema>;
export type HeroSlide = z.infer<typeof heroSlideSchema>;
export type PictureTile = z.infer<typeof pictureTileSchema>;
export type CountedTile = z.infer<typeof countedTileSchema>;
export type FeaturedLens = z.infer<typeof featuredLensSchema>;
export type TvItem = z.infer<typeof tvItemSchema>;
export type ProductsHome = z.infer<typeof productsHomeSchema>;
