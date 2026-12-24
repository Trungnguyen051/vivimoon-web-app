import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import PolicyLayout from '@/app/[locale]/support/policies/[name]/layout';
import PolicyPageAlone from '@/app/[locale]/support/policies/[name]/page';
import type { Policy } from '@/lib/api/schemas/support';
import { inLayout } from '@/tests/in-layout';

const PolicyPage = inLayout(PolicyLayout, PolicyPageAlone);

/**
 * A Policy page as the server renders it, read from the mock: the returns Policy, the one whose text is drawn, and a Policy
 * whose text has not arrived. Frames `1330:72487` (desktop) and `1358:28106` (phone).
 *
 * @summary The Policy page with its text and without, at 1440 and 375.
 */
const meta = {
  title: 'Support/PolicyPage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen', nextjs: { appDirectory: true } },
  /** `-m-6` undoes the preview's padding, so the page has the screen's full width, its own gutter only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const at = (name: Policy['name'], title: string, viewport: 'desktop' | 'mobile'): Story => ({
  globals: { viewport: { value: viewport } },
  loaders: [async () => ({ page: await PolicyPage({ params: Promise.resolve({ locale: 'vi', name }) }) })],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
  play: async ({ canvas, canvasElement }) => {
    const phone = viewport === 'mobile';
    await expect(canvas.getByRole('heading', { level: 1, name: title })).toHaveStyle({ fontSize: phone ? '28px' : '48px' });
    const bar = canvasElement.querySelector('[data-slot="title-bar"]');
    if (phone) await expect(bar).toBeVisible();
    else await expect(bar).not.toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Hỗ trợ' })).toHaveAttribute('href', '/vi/support');
    // The phone's crumb is grey to its end; desktop's last step is black.
    await expect(canvas.getByRole('link', { current: 'page' })).toHaveStyle({ color: phone ? 'rgb(153, 153, 153)' : 'rgb(26, 26, 26)' });

    const text = canvas.queryByText(/^Vivimoon mong muốn/);
    const picture = canvasElement.querySelector('img');
    if (name === 'returns-warranty') {
      await expect(text).toHaveStyle({ color: 'rgb(89, 89, 89)', fontSize: phone ? '14px' : '18px' });
      await expect(picture).toHaveStyle(phone ? { width: '343px', height: '220px', borderRadius: '12px' } : { width: '800px', height: '440px', borderRadius: '24px' });
    } else {
      await expect(text).not.toBeInTheDocument();
      await expect(picture).not.toBeInTheDocument();
    }
  },
});

/** @summary The returns Policy on desktop: breadcrumb, title, picture, then the designer's text (1330:72487). */
export const ReturnsDesktop: Story = at('returns-warranty', 'Đổi trả & bảo hành', 'desktop');
/** @summary The returns Policy on a phone, under the title bar (1358:28106). */
export const ReturnsMobile: Story = at('returns-warranty', 'Đổi trả & bảo hành', 'mobile');
/** @summary A Policy whose text has not arrived, on desktop: breadcrumb and title only. */
export const NoTextDesktop: Story = at('shipping', 'Vận chuyển', 'desktop');
/** @summary A Policy whose text has not arrived, on a phone. */
export const NoTextMobile: Story = at('shipping', 'Vận chuyển', 'mobile');
