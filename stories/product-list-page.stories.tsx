import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor, within } from 'storybook/test';
import { fill } from '@/lib/i18n/fill';
import { cookies } from '@storybook/nextjs-vite/headers.mock';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import ListingLayout from '@/app/[locale]/collection/[slug]/layout';
import CollectionPage from '@/app/[locale]/collection/[slug]/page';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { DESKTOP_COOKIE, FILTERS_HIDDEN_COOKIE, QUIZ_CLOSED_COOKIE } from '@/lib/products/listing-marks';
import { CARD_VIEWS, type CardView } from '@/lib/products/plp-card';

const dict = getDictionary('vi');
const { groups } = (await mockCatalog.getListing())!;
const optionOf = (id: string, i = 0) => groups.find((g) => g.id === id)!.options[i];
const PATH = '/vi/collection/all-lenses';

/**
 * The product list page as the server renders it, fed by the mock catalog: crumb, banner, the
 * filter column with the power box pinned at its top (desktop) or the power box and "Bộ lọc"
 * (mobile), the toolbar, the grid of cards and the pages. Desktop `1098:70787`, mobile `1253:43357`.
 * The quiz card takes the fourth tile on desktop and a whole row after four lenses on a phone.
 */
const meta = {
  title: 'Products/ProductListPage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D4, D5); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen' },
  // The mobile power box's X holds for the visit; every story starts a new one.
  beforeEach: () => sessionStorage.clear(),
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

/** The page at an address: the loader renders it from the browser's marks (ADR 0036), and the router hooks read the same params. */
const at = (query: Record<string, string>, viewport: 'desktop' | 'mobile', marks: string[] = []): Story => ({
  globals: { viewport: { value: viewport } },
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: PATH, query } } },
  loaders: [async () => {
    // The browser holds them and the server reads them, as on the site.
    for (const mark of [QUIZ_CLOSED_COOKIE, FILTERS_HIDDEN_COOKIE, DESKTOP_COOKIE]) {
      const value = mark === DESKTOP_COOKIE ? viewport === 'desktop' : marks.includes(mark);
      document.cookie = `${mark}=${value ? '1' : '0'}; path=/`;
      cookies().set(mark, value ? '1' : '0');
    }
    const params = Promise.resolve({ locale: 'vi', slug: 'all-lenses' });
    return { page: await ListingLayout({ params, children: await CollectionPage({ params, searchParams: Promise.resolve(query) }) }) };
  }],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
});

const view = (v: CardView, viewport: 'desktop' | 'mobile'): Story => ({
  ...at(v === 'closeUp' ? {} : { view: v }, viewport),
  play: async ({ canvas }) => {
    const views = within(canvas.getByRole('group', { name: dict.collection.imageView }));
    await expect(views.getByRole('button', { pressed: true })).toHaveTextContent(dict.collection.views[v]);
  },
});

/** How far the view switch zooms each picture inside its box, in percent of the box (504:2892, 1116:412). */
const ZOOMS: Record<CardView, { size: number; left: number; top: number }> = {
  closeUp: { size: 141.64, left: -20.82, top: -0.76 },
  eye: { size: 161.7, left: -30.85, top: -20.02 },
  face: { size: 100, left: 0, top: 0 },
};

const defaultPlay: Story['play'] = async ({ canvas }) => {
  // Three equal buttons, also where the switch is too narrow for its labels, as in the phone story.
  const widths = CARD_VIEWS.map((v) => canvas.getByRole('button', { name: dict.collection.views[v] }).getBoundingClientRect().width);
  await expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(0.1);
  for (const v of CARD_VIEWS) {
    const picture = canvas.getByRole('button', { name: dict.collection.views[v] }).querySelector('img')!;
    const box = picture.parentElement!;
    await expect(box).toHaveStyle({ overflow: 'hidden' });
    const [p, b] = [picture.getBoundingClientRect(), box.getBoundingClientRect()];
    const percent = { size: p.width / b.width, left: (p.left - b.left) / b.width, top: (p.top - b.top) / b.height };
    for (const side of ['size', 'left', 'top'] as const) await expect(percent[side] * 100).toBeCloseTo(ZOOMS[v][side], 0);
    await expect(p.height).toBeCloseTo(p.width);
  }
  await expect(canvas.getByRole('heading', { level: 1 })).toHaveTextContent('Tất cả mẫu lens');
  await expect(canvas.getByRole('heading', { level: 2, name: dict.quiz.title })).toBeVisible();
  await expect(canvas.getByRole('combobox', { name: dict.filters.sort })).toHaveTextContent(dict.filters.sorts.default);
};

