'use client';
import { useRef, useState } from 'react';
import { ChevronLeft, ShieldTick } from '@untitledui/icons';
import { isPhone, passwordSchema, PASSWORD_MIN, type OtpChallenge, type User } from '@/lib/api/schemas/auth';
import type { ApiError } from '@/lib/api/schemas/common';
import { apiRequest, type ApiResult } from '@/lib/api/client';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { cn } from '@/lib/utils/cn';
import { formatTime } from '@/lib/utils/format';
import { Button } from '@/components/ui/button';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { PasswordInput } from '@/components/ui/password-input';
import { useAuthStore } from './auth-store';
import { CodeStep } from './code-step';
import { linkClass } from './step-parts';
import { digitsOf, PhoneInput } from './phone-input';
import { useSignedIn } from './use-signed-in';

type Dict = Dictionary['auth'];

/** One request at a time: a ref flips synchronously, so a double press cannot send twice before `busy` re-renders. */
function useOnce() {
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  async function once<T>(request: () => Promise<ApiResult<T>>) {
    if (inFlight.current) return null;
    inFlight.current = true;
    setBusy(true);
    const result = await request();
    inFlight.current = false;
    setBusy(false);
    return result;
  }
  return { busy, once };
}

/** "Quay lại đăng nhập", on top of both steps as their frames draw it; it carries the phone back. */
function BackToSignIn({ dict, phone }: { dict: Dict; phone: string }) {
  const go = useAuthStore((s) => s.go);
  return (
    <button type="button" onClick={() => go('sign-in', { phone: phone || undefined })} className={cn(linkClass, 'self-start')}>
      <ChevronLeft aria-hidden />
      {dict.forgot.backToSignIn}
    </button>
  );
}

/** A refused code request: "no account" and the send lock keep the button off until the phone changes. */
type Refusal = { kind: 'no-account' | 'locked' | 'failed'; message: string };

function refusalOf(error: ApiError, locale: Locale, dict: Dict): Refusal {
  if (error.code === 'no_account') return { kind: 'no-account', message: dict.forgot.noAccount };
  if (error.code === 'rate_limited' && error.lockedUntil) {
    return { kind: 'locked', message: fill(dict.code.locked, { time: formatTime(error.lockedUntil, locale) }) };
  }
  return { kind: 'failed', message: dict.code.sendFailed };
}

const PHONE_ERROR_ID = 'forgot-password-error';

/**
 * @summary The pop-up's forgot-password step, rendered by `ForgotPasswordFlow`; to send a shopper here, call `openAuth('forgot-password')` instead of rendering it.
 *
 * "Quên mật khẩu" (frames 1219:27743 desktop, 1421:27442 mobile): the phone, carried over from
 * sign-in, and "Gửi mã OTP", off until 10 digits. A phone with no account gets its red line under
 * the field, the button off and "Đăng ký ngay" in place of the helper line (frame 1421:27768,
 * drawn on mobile only and used on both widths).
 */
