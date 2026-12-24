import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import type { Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { answerConsent, CONSENT_KEY } from '@/lib/analytics/consent';
import { AccountStickyBar } from '@/components/layout/account-frame';
import { StickyActionBar } from '@/components/commerce/sticky-action-bar';
import { Button } from '@/components/ui/button';
import { ConsentBar } from './consent-bar';
import { Footer } from './footer';

/** A page as the document lays it out: the bar is the first child of a column and drawn at its end, under the footer. */
function Page({ locale = 'vi', children }: { locale?: Locale; children?: React.ReactNode }) {
  const dict = getDictionary(locale);
  return (
    <div className="-m-6 flex flex-col">
      <ConsentBar locale={locale} dict={dict.consent} privacyLabel={dict.auth.legal.privacy} />
      <main className="h-150 bg-neutral-6">{children}</main>
      <Footer locale={locale} dict={dict} />
    </div>
  );
}

const dict = getDictionary('vi');
const actionBar = <StickyActionBar total={578_000} saved={30_000} label={dict.cart.orderButton} href="/vi/checkout" disabled={false} currency="VND" locale="vi" dict={dict} />;

/** `scroll-padding-bottom` in app/globals.css counts on the bar being no taller than its variable says. */
const fits = async ({ canvasElement }: { canvasElement: HTMLElement }) => {
  const most = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--consent-bar-height'));
  await expect(canvasElement.querySelector('[data-consent-bar]')!.getBoundingClientRect().height).toBeLessThanOrEqual(most);
};

/** No Figma frame draws the bar: the owner asked for one from the kit's own parts (#552). */
const meta = {
  title: 'Layout/ConsentBar',
  component: ConsentBar,
  parameters: { layout: 'fullscreen' },
  args: { locale: 'vi', dict: dict.consent, privacyLabel: dict.auth.legal.privacy },
  render: ({ locale }) => <Page locale={locale} />,
  play: fits,
  beforeEach: () => {
    // The bar and the footer's link are drawn only with a measurement ID. Nothing here loads Google's script.
    process.env.NEXT_PUBLIC_GA_ID = 'G-STORY';
    localStorage.removeItem(CONSENT_KEY);
    return () => {
      delete process.env.NEXT_PUBLIC_GA_ID;
      localStorage.removeItem(CONSENT_KEY);
    };
  },
} satisfies Meta<typeof ConsentBar>;

export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { viewport: { value: 'desktop' } };
const mobile = { viewport: { value: 'mobile' } };

/** The bar ends above the fixed one. */
const clearOf = (selector: string): Story['play'] => async ({ canvas, canvasElement }) => {
  const bar = canvas.getByRole('region', { name: dict.consent.label }).getBoundingClientRect();
  await fits({ canvasElement });
  await expect(bar.bottom).toBeLessThanOrEqual(canvasElement.querySelector(selector)!.getBoundingClientRect().top);
};

/**
 * Use to check the question at 1440: at the left, clear of the buy column, with two buttons of one weight.
 *
 * @summary The question at the desktop width.
 */
export const Desktop: Story = { globals: desktop };
/**
 * Use to check the question at 375, as wide as the page's content.
 *
 * @summary The question at the mobile width.
 */
export const Mobile: Story = { globals: mobile };
/**
 * Use to check that the English words fit the same card at 1440.
 *
 * @summary The question in English at the desktop width.
 */
export const EnglishDesktop: Story = { args: { locale: 'en' }, globals: desktop };
/**
 * Use to check that the English words fit the same card at 375.
 *
 * @summary The question in English at the mobile width.
 */
export const EnglishMobile: Story = { args: { locale: 'en' }, globals: mobile };

const aboveActionBar: Partial<Story> = {
  // Contrast rule off until the owner rules on the Figma colour contrast of the bar's gold (docs/reports/a11y-design-violations.md D1, D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  render: () => <Page>{actionBar}</Page>,
  play: clearOf('[data-action-bar]'),
};

/**
 * Use to check that the question stands above the cart's and checkout's fixed bar at 1440.
 *
 * @summary The question above the total bar at the desktop width.
 */
export const AboveActionBarDesktop: Story = { globals: desktop, ...aboveActionBar };
/**
 * Use to check that the question stands above the cart's and checkout's fixed bar at 375.
 *
 * @summary The question above the total bar at the mobile width.
 */
export const AboveActionBarMobile: Story = { globals: mobile, ...aboveActionBar };
/**
 * Use to check that the question stands above the account pages' fixed buttons at 375; the product page's buy bar is as tall.
 *
 * @summary The question above a bar of buttons at the mobile width.
 */
export const AboveButtonBarMobile: Story = {
  globals: mobile,
  render: () => <Page><AccountStickyBar><Button size="lg" tone="black" className="flex-1">{dict.common.close}</Button></AccountStickyBar></Page>,
  play: clearOf('[data-sticky-bar]'),
};

/**
 * Use to check the footer's way back once the question is answered: pressed, the question returns with the focus, and the next
 * answer gives the focus back to the link.
 *
 * @summary The question answered, opened again from the footer and answered.
 */
export const Answered: Story = {
  globals: desktop,
  beforeEach: () => answerConsent('denied'),
  play: async ({ canvas, userEvent }) => {
    const bar = () => canvas.queryByRole('region', { name: dict.consent.label });
    await expect(bar()).toBeNull();
    const link = canvas.getByRole('button', { name: dict.consent.change });
    await userEvent.click(link);
    await expect(bar()).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', { name: dict.consent.decline }));
    await expect(bar()).toBeNull();
    await expect(link).toHaveFocus();
  },
};