/** @summary The list as a shopper first opens it on desktop: filter column, Cận mắt pictures, three columns. */
export const DefaultDesktop: Story = { ...at({}, 'desktop'), play: defaultPlay };
/**
 * @summary Where the menu's "Màu sắc" lands on desktop: the list with no filter on, the page at the top and the column scrolled inside itself to its Màu sắc section (`#color`).
 */
export const ColorSectionDesktop: Story = {
  ...at({}, 'desktop'),
  play: async ({ canvas }) => {
    // The address `#color` only scrolls (spec #436 B1): the section carries its id, no chip shows and nothing is pressed.
    const section = canvas.getByRole('button', { name: dict.nav.facets.color }).closest('#color');
    if (!section) throw new Error('The Màu sắc section carries no id "color"');
    const before = section.getBoundingClientRect().top;
    // What following the link does: the address gains `#color`. Taken off again after, so no other story starts there.
    location.hash = 'color';
    try {
      // Only the column scrolls (owner, #436): the page stays at the top on every frame, the page's smooth scroll
      // included, and the section moves up inside the column.
      let maxScrollY = window.scrollY;
      for (const end = performance.now() + 1500; performance.now() < end;) {
        await new Promise(requestAnimationFrame);
        maxScrollY = Math.max(maxScrollY, window.scrollY);
      }
      await expect(maxScrollY).toBe(0);
      await expect(section.getBoundingClientRect().top).toBeLessThan(before);
      // It lands on screen, below where the page's 80px header (not drawn here) would cover it.
      const { top } = section.getBoundingClientRect();
      await expect(top).toBeGreaterThanOrEqual(80);
      await expect(top).toBeLessThan(window.innerHeight);
    } finally {
      history.replaceState(history.state, '', location.pathname + location.search);
    }
    await expect(canvas.queryByRole('button', { name: dict.filters.clearFilters })).not.toBeInTheDocument();
    await expect(within(section as HTMLElement).queryAllByRole('button', { pressed: true })).toHaveLength(0);
  },
};
/** @summary The list on a phone: "Bộ lọc" and the sort above the views, two columns. */
export const DefaultMobile: Story = { ...at({}, 'mobile'), play: defaultPlay };

/** @summary Check the cards switch to the lens picture when "Lens" is chosen, on desktop. */
export const LensViewDesktop: Story = view('eye', 'desktop');
/** @summary Check the cards switch to the lens picture when "Lens" is chosen, on a phone. */
export const LensViewMobile: Story = view('eye', 'mobile');
/** @summary Check the cards switch to the model picture when "Ảnh mẫu" is chosen, on desktop. */
export const ModelViewDesktop: Story = view('face', 'desktop');
/** @summary Check the cards switch to the model picture when "Ảnh mẫu" is chosen, on a phone. */
export const ModelViewMobile: Story = view('face', 'mobile');

/** The list on desktop fills three rows: how many lenses, in how many columns, with the quiz card fourth or gone (spec #526, answer 22). */
const rowsPlay = (lenses: number, columns: number, card: boolean): Story['play'] => async ({ canvas, canvasElement }) => {
  const grid = canvasElement.querySelector('[class*="grid-cols-4"]');
  if (!grid) throw new Error('No product grid with a four-column class');
  await expect(getComputedStyle(grid).gridTemplateColumns.split(' ')).toHaveLength(columns);
  await expect(grid.children).toHaveLength(columns * 3);
  await expect(canvasElement.querySelectorAll('a[aria-hidden="true"][href*="/product/"]')).toHaveLength(lenses);
  const title = canvas.queryByRole('heading', { level: 2, name: dict.quiz.title });
  if (card) await expect(grid.children[3]).toContainElement(title);
  else await expect(title).not.toBeInTheDocument();
  const hidden = columns === 4;
  await expect(canvas.getByRole('button', { name: hidden ? dict.filters.show : dict.filters.hide, expanded: !hidden })).toBeVisible();
  await expect(canvas.queryAllByRole('complementary')).toHaveLength(hidden ? 0 : 1);
};
/** @summary The filters hidden with "Ẩn bộ lọc": the pill fills and four columns hold 11 lenses and the quiz card (1095:14499). */
export const FiltersHiddenDesktop: Story = { ...at({}, 'desktop', [FILTERS_HIDDEN_COOKIE]), play: rowsPlay(11, 4, true) };
/** @summary The quiz card closed beside the filters: 9 lenses, one where the card was (not drawn; the designer's answer 22). */
export const QuizClosedDesktop: Story = { ...at({}, 'desktop', [QUIZ_CLOSED_COOKIE]), play: rowsPlay(9, 3, false) };
/** @summary The quiz card closed and the filters hidden: 12 lenses in four columns (not drawn; the designer's answer 22). */
export const QuizClosedFiltersHiddenDesktop: Story = {
  ...at({}, 'desktop', [QUIZ_CLOSED_COOKIE, FILTERS_HIDDEN_COOKIE]), play: rowsPlay(12, 4, false),
};

