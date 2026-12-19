import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import type { Voucher } from '@/lib/api/schemas/cart';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { useSessionStore } from '@/features/session/session-store';
import { useToastStore } from '@/features/toast/toast-store';
import { useAuthStore } from './auth-store';
import { AuthPopupFrame } from './auth-popup';
import { WelcomeStep, type WelcomeReads } from './welcome-step';

/**
 * The pop-up's welcome step over a page, as its frames draw it: desktop `1196:24876`, mobile
 * `1430:29436`. The step reads the wallet and the tier over the network and the project has no
 * network mock, so these stories feed it the reads' answers as props: a harness for the drawn
 * state, not a way to use the pop-up, hence `!manifest`. The tickets have no "Điều kiện": the
 * one accepted difference from the frames (spec #343, designer gap 12).
 */
const dict = getDictionary('vi');
const t = dict.auth.welcome;

const DAYS_30 = new Date(Date.now() + 30 * 86_400_000 - 60_000).toISOString();

/** Mock data: the new member the frames greet, and what a new account's wallet and tier reads give. */
const MOCK = {
  member: { id: 'u-9', name: 'Phạm Minh Anh', shortName: 'Minh Anh', phone: '0938123123' },
  reads: {
    tier: 'thuong',
    vouchers: [
      { code: 'VIVI10', title: 'Giảm 50K cho đơn đầu tiên', description: 'Giảm 50.000₫ cho đơn đầu tiên từ 300.000₫', type: 'fixed', value: 50_000, minSpend: 300_000, expiresAt: DAYS_30, status: 'active' },
      { code: 'FREESHIP', title: 'Miễn phí vận chuyển', description: 'Miễn phí vận chuyển mọi đơn hàng', type: 'shipping', value: 50_000, expiresAt: DAYS_30, status: 'active' },
    ] satisfies Voucher[],
  } satisfies WelcomeReads,
};

const meta = {
  component: WelcomeStep,
  tags: ['!manifest'],
  args: { locale: 'vi', dict: dict.auth, shared: dict, reads: MOCK.reads },
  parameters: { nextjs: { appDirectory: true, navigation: { pathname: '/vi/about' } } },
  beforeEach: () => {
    useToastStore.setState({ toast: null, open: false });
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
  play: async () => {
    await expect(screen.getByRole('heading', { name: fill(t.title, { name: MOCK.member.shortName }) })).toBeVisible();
    await expect(screen.getAllByRole('listitem')).toHaveLength(MOCK.reads.vouchers.length);
    await expect(screen.queryByRole('button', { name: dict.voucherTicket.conditions })).not.toBeInTheDocument();
    await expect(screen.getByText(dict.tiers.thuong)).toBeVisible();
    // The pop-up focuses "Mua sắm ngay"; a tap leaves no ring there, and the frames draw none.
    await waitFor(() => expect(screen.getByRole('button', { name: t.shop })).toHaveFocus());
    screen.getByRole('button', { name: t.shop }).blur();
  },
};

/** @summary How welcome looks on desktop for a new member: the two welcome vouchers without codes, the Thường tag, "Xem quyền lợi" left of "Mua sắm ngay". Frame 1196:24876. */
export const DefaultDesktop: Story = { ...at('desktop'), ...defaultState };
/** @summary How welcome looks on a phone: each voucher with its code, "Mua sắm ngay" stacked above "Xem quyền lợi". Frame 1430:29436. */
export const DefaultMobile: Story = { ...at('mobile'), ...defaultState };
