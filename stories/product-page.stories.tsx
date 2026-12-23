import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, spyOn } from 'storybook/test';
import ProductPage from '@/app/[locale]/product/[slug]/page';
import { products } from '@/content/mock';
import { returnsBanner } from '@/content/mock/products-home';
import { catalog } from '@/lib/api/resources/catalog';
import { discovery } from '@/lib/api/resources/discovery';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { Product } from '@/lib/types';
import { RECENTLY_VIEWED_KEY } from '@/features/recently-viewed/recently-viewed';

const dict = getDictionary('vi');
const t = dict.pdp;

const lens = (slug: string): Product => {
  const found = products.find((p) => p.slug === slug);
  if (!found) throw new Error(`no mock lens ${slug}`);
  return found;
};

/**
 * Every mock lens's own pictures (public/images/products/*.jpg) are one grey placeholder, so both
 * lenses here show real lens pictures from Products Home instead.
 */
const PICTURES = [1, 2, 3, 4, 5, 6, 7].map((n) => `/images/products-home/lens-${n}.png`);

/**
 * A 6-month lens carries the Gift Box, the description, the tones and the buyers' photos; it is
 * given the questions and clips of the daily lens, as the product page test does, so every section
 * shows. Seven pictures, as the gallery frame draws, and a real one in the description's box.
 */
const sixMonth = lens('sweetie-black');
const { details, giftBox } = sixMonth;
if (!details || !giftBox) throw new Error('the mock 6-month lens lost its description or Gift Box');
const withEverything: Product = {
  ...sixMonth,
  faq: lens('aqua-daily-clear').faq,
  videos: lens('aqua-daily-clear').videos,
  images: PICTURES,
  details: { ...details, image: '/images/products-home/lens-8.png' },
};

/** A lens with only what the product read requires: no Gift Box, sold count, figures beyond its specs, or any section's data. */
const required = (({ id, slug, name, brandId, brandName, productLine, replacement, description, badges, specs, requiresRx, powers, variants, rating, reviewCount }: Product): Product =>
  ({ id, slug, name, brandId, brandName, productLine, replacement, description, badges, specs, requiresRx, powers, variants, rating, reviewCount, images: ['/images/products-home/lens-clear.png'] }))(lens('breeze-daily-clear'));

/**
 * The page as the server renders it, fed this lens. The page's reads are answered for the one
 * render and put back, so no other story sees them. They are spied on in the loader, not mocked in
 * `beforeEach`: Storybook runs loaders first, and every read happens inside this one awaited call.
 * `catalog` and `discovery` are the in-memory mock resources here, so no network call is faked. `bare` also answers no related lenses and no
 * returns banner, so every optional section is absent.
 */
const pageFor = (product: Product, bare = false): Story => ({
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: `/vi/product/${product.slug}` } } },
  loaders: [async () => {
    const spies = [
      spyOn(catalog, 'getProductBySlug').mockResolvedValue(product),
      ...(bare ? [spyOn(catalog, 'getRelatedProducts').mockResolvedValue([]), spyOn(discovery, 'getReturnsBanner').mockResolvedValue(undefined)] : []),
    ];
    try {
      return { page: await ProductPage({ params: Promise.resolve({ locale: 'vi', slug: product.slug }) }) };
    } finally {
      for (const spy of spies) spy.mockRestore();
    }
  }],
});

/** Visible at the story's width: the page draws the Gift Box and the tones once per width. */
const shown = (els: HTMLElement[]) => els.filter((el) => el.checkVisibility());

/**
 * The phone layout the owner checked in round 5: every buy box toggle's label fits inside it, none spills past the
 * screen, and scrolled to the bottom the page's last content ends above the fixed bar.
 */
