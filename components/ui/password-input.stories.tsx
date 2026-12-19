import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { Field, FieldError, FieldLabel } from './field';
import { PasswordInput } from './password-input';

/**
 * "Input/ Mật khẩu" in the sign-in pop-up (#345): desktop `1219:26335` (field `1195:24258`),
 * mobile `1429:29206` (field `1429:29226`). Each story sits at the field's width in its frame:
 * 480 on desktop, 295 on mobile.
 */
const dict = getDictionary('vi').auth;

const meta = {
  title: 'UI/PasswordInput',
  component: PasswordInput,
  args: { showLabel: dict.showPassword, hideLabel: dict.hidePassword },
} satisfies Meta<typeof PasswordInput>;

export default meta;
type Story = StoryObj<typeof meta>;
const MOCK_PASSWORD = 'vivimoon2026';

type Labels = { showLabel: string; hideLabel: string };

function Subject({ value, error, showLabel, hideLabel }: Labels & { value: string; error?: string }) {
  return (
    <div className="w-[295px] lg:w-[480px]">
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor="password">{dict.password}</FieldLabel>
        <PasswordInput
          id="password"
          defaultValue={value}
          placeholder={dict.passwordPlaceholder}
          showLabel={showLabel}
          hideLabel={hideLabel}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'password-error' : undefined}
        />
        {error ? <FieldError id="password-error">{error}</FieldError> : null}
      </Field>
    </div>
  );
}

const hidden: Story = {
  render: ({ showLabel, hideLabel }) => <Subject value={MOCK_PASSWORD} showLabel={showLabel} hideLabel={hideLabel} />,
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText(dict.password)).toHaveAttribute('type', 'password');
    await expect(canvas.getByRole('button', { name: dict.showPassword })).toBeVisible();
  },
};

const shown: Story = {
  ...hidden,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.showPassword }));
    await expect(canvas.getByLabelText(dict.password)).toHaveAttribute('type', 'text');
    await expect(canvas.getByLabelText(dict.password)).toHaveValue(MOCK_PASSWORD);
    await expect(canvas.getByRole('button', { name: dict.hidePassword })).toBeVisible();
  },
};

const withError: Story = {
  ...hidden,
  render: ({ showLabel, hideLabel }) => (
    <Subject value="vivi" error={dict.errors.password} showLabel={showLabel} hideLabel={hideLabel} />
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText(dict.password)).toHaveAttribute('aria-invalid', 'true');
    await expect(canvas.getByLabelText(dict.password)).toHaveAccessibleDescription(dict.errors.password);
  },
};

const desktop = { globals: { viewport: { value: 'desktop' } } } as const;
const mobile = { globals: { viewport: { value: 'mobile' } } } as const;

/** @summary The field as every password step first shows it on desktop: dots, with the eye drawn crossed out. */
export const HiddenDesktop: Story = { ...hidden, ...desktop };
/** @summary After the eye is pressed on desktop: the typed password in clear, the eye offering to hide it again. */
export const ShownDesktop: Story = { ...shown, ...desktop };
/** @summary A refused password on desktop: the red border and the red line under the field, which describes it. */
export const ErrorDesktop: Story = { ...withError, ...desktop };
/** @summary The field as every password step first shows it on a phone: dots, the smaller crossed-out eye. */
export const HiddenMobile: Story = { ...hidden, ...mobile };
/** @summary After the eye is pressed on a phone: the typed password in clear. */
export const ShownMobile: Story = { ...shown, ...mobile };
/** @summary A refused password on a phone: the red border and the red line at mobile size. */
export const ErrorMobile: Story = { ...withError, ...mobile };
