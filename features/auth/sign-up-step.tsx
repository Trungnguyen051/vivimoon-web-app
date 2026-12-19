'use client';
import { useRef, useState } from 'react';
import { isPhone, passwordSchema, PASSWORD_MIN, type OtpChallenge, type OtpChannel } from '@/lib/api/schemas/auth';
import type { ApiError } from '@/lib/api/schemas/common';
import { apiRequest } from '@/lib/api/client';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatTime } from '@/lib/utils/format';
import { Button } from '@/components/ui/button';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { useAuthStore } from './auth-store';
import { LegalLine, linkClass } from './step-parts';
import { CodeStep } from './code-step';
import { digitsOf, PhoneInput } from './phone-input';
import { useSignedIn } from './use-signed-in';

type Dict = Dictionary['auth'];

/** What the shopper typed into the sign-up step; the phone as digits. */
export type SignUpValues = { name: string; phone: string; password: string };

/** A refused sign-up: "phone already registered" and the send lock keep the button off until the phone changes. */
type Refusal = { kind: 'registered' } | { kind: 'locked'; message: string } | { kind: 'failed'; message: string };

function refusalOf(error: ApiError, locale: Locale, dict: Dict): Refusal {
  if (error.code === 'phone_registered') return { kind: 'registered' };
  if (error.code === 'rate_limited' && error.lockedUntil) {
    return { kind: 'locked', message: fill(dict.code.locked, { time: formatTime(error.lockedUntil, locale) }) };
  }
  return { kind: 'failed', message: dict.signUp.failed };
}

const ERROR_ID = 'sign-up-error';

/**
 * @summary The pop-up's sign-up form, rendered by `SignUpFlow`; to send a shopper to sign up, call `openAuth('sign-up')` instead of rendering it.
 *
 * "Đăng ký" (frames 1219:27039 desktop, 1430:29144 mobile): name and phone side by side on
 * desktop, one column on mobile, and the password with its eye and the rule. "Đăng ký" is off
 * until all three are valid. A phone that already has an account gets its line under the phone,
 * drawn on mobile only and used on both widths, with a link to sign in with that phone.
 */
