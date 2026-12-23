import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { editorial } from '@/lib/api/resources/editorial';
import type { About } from '@/lib/api/schemas/editorial';
import { locales, type Locale } from '@/lib/i18n/config';
import AboutPage, { generateMetadata } from './page';

const props = (locale: string) => ({ params: Promise.resolve({ locale }) });
const open = async (locale: Locale) => render(await AboutPage(props(locale)));

/** Every text of the read, in the order the frames draw the five sections. */
function textsOf({ opening, figures, story, philosophy, beliefs }: About, locale: Locale): string[] {
  return [
    ...opening.title.map((line) => line[locale]), opening.text[locale],
    ...figures.flatMap(({ value, caption }) => [value[locale], caption[locale]]),
    story.title[locale], ...story.paragraphs[locale],
    philosophy.title[locale], ...philosophy.cards.flatMap(({ title, text }) => [title[locale], text[locale]]),
    beliefs.title[locale], ...beliefs.items.flatMap(({ title, text }) => [title[locale], text[locale]]),
  ];
}

/** Every picture of the read, in the same order. */
const picturesOf = ({ opening, story, philosophy, beliefs }: About) =>
  [...opening.pictures, ...story.pictures, ...philosophy.cards.map((card) => card.picture), beliefs.picture];

/** The file a drawn picture asks for: `next/image` wraps the address in its own. */
const fileOf = (img: HTMLImageElement) => new URL(img.src).searchParams.get('url') ?? new URL(img.src).pathname;

const headings = (level: number) => screen.getAllByRole('heading', { level }).map((h) => h.textContent);

/** `count` items made from the first of a list, each with its own id. */
const times = <T extends { id: string }>([first]: T[], count: number, change: (item: T, n: number) => T): T[] =>
  Array.from({ length: count }, (_, n) => change({ ...first, id: `item-${n}` }, n));

afterEach(() => { vi.restoreAllMocks(); });

describe('the About page', () => {
  it.each(locales)('shows every text of the read and nothing else, section by section in its order (%s)', async (locale) => {
    const { container } = await open(locale);
    expect(container.textContent).toBe(textsOf(await editorial.getAbout(), locale).join(''));
  });

  it.each(locales)('has one main heading, a second-level one per titled section and a third-level one per card and belief (%s)', async (locale) => {
    const { opening, story, philosophy, beliefs } = await editorial.getAbout();
    await open(locale);

    expect(headings(1)).toEqual([opening.title.map((line) => line[locale]).join('')]);
    expect(headings(2)).toEqual([story.title[locale], philosophy.title[locale], beliefs.title[locale]]);
    expect(headings(3)).toEqual([...philosophy.cards, ...beliefs.items].map((item) => item.title[locale]));
  });

  it.each(locales)('shows as many of everything as the read carries, in its order, each picture with its description or skipped (%s)', async (locale) => {
    const page = await editorial.getAbout();
    const text = (words: string) => ({ vi: `${words} vi`, en: `${words} en` });
    const picture = (name: string) => (item: About['opening']['pictures'][number], n: number) =>
      ({ ...item, src: `/images/${name}-${n}.png`, alt: n % 2 ? text(`${name} ${n}`) : undefined });
    const other: About = {
      ...page,
      opening: { ...page.opening, pictures: times(page.opening.pictures, 2, picture('strip')) },
      figures: times(page.figures, 2, (item, n) => ({ ...item, value: text(`figure ${n}`) })),
      story: { ...page.story, paragraphs: { vi: ['a', 'b', 'a'], en: ['c', 'd', 'c'] }, pictures: times(page.story.pictures, 9, picture('grid')) },
      philosophy: {
        ...page.philosophy,
        cards: times(page.philosophy.cards, 5, (item, n) => ({ ...item, title: text(`card ${n}`), picture: picture('card')(item.picture, n) })),
      },
      beliefs: { ...page.beliefs, items: times(page.beliefs.items, 6, (item, n) => ({ ...item, title: text(`belief ${n}`) })) },
    };
    vi.spyOn(editorial, 'getAbout').mockResolvedValue(other);
    const { container } = await open(locale);

    expect(container.textContent).toBe(textsOf(other, locale).join(''));
    const drawn = [...container.querySelectorAll('img')].map((img) => ({ file: fileOf(img), alt: img.getAttribute('alt') }));
    expect(drawn).toEqual(picturesOf(other).map(({ src, alt }) => ({ file: src, alt: alt?.[locale] ?? '' })));
  });

  it.each(locales)('carries no link and no button of its own (%s)', async (locale) => {
    const { container } = await open(locale);
    expect(within(container).queryAllByRole('link')).toEqual([]);
    expect(within(container).queryAllByRole('button')).toEqual([]);
  });

  it.each([['vi', 'Hình ảnh Vivimoon'], ['en', 'Vivimoon pictures']] as const)('names the picture row a phone swipes, and lets the keyboard scroll it (%s)', async (locale, name) => {
    await open(locale);
    const row = screen.getByRole('group', { name });
    expect(row).toHaveAttribute('tabindex', '0');
    expect(row.querySelectorAll('img')).toHaveLength((await editorial.getAbout()).opening.pictures.length);
  });

  it.each([['vi', 'Về Vivimoon'], ['en', 'About Vivimoon']])('names the tab as the menu names the page (%s)', async (locale, title) => {
    expect(await generateMetadata(props(locale))).toEqual({ title });
  });

  // What the shell does with the mark is `Shell/SiteShell`'s flush-footer story.
  it('marks itself for the footer straight under its last section's own padding', async () => {
    await open('vi');
    expect(document.querySelector('[data-footer-flush]')).toContainElement(screen.getByRole('heading', { level: 1 }));
  });

  it('is not found under an unknown locale', async () => {
    await expect(AboutPage(props('fr'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
    await expect(generateMetadata(props('fr'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  });
});
