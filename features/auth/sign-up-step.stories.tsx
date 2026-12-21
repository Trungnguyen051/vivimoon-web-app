import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { formatPhone } from '@/lib/utils/format';
import type { ApiError } from '@/lib/api/schemas/common';
import { useToastStore } from '@/features/toast/toast-store';
import { useAuthStore } from './auth-store';
import { AuthPopup, AuthPopupFrame } from './auth-popup';
import { SignUpStep, type SignUpValues } from './sign-up-step';

/**
 * The pop-up's sign-up step over a page, as its frames draw it: desktop default `1219:27039`,
 * filled `1219:27391`; mobile default `1430:29144`, filled `1430:29194`, phone registered
 * `1430:29251`. Desktop has no "phone registered" frame: it mirrors the mobile state (gap list
 * #311). The project has no network mock, so the refusal is fed to the step as a mock API answer.
 */
const dict = getDictionary('vi');

const meta = {
  title: 'Auth/SignUpStep',
  component: AuthPopup,
  args: { locale: 'vi', dict: dict.auth, shared: dict, closeLabel: dict.common.close },
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, D3, D4); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/about' } } },
  beforeEach: () => {
    useToastStore.setState({ toast: null, open: false });
    useAuthStore.setState({ isOpen: true, step: 'sign-up', from: undefined, openingId: 1, phone: undefined, next: undefined });
  },
  // The page behind is an empty one; only the pop-up is under check.
  decorators: [(Story) => <div className="h-[760px]"><Story /></div>],
} satisfies Meta<typeof AuthPopup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mock data: the fields the frames show, and the API's "phone already registered". */
const MOCK = {
  values: { name: 'Nguyễn Minh Anh', phone: '0938123123', password: 'matkhau1' },
  registered: { code: 'phone_registered', message: 'This phone already has an account', field: 'phone' },
} as const satisfies { values: SignUpValues; registered: ApiError };

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

// The pop-up portals out of the story's canvas, so it is found on the whole page.
const submit = () => screen.getByRole('button', { name: dict.auth.signUp.submit });

const defaultState: Story = {
  play: async () => {
    await waitFor(() => expect(screen.getByLabelText(dict.auth.name)).toHaveFocus());
    await expect(screen.getByLabelText(dict.auth.phone)).toHaveValue('');
    await expect(submit()).toBeDisabled();
  },
};

/** The step itself with its fields filled, and a refusal if one is given; the flow around it holds the fields. */
function Filled({ refusal }: { refusal?: ApiError }) {
  const [values, setValues] = useState<SignUpValues>(MOCK.values);
  return (
    <AuthPopupFrame dict={dict.auth} closeLabel={dict.common.close}>
      <SignUpStep locale="vi" dict={dict.auth} values={values} onValuesChange={setValues} onCodeSent={() => {}} refusal={refusal} />
    </AuthPopupFrame>
  );
}

const filled = (refusal?: ApiError): Story => ({
  render: () => <Filled refusal={refusal} />,
  play: async () => {
    // As the frames draw it, no field holds focus: wait for the pop-up to focus the name, then let go.
    await waitFor(() => expect(screen.getByLabelText(dict.auth.name)).toHaveFocus());
    screen.getByLabelText(dict.auth.name).blur();
    await expect(screen.getByLabelText(dict.auth.phone)).toHaveValue(formatPhone(MOCK.values.phone));
    if (refusal) {
      await expect(screen.getByRole('alert')).toHaveTextContent(dict.auth.signUp.phoneRegistered);
      await expect(submit()).toBeDisabled();
    } else await expect(submit()).toBeEnabled();
  },
});

/** Stories that feed the step mock data through props: a harness for the drawn states, not a way to use the pop-up. */
const harness = { tags: ['!manifest'] };

/** @summary Check this to see how sign-up first looks on desktop, opened the real way: name and phone side by side, name focused, "Đăng ký" off. Frame 1219:27039. */
export const DefaultDesktop: Story = { ...at('desktop'), ...defaultState };
/** @summary Check this to see that "Đăng ký" turns on once all three fields are valid on desktop (the frame draws it grey; the spec turns it on). Frame 1219:27391. */
export const FilledDesktop: Story = { ...at('desktop'), ...harness, ...filled() };
/** @summary Check this for how desktop shows a phone that already has an account; no desktop frame exists, so it mirrors the mobile one. Frame 1430:29251. */
export const PhoneRegisteredDesktop: Story = { ...at('desktop'), ...harness, ...filled(MOCK.registered) };
/** @summary Check this to see how sign-up first looks on a phone, opened the real way: one column, name focused, "Đăng ký" off. Frame 1430:29144. */
export const DefaultMobile: Story = { ...at('mobile'), ...defaultState };
/** @summary Check this to see that "Đăng ký" turns on once all three fields are valid on a phone. Frame 1430:29194. */
export const FilledMobile: Story = { ...at('mobile'), ...harness, ...filled() };
/** @summary Check this for the way out offered to a shopper whose phone already has an account: the red line under the phone, and the footer's "Đăng nhập". Frame 1430:29251. */
export const PhoneRegisteredMobile: Story = { ...at('mobile'), ...harness, ...filled(MOCK.registered) };