export function SignUpStep({
  locale,
  dict,
  values,
  onValuesChange,
  onCodeSent,
  refusal: initialRefusal,
}: {
  locale: Locale;
  dict: Dict;
  /** The fields, held by the flow so they outlive a trip to the code step and back. */
  values: SignUpValues;
  onValuesChange: (values: SignUpValues) => void;
  /** Called with the first code once the registration is taken. */
  onCodeSent: (challenge: OtpChallenge) => void;
  /** The red line the step starts with. The stories feed a mock API answer here: the project has no network mock. */
  refusal?: ApiError;
}) {
  const go = useAuthStore((s) => s.go);
  const [refusal, setRefusal] = useState(() => (initialRefusal ? refusalOf(initialRefusal, locale, dict) : null));
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  const valid = values.name.trim() !== '' && isPhone(values.phone) && passwordSchema.safeParse(values.password).success;
  const ready = valid && (!refusal || refusal.kind === 'failed') && !busy;
  const toSignIn = () => go('sign-in', { phone: values.phone || undefined });

  /** Editing the phone clears any line; the other fields clear only a plain failure, since the other two are about the phone. */
  function edit(change: Partial<SignUpValues>) {
    onValuesChange({ ...values, ...change });
    if ('phone' in change || refusal?.kind === 'failed') setRefusal(null);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    const result = await apiRequest<OtpChallenge>('/api/auth/register', { method: 'POST', body: values });
    inFlight.current = false;
    setBusy(false);
    if (result.ok) onCodeSent(result.data);
    else setRefusal(refusalOf(result.error, locale, dict));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 lg:gap-6">
      <DialogHeader>
        <DialogTitle className="text-title-24 text-neutral-1 lg:text-title-48">{dict.signUp.title}</DialogTitle>
        <DialogDescription>{dict.signUp.subtitle}</DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-4 lg:gap-5">
        <FieldGroup>
          <div className="grid items-start gap-5 lg:grid-cols-2 lg:gap-4">
            <Field>
              <FieldLabel htmlFor="sign-up-name">{dict.name}</FieldLabel>
              <Input
                id="sign-up-name"
                autoComplete="name"
                placeholder={dict.signUp.namePlaceholder}
                value={values.name}
                onChange={(event) => edit({ name: event.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="sign-up-phone">{dict.phone}</FieldLabel>
              <PhoneInput
                id="sign-up-phone"
                placeholder={dict.phonePlaceholder}
                value={values.phone}
                onValueChange={(phone) => edit({ phone })}
                aria-invalid={refusal?.kind === 'registered' || undefined}
                // A plain failure is not about the phone, so only the phone's own refusals describe it.
                aria-describedby={refusal && refusal.kind !== 'failed' ? ERROR_ID : undefined}
              />
              {/* The kit FieldError's look, as a live region in the page before its text arrives; hidden while empty. */}
              <p id={ERROR_ID} role="alert" className="text-body-12 text-red-2 empty:hidden lg:text-body-14">
                {refusal?.kind === 'registered' ? (
                  <>
                    {dict.signUp.phoneRegistered.before}
                    <button type="button" onClick={toSignIn} className="underline">
                      {dict.signUp.phoneRegistered.link}
                    </button>
                    {dict.signUp.phoneRegistered.after}
                  </>
                ) : (
                  refusal?.message
                )}
              </p>
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="sign-up-password">{dict.password}</FieldLabel>
            <PasswordInput
              id="sign-up-password"
              autoComplete="new-password"
              placeholder={dict.signUp.passwordPlaceholder}
              showLabel={dict.showPassword}
              hideLabel={dict.hidePassword}
              value={values.password}
              onChange={(event) => edit({ password: event.target.value })}
              aria-describedby="sign-up-password-rule"
            />
            <FieldDescription id="sign-up-password-rule">{fill(dict.signUp.passwordRule, { count: PASSWORD_MIN })}</FieldDescription>
          </Field>
          <Button type="submit" size="lg" disabled={!ready} className="w-full">
            {dict.signUp.submit}
          </Button>
        </FieldGroup>

        <p className="flex items-center justify-center gap-1 text-body-14 text-neutral-2 lg:gap-2 lg:text-body-16">
          {/* Each width's frame writes its own words here (designer gap 3, built as written). */}
          <span className="lg:hidden">{dict.signUp.footer.mobile}</span>
          <span className="hidden lg:inline">{dict.signUp.footer.desktop}</span>
          <button type="button" onClick={toSignIn} className={linkClass}>
            {dict.signUp.signIn}
          </button>
        </p>

        <LegalLine locale={locale} dict={dict} before={dict.signUp.legalBefore} />
      </div>
    </form>
  );
}

/**
 * @summary Sign-up from form to signed in: the sign-up step, then the shared code step; `AuthPopup` renders it for `sign-up` and for a code step sign-up opened.
 *
 * Holds the typed fields, so "Đổi số điện thoại" comes back to them as they were, and the first
 * code. A resend registers again with the same fields, so the new code carries the registration.
 * A verified code ends as a successful sign-in does. No account exists before that (ADR-0021).
 */
export function SignUpFlow({ locale, dict, phone = '' }: { locale: Locale; dict: Dict; /** Pre-fills the phone field. */ phone?: string }) {
  const { step, go } = useAuthStore();
  const signedIn = useSignedIn();
  const [values, setValues] = useState<SignUpValues>(() => ({ name: '', phone: digitsOf(phone), password: '' }));
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);

  if (step === 'otp' && challenge) {
    return (
      <CodeStep
        locale={locale}
        dict={dict}
        phone={values.phone}
        purpose="signup"
        challenge={challenge}
        send={(channel: OtpChannel) => apiRequest<OtpChallenge>('/api/auth/register', { method: 'POST', body: { ...values, channel } })}
        onVerified={(result) => {
          // A sign-up code answers with a session (ADR-0021); a reset token here would be the backend's mistake.
          if (result.kind !== 'session') return false;
          signedIn(result.user, dict.signedIn);
        }}
      />
    );
  }
  return (
    <SignUpStep
      locale={locale}
      dict={dict}
      values={values}
      onValuesChange={setValues}
      onCodeSent={(next) => {
        setChallenge(next);
        go('otp', { phone: values.phone });
      }}
    />
  );
}
