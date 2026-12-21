import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { useSessionStore } from '@/features/session/session-store';
import { useToastStore } from '@/features/toast/toast-store';
import { useAuthStore } from './auth-store';
import { AuthPopup } from './auth-popup';

/**
 * The pop-up's complete-profile step over a page, as its frames draw it: desktop `1196:24767`,
 * mobile `1430:29379`. It follows a verified sign-up code; the story opens the real pop-up at
 * this step with a new member signed in, as the code step leaves it.
 */
const dict = getDictionary('vi');
const t = dict.auth.completeProfile;

/** Mock data: the new member the frames greet, with the short name the API supplies. */
const MEMBER = { id: 'u-9', name: 'Phạm Minh Anh', shortName: 'Minh Anh', phone: '0938123123' };

const meta = {
  title: 'Auth/CompleteProfileStep',
  component: AuthPopup,
  args: { locale: 'vi', dict: dict.auth, shared: dict, closeLabel: dict.common.close },
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D3); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/about' } } },
  beforeEach: () => {
    useToastStore.setState({ toast: null, open: false });
    useSessionStore.getState().setUser(MEMBER);
    useAuthStore.setState({ isOpen: true, step: 'complete-profile', from: 'otp', openingId: 1, phone: MEMBER.phone, next: undefined });
  },
  // The page behind is an empty one; only the pop-up is under check.
  decorators: [(Story) => <div className="h-[760px]"><Story /></div>],
} satisfies Meta<typeof AuthPopup>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

// The pop-up portals out of the story's canvas, so it is found on the whole page.
const defaultState: Story = {
  play: async () => {
    await expect(screen.getByRole('heading', { name: fill(t.title, { name: MEMBER.shortName }) })).toBeVisible();
    await expect(screen.getByRole('radio', { name: t.genders.female })).toBeChecked();
    await expect(screen.getByRole('button', { name: t.submit })).toBeDisabled();
    // The pop-up focuses the birthday; the frames draw no field focused, so let go of it.
    await waitFor(() => expect(screen.getByLabelText(t.dob)).toHaveFocus());
    screen.getByLabelText(t.dob).blur();
  },
};

/** @summary Check this on desktop after any change to the sign-up ending: what a new member meets straight after the code, with Nữ picked and "Hoàn tất" waiting for a change. Frame 1196:24767. */
export const DefaultDesktop: Story = { ...at('desktop'), ...defaultState };
/** @summary Check this on a phone for the same moment in the mobile sizes, where "Bỏ qua" and "Hoàn tất" share the row. Frame 1430:29379. */
export const DefaultMobile: Story = { ...at('mobile'), ...defaultState };
