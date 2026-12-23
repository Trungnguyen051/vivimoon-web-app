import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import AboutPage from '@/app/[locale]/about/page';

/**
 * The About page as the server renders it, read from the mock: five sections, with a flat grey block for each picture Vivimoon
 * owes. Frames `1275:57076` (desktop) and `1358:28168` (phone).
 *
 * @summary The whole About page at 1440 and 375.
 */
const meta = {
  title: 'About/AboutPage',
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
  /** `-m-6` undoes the preview's padding, so the page has the screen's full width, its own gutter only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

/** What the two frames draw, in px. */
const DRAWN = {
  desktop: {
    title: '48px', opening: '18px', figure: '56px', caption: '16px', story: '18px', cardTitle: '32px', cardText: '18px', belief: '24px',
    strip: [480, 240], square: [240, 240], card: 520, beliefs: [541, 640],
  },
  mobile: {
    title: '28px', opening: '14px', figure: '48px', caption: '14px', story: '14px', cardTitle: '20px', cardText: '14px', belief: '20px',
    strip: [260, 280], square: [109, 109], card: 236, beliefs: [343, 240],
  },
} as const;

const at = (viewport: 'desktop' | 'mobile'): Story => ({
  globals: { viewport: { value: viewport } },
  loaders: [async () => ({ page: await AboutPage({ params: Promise.resolve({ locale: 'vi' }) }) })],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
  play: async ({ canvas, canvasElement }) => {
    const drawn = DRAWN[viewport];
    const size = (element: Element) => {
      const { width, height } = element.getBoundingClientRect();
      return [Math.round(width), Math.round(height)];
    };
    const pictures = [...canvasElement.querySelectorAll('img')];
    await expect(pictures).toHaveLength(14);

    await expect(canvas.getByRole('heading', { level: 1 })).toHaveStyle({ fontSize: drawn.title });
    await expect(canvas.getByText(/^Vivimoon tin rằng/)).toHaveStyle({ fontSize: drawn.opening });
    for (const picture of pictures.slice(0, 4)) await expect(size(picture)).toEqual(drawn.strip);

    // The strip is the pictures' scrolling parent: a phone swipes it from the gutter, desktop keeps it still with its middle in the window's.
    const strip = pictures[0].parentElement!.parentElement!;
    // One picture and its gap: less would snap back to the first.
    strip.scrollLeft = 268;
    await expect(strip.scrollLeft > 0).toBe(viewport === 'mobile');
    strip.scrollLeft = 0;
    const left = pictures[0].getBoundingClientRect().left;
    if (viewport === 'mobile') {
      await expect(left).toBe(16);
      await expect(canvas.getByRole('group', { name: 'Hình ảnh Vivimoon' })).toHaveAttribute('tabindex', '0');
    } else {
      await expect(left + pictures[3].getBoundingClientRect().right).toBe(document.documentElement.clientWidth);
      await expect(canvas.queryByRole('group')).not.toBeInTheDocument();
    }
    await expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);

    await expect(canvas.getByText('12 năm')).toHaveStyle({ fontSize: drawn.figure });
    await expect(canvas.getByText('Cửa hàng trên toàn quốc')).toHaveStyle({ fontSize: drawn.caption });

    await expect(canvas.getByText(/^Ở Hàn Quốc/)).toHaveStyle({ fontSize: drawn.story });
    for (const picture of pictures.slice(4, 10)) await expect(size(picture)).toEqual(drawn.square);

    await expect(canvas.getByRole('heading', { level: 3, name: 'Đa dạng để khám phá' })).toHaveStyle({ fontSize: drawn.cardTitle });
    await expect(canvas.getByText(/^Từ những màu lens/)).toHaveStyle({ fontSize: drawn.cardText });
    for (const picture of pictures.slice(10, 13)) await expect(size(picture)[1]).toBe(drawn.card);

    await expect(canvas.getByRole('heading', { level: 3, name: 'Be yourself' })).toHaveStyle({ fontSize: drawn.belief });
    await expect(size(pictures[13])).toEqual(drawn.beliefs);
    // The last section has the same space under it as above it; the desktop frame draws none under it, and the owner overruled it (#543).
    const last = viewport === 'mobile' ? canvas.getByText(/^Một ánh nhìn tự tin/) : pictures[13];
    const section = canvasElement.querySelector('[data-footer-flush]')!.lastElementChild!.getBoundingClientRect();
    const space = viewport === 'mobile' ? 40 : 80;
    await expect(Math.round(pictures[13].getBoundingClientRect().top - section.top)).toBe(space);
    await expect(Math.round(section.bottom - last.getBoundingClientRect().bottom)).toBe(space);
  },
});

/** @summary The About page on desktop, its picture row still and cut off at both edges (1275:57076). */
export const Desktop: Story = at('desktop');
/** @summary The About page on a phone, its picture row swiped sideways (1358:28168). */
export const Mobile: Story = at('mobile');