async function phoneLayoutHolds() {
  const bar = document.querySelector<HTMLElement>('[data-buy-bar]')!;
  // The buy box's toggles: the unit switch and the power chips (the bar's parent is the buy box).
  for (const toggle of shown([...bar.parentElement!.querySelectorAll<HTMLElement>('[aria-pressed]')])) {
    await expect(toggle.scrollWidth, `"${toggle.textContent}" fits its toggle`).toBeLessThanOrEqual(toggle.clientWidth);
    await expect(toggle.getBoundingClientRect().right, `"${toggle.textContent}" stays on screen`).toBeLessThanOrEqual(document.documentElement.clientWidth);
  }
  window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
  const content = [...document.body.querySelectorAll<HTMLElement>('*')].filter((el) => !bar.contains(el) && el.getBoundingClientRect().height > 0);
  const lastBottom = Math.max(...content.map((el) => el.getBoundingClientRect().bottom));
  await expect(lastBottom, 'the page ends above the bar').toBeLessThanOrEqual(bar.getBoundingClientRect().top);
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/**
 * The whole product page, the crumb to "Sản phẩm bạn đã xem", from the mock read. Desktop
 * `1095:25675`, mobile `1129:2424`. "Sản phẩm bạn đã xem" reads `GET /api/products?ids=` on the
 * client, which a story cannot answer, so it starts from an empty device and is left out here;
 * `Commerce/RecentlyViewed` shows it.
 *
 * @summary The whole product page from the mock read, for the by-eye check of the page top and every section in order.
 */
const meta = {
  title: 'Products/ProductPage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D4, D5, D6); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen' },
  /** `-m-6` undoes the preview's padding, so the page has the screen's full width as on the route, its own gutter only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  beforeEach: () => localStorage.removeItem(RECENTLY_VIEWED_KEY),
  render: (_, { loaded }) => <div>{loaded.page}</div>,
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

/** Each optional section by its name; the banner is a picture, named by its alt. */
const SECTIONS = {
  description: t.description.title,
  banner: returnsBanner.alt.vi,
  faq: t.faq.title,
  tones: t.tones.title,
  photos: t.photos.title,
  videos: t.videos.title,
  related: t.related,
};
type Section = keyof typeof SECTIONS;
/** The drawn order per width (spec #384, "The product page: sections"). */
type Width = 'desktop' | 'mobile';
const ORDER: Record<Width, Section[]> = {
  desktop: ['description', 'banner', 'faq', 'tones', 'photos', 'videos', 'related'],
  mobile: ['tones', 'description', 'banner', 'faq', 'photos', 'videos', 'related'],
};

const everything = (width: Width): Story => ({
  ...pageFor(withEverything),
  globals: { viewport: { value: width } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: withEverything.name })).toBeVisible();
    await expect(shown(canvas.getAllByRole('region', { name: giftBox.title.vi }))).toHaveLength(1);
    const marks = ORDER[width].map((key) => {
      const name = SECTIONS[key];
      const [mark] = shown(key === 'banner' ? canvas.getAllByRole('img', { name }) : canvas.getAllByRole('region', { name }));
      return mark;
    });
    for (let i = 1; i < marks.length; i++) {
      await expect(marks[i - 1].compareDocumentPosition(marks[i]) & Node.DOCUMENT_POSITION_FOLLOWING, `${ORDER[width][i - 1]} before ${ORDER[width][i]}`).toBeTruthy();
    }
    if (width === 'mobile') await phoneLayoutHolds();
  },
});

const onlyRequired = (width: Width): Story => ({
  ...pageFor(required, true),
  globals: { viewport: { value: width } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: required.name })).toBeVisible();
    // Left out whole, heading included: no title of any optional section is in the page.
    const { banner, ...titles } = SECTIONS;
    for (const title of [...Object.values(titles), t.recentlyViewed]) await expect(canvas.queryByText(title)).toBeNull();
    await expect(canvas.queryByRole('img', { name: banner })).toBeNull();
    await expect(canvas.queryByRole('region', { name: giftBox.title.vi })).toBeNull();
    if (width === 'mobile') await phoneLayoutHolds();
  },
});

/** @summary A lens with every optional field at 1440: the Gift Box under the gallery and every section in the desktop order, against `1095:25675`. */
export const EverythingDesktop: Story = everything('desktop');
/** @summary A lens with every optional field on a phone: the Gift Box above the unit switch and the tones first, against `1129:2424`. */
export const EverythingMobile: Story = everything('mobile');
/** @summary A lens with only the required data at 1440: the page top alone, every optional section left out whole. */
export const OnlyRequiredDesktop: Story = onlyRequired('desktop');
/** @summary A lens with only the required data on a phone: the page top and the bar, every optional section left out whole. */
export const OnlyRequiredMobile: Story = onlyRequired('mobile');
