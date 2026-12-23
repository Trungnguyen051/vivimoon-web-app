import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http } from 'msw';
import { expect } from 'storybook/test';
import { fail } from '@/.storybook/handlers';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { NewsletterSignup } from './newsletter-signup';

const dict = getDictionary('vi').newsletter;

/** The form that ends a phone's Knowledge list (`1141:12710`). No desktop story: desktop draws none. */
const meta = {
  title: 'Knowledge/NewsletterSignup',
  component: NewsletterSignup,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, D3, D10); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen' },
  globals: { viewport: { value: 'mobile' } },
  /** `-m-6` undoes the preview's padding: the band runs edge to edge. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  args: { dict },
} satisfies Meta<typeof NewsletterSignup>;
export default meta;
type Story = StoryObj<typeof meta>;

type Context = Parameters<NonNullable<Story['play']>>[0];
const send = async ({ canvas, userEvent }: Context, email: string) => {
  await userEvent.type(canvas.getByRole('textbox', { name: dict.emailLabel }), email);
  await userEvent.click(canvas.getByRole('button', { name: dict.submit }));
  // The button is off while it sends, and only sometimes keeps its focus ring after: let go of it, so the picture is the same each time.
  (document.activeElement as HTMLElement).blur();
};

/**
 * Before anything is typed; the field's name is its placeholder, as drawn.
 * @summary The empty form.
 */
export const Mobile: Story = {
  play: async ({ canvas }) => {
    const title = canvas.getByRole('heading', { level: 2, name: dict.title });
    await expect(title).toHaveStyle({ fontSize: '20px', textAlign: 'center' });
    await expect(title.closest('section')).toHaveStyle({ backgroundColor: 'rgb(244, 240, 232)' });
    await expect(canvas.getByRole('textbox', { name: dict.emailLabel })).toHaveStyle({ height: '48px', fontSize: '14px', borderTopColor: 'rgb(229, 229, 229)' });
    await expect(canvas.getByRole('button', { name: dict.submit })).toHaveStyle({ height: '48px', fontSize: '16px', backgroundColor: 'rgb(153, 126, 79)' });
    // In the accessibility tree before its text arrives, or the text is not announced; and no gap for it yet.
    await expect(canvas.getByRole('status')).toHaveStyle({ position: 'absolute' });
  },
};
/**
 * After a good address: a line says so, and the field is empty again.
 * @summary The form after it was sent.
 */
export const SentMobile: Story = {
  play: async (context) => {
    await send(context, 'linh@vivimoon.test');
    await expect(await context.canvas.findByText(dict.success)).toHaveStyle({ color: 'rgb(26, 26, 26)' });
    await expect(context.canvas.getByRole('textbox', { name: dict.emailLabel })).toHaveValue('');
  },
};
/**
 * An address the route refuses is named as the reason, and stays in the field to be corrected.
 * @summary The form after a wrong address.
 */
export const WrongAddressMobile: Story = {
  play: async (context) => {
    await send(context, 'linh');
    await expect(await context.canvas.findByRole('alert')).toHaveTextContent(dict.invalid);
    await expect(context.canvas.getByRole('textbox', { name: dict.emailLabel })).toHaveValue('linh');
  },
};
/**
 * When the request itself fails, the shopper is told to try again: they must not think they subscribed.
 * @summary The form after the request failed.
 */
export const FailedMobile: Story = {
  beforeEach: ({ msw }) => { msw.use(http.post('/api/newsletter', () => fail('upstream_unavailable', 'Newsletter is down'))); },
  play: async (context) => {
    await send(context, 'linh@vivimoon.test');
    const alert = await context.canvas.findByRole('alert');
    await expect(alert).toHaveTextContent(dict.error);
    await expect(alert).toHaveStyle({ color: 'rgb(212, 46, 46)' });
    await expect(context.canvas.queryByText(dict.success)).toBeNull();
  },
};
