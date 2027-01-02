import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { PHONE_HERO_PHOTO } from '@/.storybook/phone-hero-photo';
import ProductsHomePage from '@/app/[locale]/products/page';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { heroSlides, returnsBanner } from '@/content/mock/products-home';

const dict = getDictionary('vi');

/**
 * Products Home as the server renders it from the mock read: hero, Đổi lens đổi vibe, Lens cho từng khoảnh khắc,
 * Lens cho mọi make-up look, Sản phẩm mới, the quiz, Bạn đang tìm lens..., VIVIMOON TV and the
 * returns banner. Desktop `1094:5673`, mobile `1122:169`. The quiz is the card's section look, on
 * its first question.
 *
 * @summary The whole Products Home from the mock read, for the by-eye check of every section in order.
 */
const meta = {
  title: 'Products/ProductsHomePage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/products' } } },
  loaders: [async ({ globals }) => {
    // The page takes its slides from the mock read, so a phone's photo is swapped there while the page is built.
    const { picture } = heroSlides[0];
    const { src } = picture;
    if (globals.viewport?.value === 'mobile') picture.src = PHONE_HERO_PHOTO;
    try {
      return { page: await ProductsHomePage({ params: Promise.resolve({ locale: 'vi' }) }) };
    } finally {
      picture.src = src;
    }
  }],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
  play: async ({ canvas }) => {
    // Each section by something only it holds, in the drawn order.
    const marks = [
      canvas.getByRole('link', { name: heroSlides[0].picture.alt.vi }),
      canvas.getByRole('region', { name: dict.home.vibes.title }),
      canvas.getByRole('heading', { level: 2, name: dict.home.moments.title }),
      canvas.getByRole('heading', { level: 2, name: dict.home.makeup.title }),
      canvas.getByRole('region', { name: dict.home.featured.title }),
      canvas.getByRole('heading', { level: 2, name: dict.quiz.title }),
      canvas.getByRole('heading', { level: 2, name: dict.home.shopByFilter.title }),
      canvas.getByRole('heading', { level: 2, name: dict.home.tv.title }),
      canvas.getByRole('img', { name: returnsBanner.alt.vi }),
    ];
    for (let i = 1; i < marks.length; i++) {
      await expect(marks[i - 1].compareDocumentPosition(marks[i]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  },
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

/** @summary The whole page at 1440, every section in the drawn order, for the eye against `1094:5673`. */
export const DefaultDesktop: Story = { globals: { viewport: { value: 'desktop' } } };
/** @summary The whole page on a phone, against `1122:169`. */
export const DefaultMobile: Story = { globals: { viewport: { value: 'mobile' } } };
