'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { isPhone, PHONE_DIGITS, type User } from '@/lib/api/schemas/auth';
import type { ApiError } from '@/lib/api/schemas/common';
import { apiRequest } from '@/lib/api/client';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { cn } from '@/lib/utils/cn';
import { formatPhone, formatTime, toIntlLocale } from '@/lib/utils/format';
import { Button, buttonVariants } from '@/components/ui/button';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { useAuthStore } from './auth-store';
import { useSignedIn } from './use-signed-in';

type Dict = Dictionary['auth'];

/** The phone as typed, kept to its digits. */
const digitsOf = (value: string) => value.replace(/\D/g, '').slice(0, PHONE_DIGITS);

/** Where the caret goes in `text` to sit just after its `count`th digit. */
function afterDigit(text: string, count: number): number {
  for (let i = 0, seen = 0; i < text.length; i++) {
    if (seen === count) return i;
    if (/\d/.test(text[i])) seen++;
  }
  return text.length;
}

/** A refused sign-in's one red line, from the error's code (spec #343, "Sign-in step"). */
function refusalLine(error: ApiError, locale: Locale, dict: Dict): string {
  if (error.code === 'wrong_credentials' && error.triesLeft !== undefined) {
    const form = new Intl.PluralRules(toIntlLocale(locale)).select(error.triesLeft) === 'one' ? 'one' : 'other';
    return fill(dict.signInErrors.wrongDetails[form], { count: error.triesLeft });
  }
  if (error.code === 'rate_limited' && error.lockedUntil) {
    return fill(dict.signInErrors.locked, { time: formatTime(error.lockedUntil, locale) });
  }
  return dict.signInErrors.failed;
}

const refusalState = (error: ApiError, locale: Locale, dict: Dict) => ({
  message: refusalLine(error, locale, dict),
  locked: error.code === 'rate_limited',
});

const ERROR_ID = 'sign-in-error';
const linkClass = cn(buttonVariants({ variant: 'link', size: 'sm' }));

/**
 * @summary The pop-up's sign-in step, rendered by `AuthPopup`; to ask a shopper to sign in, call `openAuth('sign-in')` instead of rendering it.
 *
 * "Đăng nhập" in the pop-up (frames 1219:25983 desktop, 1429:29159 mobile): phone and password,
 * no Google or Apple button (ADR 0035). A refusal turns both fields red with one line under the
 * password; editing clears it, except that a lock stays, with the button off, until the phone
 * changes.
 */
export function SignInStep({
  locale,
  dict,
  phone: initialPhone = '',
  password: initialPassword = '',
  refusal,
}: {
  locale: Locale;
  dict: Dict;
  /** Pre-fills the phone field (`open('sign-in', { phone })`); anything but digits is dropped. */
  phone?: string;
  /** What the fields and the red line start with. The stories feed a mock API answer here: the project has no network mock. */
  password?: string;
  refusal?: ApiError;
}) {
  const signedIn = useSignedIn();
  const close = useAuthStore((s) => s.close);
  const [phone, setPhone] = useState(() => digitsOf(initialPhone));
  const [password, setPassword] = useState(initialPassword);
  const [error, setError] = useState(() => (refusal ? refusalState(refusal, locale, dict) : null));
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  const ready = isPhone(phone) && password !== '' && !error?.locked && !busy;
  const errorId = error ? ERROR_ID : undefined;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    const result = await apiRequest<{ user: User }>('/api/auth/login', {
      method: 'POST',
      body: { identifier: phone, password },
    });
    inFlight.current = false;
    setBusy(false);
    if (result.ok) signedIn(result.data.user, dict.signedIn);
    else setError(refusalState(result.error, locale, dict));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 lg:gap-6">
      <DialogHeader>
        <DialogTitle className="text-title-24 text-neutral-1 lg:text-title-48">{dict.signInTitle}</DialogTitle>
        <DialogDescription>{dict.signInSubtitle}</DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-4 lg:gap-5">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="sign-in-phone">{dict.phone}</FieldLabel>
            <Input
              id="sign-in-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder={dict.phonePlaceholder}
              value={formatPhone(phone)}
              onChange={(event) => {
                const input = event.target;
                const digitsBefore = digitsOf(input.value.slice(0, input.selectionStart ?? input.value.length)).length;
                setPhone(digitsOf(input.value));
                // Grouping re-renders the text and would throw the caret to the end; keep it after the same digit.
                requestAnimationFrame(() => {
                  const at = afterDigit(input.value, digitsBefore);
                  input.setSelectionRange(at, at);
                });
                setError(null);
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={errorId}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="sign-in-password">{dict.password}</FieldLabel>
            <PasswordInput
              id="sign-in-password"
              autoComplete="current-password"
              placeholder={dict.passwordPlaceholder}
              showLabel={dict.showPassword}
              hideLabel={dict.hidePassword}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (!error?.locked) setError(null);
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={errorId}
            />
            {/* The kit FieldError's look, as a live region in the page before its text arrives; hidden while empty, so no room is kept for it. */}
            <p id={ERROR_ID} role="alert" className="text-body-12 text-red-2 empty:hidden lg:text-body-14">
              {error?.message}
            </p>
          </Field>
          <div className="flex flex-col items-end gap-5">
            {/* Opens the forgot-password step once it is built (#351); until then, its page. */}
            <Link href={`/${locale}/forgot-password`} onClick={close} className={linkClass}>
              {dict.forgotPassword}
            </Link>
            <Button type="submit" size="lg" disabled={!ready} className="w-full">
              {dict.submitSignIn}
            </Button>
          </div>
        </FieldGroup>

        <p className="flex items-center justify-center gap-1 text-body-14 text-neutral-2 lg:gap-2 lg:text-body-16">
          {dict.noAccount}
          {/* Opens the sign-up step once it is built (#349); until then, its page. */}
          <Link href={`/${locale}/sign-up`} onClick={close} className={linkClass}>
            {dict.signUpNow}
          </Link>
        </p>

        <p className="text-center text-body-12 text-neutral-3 lg:text-body-14">
          {dict.legal.before}
          <Link href={`/${locale}/support/policies/terms`} onClick={close} className="text-neutral-1 underline">
            {dict.legal.terms}
          </Link>
          {dict.legal.between}
          <Link href={`/${locale}/support/policies/privacy`} onClick={close} className="text-neutral-1 underline">
            {dict.legal.privacy}
          </Link>
          {dict.legal.after}
        </p>
      </div>
    </form>
  );
}