export function ForgotPasswordStep({
  locale,
  dict,
  phone,
  onPhoneChange,
  onCodeSent,
  refusal: initialRefusal,
}: {
  locale: Locale;
  dict: Dict;
  /** The phone as digits, held by the flow so it outlives a trip to the code step and back. */
  phone: string;
  /** Called with the digits after every edit, for the flow to keep. */
  onPhoneChange: (phone: string) => void;
  /** Called with the code once one was sent. */
  onCodeSent: (challenge: OtpChallenge) => void;
  /** The red line the step starts with. The stories feed a mock API answer here: the project has no network mock. */
  refusal?: ApiError;
}) {
  const go = useAuthStore((s) => s.go);
  const [refusal, setRefusal] = useState(() => (initialRefusal ? refusalOf(initialRefusal, locale, dict) : null));
  const { busy, once } = useOnce();
  const ready = isPhone(phone) && (!refusal || refusal.kind === 'failed') && !busy;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready) return;
    const result = await once(() =>
      apiRequest<OtpChallenge>('/api/auth/otp/request', { method: 'POST', body: { identifier: phone, purpose: 'reset' } }),
    );
    if (!result) return;
    if (result.ok) onCodeSent(result.data);
    else setRefusal(refusalOf(result.error, locale, dict));
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 lg:gap-6">
      <DialogHeader className="gap-4">
        <BackToSignIn dict={dict} phone={phone} />
        <div className="flex flex-col gap-2">
          <DialogTitle className="text-title-24 text-neutral-1 lg:text-title-48">{dict.forgot.title}</DialogTitle>
          <DialogDescription>{dict.forgot.intro}</DialogDescription>
        </div>
      </DialogHeader>

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="forgot-password-phone">{dict.phone}</FieldLabel>
          <PhoneInput
            id="forgot-password-phone"
            placeholder={dict.phonePlaceholder}
            value={phone}
            onValueChange={(digits) => {
              onPhoneChange(digits);
              setRefusal(null);
            }}
            aria-invalid={refusal?.kind === 'no-account' || undefined}
            // A plain failure is not about the phone, so only the phone's own refusals describe it.
            aria-describedby={refusal && refusal.kind !== 'failed' ? PHONE_ERROR_ID : undefined}
          />
          {/* The kit FieldError's look, as a live region in the page before its text arrives; hidden while empty. */}
          <p id={PHONE_ERROR_ID} role="alert" className="text-body-12 text-red-2 empty:hidden lg:text-body-14">
            {refusal?.message}
          </p>
        </Field>
        <Button type="submit" size="lg" disabled={!ready} className="w-full">
          {dict.forgot.submit}
        </Button>
        {refusal?.kind === 'no-account' ? (
          <p className="flex items-center justify-center gap-1 text-body-14 text-neutral-2 lg:gap-2 lg:text-body-16">
            {dict.noAccount}
            <button type="button" onClick={() => go('sign-up', { phone })} className={linkClass}>
              {dict.signUpNow}
            </button>
          </p>
        ) : (
          <p className="flex items-center gap-2 text-body-14 text-neutral-3">
            <ShieldTick aria-hidden className="size-6 shrink-0 text-neutral-1 lg:text-neutral-3" />
            {dict.forgot.helper}
          </p>
        )}
      </FieldGroup>
    </form>
  );
}

const PASSWORD_ERROR_ID = 'new-password-error';
const MISMATCH_ID = 'new-password-mismatch';

/**
 * @summary The pop-up's new-password step, the end of forgot password, rendered by `ForgotPasswordFlow` once a reset code is verified; never open it directly.
 *
 * "Tạo mật khẩu mới" (frames 1219:28076 desktop, 1421:28417 mobile): two fields with eyes and the
 * schema's rule, "Cập nhật mật khẩu" off until the first meets it and the second matches. A
 * mismatch shows under the second field when it loses focus (frame 1421:28744, drawn on mobile
 * only and used on both widths); the API's "same as the old password" shows under the first.
 */