const empty = { color: 'vivid', price: 'over-500k' };
const emptyPlay: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText(dict.collection.noResults)).toBeVisible();
  await expect(canvas.getByRole('link', { name: dict.filters.clearFilters })).toBeVisible();
};
/** @summary Filters that match no lens: the kit's Empty with "Xoá lọc", on desktop (not drawn; the spec's default). */
export const EmptyDesktop: Story = { ...at(empty, 'desktop'), play: emptyPlay };
/** @summary Filters that match no lens, on a phone. */
export const EmptyMobile: Story = { ...at(empty, 'mobile'), play: emptyPlay };

/** One line of chips on desktop (1095:9685): two durations, a look and a price. */
const ONE_LINE = {
  replacement: [optionOf('replacement', 0).id, optionOf('replacement', 1).id].join(','),
  makeupStyle: optionOf('makeupStyle').id,
  price: optionOf('price').id,
};
/** Two lines of chips (1095:10845): the line above, plus a Dòng lens, two more looks and two Occasions. */
const TWO_LINES = {
  ...ONE_LINE,
  material: optionOf('material').id,
  makeupStyle: [optionOf('makeupStyle', 0).id, optionOf('makeupStyle', 1).id, optionOf('makeupStyle', 2).id].join(','),
  occasion: [optionOf('occasion', 0).id, optionOf('occasion', 1).id].join(','),
};
const chipsOf = (query: Record<string, string>) => Object.values(query).join(',').split(',').length;

const chipsPlay = (query: Record<string, string>): Story['play'] => async ({ canvas }) => {
  await expect(canvas.getAllByRole('button', { name: new RegExp(`^${fill(dict.collection.removeFilter, { name: '' })}`) })).toHaveLength(chipsOf(query));
  await expect(canvas.getByRole('button', { name: dict.filters.clearFilters })).toBeVisible();
};
/** On a phone the chips are drawn inside the open sheet (1253:50789, 1253:51651). */
const sheetChipsPlay = (query: Record<string, string>): Story['play'] => async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('button', { name: dict.filters.sidebar.title }));
  await screen.findByRole('dialog', { name: dict.filters.sidebar.title });
  await expect(screen.getAllByRole('button', { name: new RegExp(`^${fill(dict.collection.removeFilter, { name: '' })}`) })).toHaveLength(chipsOf(query));
  await waitFor(async () => expect(screen.getByRole('button', { name: dict.filters.clearFilters })).toBeVisible());
};

/** @summary A filtered list on desktop: one line of chips with "Xoá lọc" beside "Ẩn bộ lọc", the picks ticked. */
export const FilteredDesktop: Story = { ...at(ONE_LINE, 'desktop'), play: chipsPlay(ONE_LINE) };
/** @summary A filtered list on a phone: "Bộ lọc" opens the sheet with one line of chips and "Xoá lọc". */
export const FilteredMobile: Story = { ...at(ONE_LINE, 'mobile'), play: sheetChipsPlay(ONE_LINE) };
/** @summary Enough picks that the chips wrap onto a second line, on desktop. */
export const ChipsTwoLinesDesktop: Story = { ...at(TWO_LINES, 'desktop'), play: chipsPlay(TWO_LINES) };
/** @summary Enough picks that the chips wrap onto a second line inside the sheet, on a phone. */
export const ChipsTwoLinesMobile: Story = { ...at(TWO_LINES, 'mobile'), play: sheetChipsPlay(TWO_LINES) };

const power = { rx: '-0.5,0' };
const powerPlay: Story['play'] = async ({ canvas }) => {
  for (const box of canvas.getAllByRole('region', { name: dict.filters.sidebar.yourRx.title })) {
    await expect(box).toHaveTextContent(dict.rx.leftEye);
  }
  await expect(canvas.getAllByRole('combobox', { name: dict.rx.leftEye }).filter((c) => c.checkVisibility())[0]).toHaveTextContent('0.5');
};
/** @summary A list read with a power: the box pinned in the column shows it (1095:12125). */
export const PowerChosenDesktop: Story = { ...at(power, 'desktop'), play: powerPlay };
/** @summary A list read with a power: the box above the toolbar shows it (1253:57886). */
export const PowerChosenMobile: Story = { ...at(power, 'mobile'), play: powerPlay };

/** @summary The mobile power box closed with its X: gone from the page for the visit, the toolbar moves up (1253:54956). */
export const PowerBoxClosedMobile: Story = {
  ...at({}, 'mobile'),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.filters.sidebar.yourRx.close }));
    await expect(canvas.queryByRole('button', { name: dict.filters.sidebar.yourRx.close })).not.toBeInTheDocument();
  },
};
