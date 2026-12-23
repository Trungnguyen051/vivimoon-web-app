import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { vouchers, welcomeVoucher } from '@/content/mock/vouchers';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { useSessionStore } from '@/features/session/session-store';
import { useAuthStore } from './auth-store';
import { AuthPopupFrame } from './auth-popup';
import { WelcomeStep, type WelcomeReads } from './welcome-step';

/**
 * The pop-up's welcome step over a page, as its frames draw it: desktop `1196:24876`, mobile
 * `1430:29436`. The step reads the wallet and the tier over the network and the project has no
 * network mock, so these stories feed it the reads' answers as props: a harness for the drawn
 * state, not a way to use the pop-up, hence `!manifest`. Each ticket has its "Điều kiện" (spec #399,
 * designer question 24), which the frames also draw.
 */
const dict = getDictionary('vi');
const t = dict.auth.welcome;

const DAYS_30 = new Date(Date.now() + 30 * 86_400_000 - 60_000).toISOString();

/** Mock data: the new member the frames greet, and what a new account's wallet and tier reads give. */
const MOCK = {
  member: { id: 'u-9', name: 'Phạm Minh Anh', shortName: 'Minh Anh', phone: '0938123123' },
  reads: {
    tier: 'thuong',
    // A new account's wallet, as the voucher mock issues it: VIVI10 and FREESHIP, 30 days from today.
    vouchers: [welcomeVoucher, vouchers.find((v) => v.code === 'FREESHIP')!].map((v) => ({ ...v, expiresAt: DAYS_30 })),
  } satisfies WelcomeReads,
};

const meta = {
  title: 'Auth/WelcomeStep',
  component: WelcomeStep,
  tags: ['!manifest'],
  args: { locale: 'vi', dict: dict.auth, shared: dict, reads: MOCK.reads },
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D4); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/about' } } },
  beforeEach: () => {
    useSessionStore.getState().setUser(MOCK.member);
    useAuthStore.setState({ isOpen: true, step: 'welcome', from: 'complete-profile', openingId: 1, phone: MOCK.member.phone, next: undefined });
  },
  render: (args) => (
    <AuthPopupFrame dict={dict.auth} closeLabel={dict.common.close}>
      <WelcomeStep {...args} />
    </AuthPopupFrame>
  ),
  // The page behind is an empty one; only the pop-up is under check.
  decorators: [(Story) => <div className="h-[760px]"><Story /></div>],
} satisfies Meta<typeof WelcomeStep>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

// The pop-up portals out of the story's canvas, so it is found on the whole page.
const defaultState: Story = {
  play: async ({ userEvent }) => {
    await expect(screen.getByRole('heading', { name: fill(t.title, { name: MOCK.member.shortName }) })).toBeVisible();
    await expect(screen.getAllByRole('listitem')).toHaveLength(MOCK.reads.vouchers.length);
    await expect(screen.getAllByRole('button', { name: dict.voucherTicket.conditions })).toHaveLength(MOCK.reads.vouchers.length);
    await expect(screen.getByText(dict.tiers.thuong)).toBeVisible();
    // The pop-up focuses "Mua sắm ngay"; a tap leaves no ring there, and the frames draw none.
    await waitFor(() => expect(screen.getByRole('button', { name: t.shop })).toHaveFocus());
    // "Điều kiện" hides the step while its own pop-up is open, and closing it brings the step back with the focus on the link.
    const step = screen.getByRole('dialog');
    const conditions = screen.getAllByRole('button', { name: dict.voucherTicket.conditions })[0];
    await userEvent.click(conditions);
    await waitFor(() => expect(screen.getByRole('dialog', { name: dict.voucherTicket.termsTitle })).toBeVisible());
    await expect(step).not.toBeVisible();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(conditions).toHaveFocus());
    await expect(step).toBeVisible();
    conditions.blur();
  },
};

/** @summary Check this on desktop to see sign-up's last screen for a new account's wallet and tier: tickets without codes, each with its "Điều kiện". Frame 1196:24876. */
export const DefaultDesktop: Story = { ...at('desktop'), ...defaultState };
/** @summary Check this on a phone, where each ticket gives its code and "Mua sắm ngay" stacks above "Xem quyền lợi". Frame 1430:29436. */
export const DefaultMobile: Story = { ...at('mobile'), ...defaultState };

/** @summary Check this for what a new member sees when the wallet or tier read fails: the greeting and buttons stay, and a red line points to the voucher wallet instead of an empty list. No frame draws it. */
export const ReadFailedDesktop: Story = {
  ...at('desktop'),
  args: { reads: { failed: true } },
  play: async () => {
    await expect(screen.getByRole('alert')).toHaveTextContent(t.readFailed);
    await expect(screen.getByRole('link', { name: t.wallet })).toHaveAttribute('href', '/vi/account/vouchers');
    await expect(screen.queryByRole('list')).not.toBeInTheDocument();
    // The step's marked control, "Mua sắm ngay", takes focus; the shot draws no ring.
    await waitFor(() => expect(screen.getByRole('button', { name: t.shop })).toHaveFocus());
    screen.getByRole('button', { name: t.shop }).blur();
  },
};