export function NewPasswordStep({
  dict,
  phone,
  resetToken,
  password: initialPassword = '',
  confirm: initialConfirm = '',
}: {
  dict: Dict;
  /** The phone the code went to, carried back by "Quay lại đăng nhập". */
  phone: string;
  /** What the verified code answered with; the reset spends it. */
  resetToken: string;
  /** What the first field starts with. The stories feed mock data here: the project has no network mock. */
  password?: string;
  /** What the second field starts with, as a story's mock data. */
  confirm?: string;
}) {
  const signedIn = useSignedIn();
  const [password, setPassword] = useState(initialPassword);
  const [confirm, setConfirm] = useState(initialConfirm);
  // The mismatch is judged when the second field loses focus, as the frame's note says, not on every key.
  const [judged, setJudged] = useState(false);
  const [refusal, setRefusal] = useState<{ kind: 'same-password' | 'failed'; message: string } | null>(null);
  const { busy, once } = useOnce();

  const mismatch = judged && confirm !== password;
  const samePassword = refusal?.kind === 'same-password';
  const ready = passwordSchema.safeParse(password).success && confirm === password && !samePassword && !busy;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready) return;
    const result = await once(() =>
      apiRequest<{ user: User }>('/api/auth/password/reset', { method: 'POST', body: { resetToken, newPassword: password } }),
    );
    if (!result) return;
    if (result.ok) signedIn(result.data.user, dict.reset.done);
    else if (result.error.code === 'same_password') setRefusal({ kind: 'same-password', message: dict.reset.samePassword });
    else setRefusal({ kind: 'failed', message: dict.reset.failed });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4 lg:gap-6">
      <DialogHeader className="gap-4">
        <BackToSignIn dict={dict} phone={phone} />
        <div className="flex flex-col gap-2">
          <DialogTitle className="text-title-24 text-neutral-1 lg:text-title-48">{dict.reset.title}</DialogTitle>
          <DialogDescription>{dict.reset.intro}</DialogDescription>
        </div>
      </DialogHeader>

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="new-password">{dict.reset.password}</FieldLabel>
          <PasswordInput
            id="new-password"
            autoComplete="new-password"
            placeholder={dict.reset.passwordPlaceholder}
            showLabel={dict.showPassword}
            hideLabel={dict.hidePassword}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setRefusal(null);
            }}
            aria-invalid={samePassword || undefined}
            aria-describedby={samePassword ? `new-password-rule ${PASSWORD_ERROR_ID}` : 'new-password-rule'}
          />
          <FieldDescription id="new-password-rule">{fill(dict.signUp.passwordRule, { count: PASSWORD_MIN })}</FieldDescription>
          {/* The kit FieldError's look, as a live region in the page before its text arrives; hidden while empty. */}
          <p id={PASSWORD_ERROR_ID} role="alert" className="text-body-12 text-red-2 empty:hidden lg:text-body-14">
            {refusal?.message}
          </p>
        </Field>
        <Field>
          <FieldLabel htmlFor="new-password-confirm">{dict.reset.confirm}</FieldLabel>
          <PasswordInput
            id="new-password-confirm"
            autoComplete="new-password"
            placeholder={dict.reset.confirmPlaceholder}
            showLabel={dict.showPassword}
            hideLabel={dict.hidePassword}
            value={confirm}
            onChange={(event) => {
              setConfirm(event.target.value);
              setJudged(false);
            }}
            onBlur={() => setJudged(confirm !== '')}
            aria-invalid={mismatch || undefined}
            aria-describedby={mismatch ? MISMATCH_ID : undefined}
          />
          <p id={MISMATCH_ID} role="alert" className="text-body-12 text-red-2 empty:hidden lg:text-body-14">
            {mismatch ? dict.reset.mismatch : null}
          </p>
        </Field>
        <Button type="submit" size="lg" disabled={!ready} className="w-full">
          {dict.reset.submit}
        </Button>
      </FieldGroup>
    </form>
  );
}

/**
 * @summary Forgot password from phone to signed in: the forgot-password step, the shared code step with the reset purpose, then a new password; `AuthPopup` renders it for those steps.
 *
 * Holds the phone, so "Đổi số điện thoại" comes back to it, and the code and reset token. Its
 * resend is the code step's own plain request by phone and purpose. A new password ends as a
 * sign-in does, with "Đặt lại mật khẩu thành công!".
 */
export function ForgotPasswordFlow({ locale, dict, phone: initialPhone = '' }: { locale: Locale; dict: Dict; /** Pre-fills the phone field. */ phone?: string }) {
  const { step, go } = useAuthStore();
  const [phone, setPhone] = useState(() => digitsOf(initialPhone));
  const [challenge, setChallenge] = useState<OtpChallenge | null>(null);
  const [resetToken, setResetToken] = useState<string | null>(null);

  if (step === 'new-password' && resetToken) {
    return <NewPasswordStep dict={dict} phone={phone} resetToken={resetToken} />;
  }
  if (step === 'otp' && challenge) {
    return (
      <CodeStep
        locale={locale}
        dict={dict}
        phone={phone}
        purpose="reset"
        challenge={challenge}
        onVerified={(result) => {
          // A reset code answers with a reset token; a session here would be the backend's mistake.
          if (result.kind !== 'reset') return false;
          setResetToken(result.resetToken);
          go('new-password', { phone });
        }}
      />
    );
  }
  return (
    <ForgotPasswordStep
      locale={locale}
      dict={dict}
      phone={phone}
      onPhoneChange={setPhone}
      onCodeSent={(next) => {
        setChallenge(next);
        go('otp', { phone });
      }}
    />
  );
}
