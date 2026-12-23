import type { Dictionary } from './dictionaries/en';

/** A carousel's words. Its controls have no visible text, so their labels are the whole accessible name. */
export type CarouselLabels = {
  previous: string; next: string;
  /** The dictionary's "go to slide" text, holding `{n}` for the slide's number. */
  goToSlide: string;
  /** What a screen reader calls the carousel and each slide, after their names. */
  carousel: string; slide: string;
};

export const carouselLabels = (common: Dictionary['common']): CarouselLabels => ({
  previous: common.previousSlide, next: common.nextSlide, goToSlide: common.goToSlide, carousel: common.carousel, slide: common.slide,
});
