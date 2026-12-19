import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Field, FieldError, FieldLabel } from './field';
import { PasswordInput } from './password-input';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales } from '@/lib/i18n/config';

function Subject({ locale, invalid, onSubmit }: { locale: (typeof locales)[number]; invalid?: boolean; onSubmit?: () => void }) {
  const dict = getDictionary(locale).auth;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
    >
      <Field data-invalid={invalid || undefined}>
        <FieldLabel htmlFor="password">{dict.password}</FieldLabel>
        <PasswordInput
          id="password"
          showLabel={dict.showPassword}
          hideLabel={dict.hidePassword}
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? 'password-error' : undefined}
        />
        {invalid ? <FieldError id="password-error">{dict.errors.passwordRequired}</FieldError> : null}
      </Field>
    </form>
  );
}

describe.each(locales)('the password field (%s)', (locale) => {
  const dict = getDictionary(locale).auth;

  it('hides the value by default, and the eye shows and hides it while the field keeps focus and value', async () => {
    const user = userEvent.setup();
    render(<Subject locale={locale} />);
    const input = screen.getByLabelText(dict.password);
    expect(input).toHaveAttribute('type', 'password');

    await user.type(input, 'abc12345');
    await user.click(screen.getByRole('button', { name: dict.showPassword }));
    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveValue('abc12345');
    expect(input).toHaveFocus();

    await user.click(screen.getByRole('button', { name: dict.hidePassword }));
    expect(input).toHaveAttribute('type', 'password');
    expect(input).toHaveValue('abc12345');
    expect(input).toHaveFocus();
  });

  it('names the eye by what it will do, and the eye never submits the form', async () => {
    const user = userEvent.setup();
    let submitted = false;
    render(<Subject locale={locale} onSubmit={() => (submitted = true)} />);
    const eye = screen.getByRole('button', { name: dict.showPassword });
    expect(eye).toHaveAttribute('type', 'button');
    await user.click(eye);
    expect(submitted).toBe(false);
  });

  it('takes the error look and the error line inside the kit Field', () => {
    render(<Subject locale={locale} invalid />);
    const input = screen.getByLabelText(dict.password);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveClass('aria-invalid:border-red-2');
    expect(input).toHaveAccessibleDescription(dict.errors.passwordRequired);
  });
});

describe('the password field', () => {
  it('disables the eye with the field', () => {
    const dict = getDictionary('vi').auth;
    render(<PasswordInput disabled aria-label={dict.password} showLabel={dict.showPassword} hideLabel={dict.hidePassword} />);
    expect(screen.getByRole('button', { name: dict.showPassword })).toBeDisabled();
  });
});
