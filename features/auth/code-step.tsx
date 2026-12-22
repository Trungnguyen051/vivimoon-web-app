'use client';
import { useEffect, useRef, useState } from 'react';
import { AlertCircle } from '@untitledui/icons';
import { REGEXP_ONLY_DIGITS } from 'input-otp';
import {
  OTP_LENGTH, type OtpChallenge, type OtpChannel, type OtpPurpose, type OtpVerifyResult,
} from '@/lib/api/schemas/auth';
import type { ApiError } from '@/lib/api/schemas/common';
import { apiRequest, type ApiResult } from '@/lib/api/client';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { cn } from '@/lib/utils/cn';
import { formatPhone } from '@/lib/utils/format';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { InputOTP, InputOTPSlot } from '@/components/ui/input-otp';
import { linkClass, lockedLine } from './step-parts';
import { useOnce } from './use-once';

type Dict = Dictionary['auth'];

/** The countdown before a new code can be asked for (spec #343, "Code step"). */
const RESEND_AFTER_S = 60;

const ERROR_ID = 'code-error';

/** A pasted text's digits: a message may write the code with spaces or dashes. */
const digitsOf = (text: string) => text.replace(/\D/g, '');

/** The red line, from the error's code: a wrong code with the tries left, a send lock with its time, or `otherwise` (a failed send or a failed check). */
function refusalLine(error: ApiError, locale: Locale, dict: Dict['code'], otherwise: string): string {
  if (error.code === 'wrong_code' && error.triesLeft !== undefined) return fillCount(dict.wrongCode, error.triesLeft, locale);
  return lockedLine(error, locale, dict.locked) ?? otherwise;
}

/** Asks for a code the plain way: the phone, the purpose and the channel (unasked, the backend sends by Zalo). */
export const requestCode = (phone: string, purpose: OtpPurpose) => (channel?: OtpChannel) =>
  apiRequest<OtpChallenge>('/api/auth/otp/request', { method: 'POST', body: { identifier: phone, purpose, channel } });

/**
 * @summary The pop-up's shared code step, for any flow that proves a phone; the step that sends the first code renders it and moves there with `go('otp')`.
 *
 * "Xác thực số điện thoại" (frames 1219:29094 desktop, 1430:29308 mobile): names the channel the
 * API reported and the phone, one field drawn as six boxes with the first focused, "Xác nhận" off until six digits.
 * A 60 second countdown, then "Gửi lại mã" (same channel) or "Nhận mã qua SMS"; each restarts it.
 * A wrong code shows the tries left and does not bring the resend row forward (designer gap 8).
 * It knows nothing of the flow it serves: what a verified result means is `onVerified`'s, and where
 * "Đổi số điện thoại" goes is `onChangePhone`'s.
 */
export function CodeStep({
  locale,
  dict,
  phone,
  purpose,
  challenge: firstChallenge,
  send = requestCode(phone, purpose),
  onVerified,
  onChangePhone,
  code = '',
  refusal,
  secondsLeft: startAt = RESEND_AFTER_S,
}: {
  locale: Locale;
  dict: Dict;
  /** The phone the code went to, as digits. */
  phone: string;
  purpose: OtpPurpose;
  /** The code the opening step asked for. */
  challenge: OtpChallenge;
  /** Asks for a new code on a channel. By default a plain code request for `phone` and `purpose`; a flow whose code carries more (sign-up's carries the registration) passes its own. */
  send?: (channel: OtpChannel) => Promise<ApiResult<OtpChallenge>>;
  /** What a verified code does: the flow's ending. Returning `false` says the answer was not one the flow can end with, and the step shows its failure line. */
  onVerified: (result: OtpVerifyResult) => void | false;
  /** "Đổi số điện thoại": the sign-in pop-up goes back a step, the Loyalty Lookup closes its pop-up. Without it the link is not drawn. */
  onChangePhone?: () => void;
  /** The digits the boxes start with. The stories feed mock data here: the project has no network mock. */
  code?: string;
  /** An API refusal the red line starts with, as a story's mock answer. */
  refusal?: ApiError;
  /** Where the countdown starts, in seconds; 0 starts on the resend row. For the stories. */
  secondsLeft?: number;
}) {
  const [challenge, setChallenge] = useState(firstChallenge);
  const [value, setValue] = useState(code);
  const [secondsLeft, setSecondsLeft] = useState(startAt);
  const [error, setError] = useState(() => (refusal ? refusalLine(refusal, locale, dict.code, dict.code.failed) : null));
  const { busy, once } = useOnce();
  const field = useRef<HTMLInputElement>(null);

  // Restarts with each new code.
  useEffect(() => {
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [challenge.otpId]);

  const ready = value.length === OTP_LENGTH && !busy;

  /** One request at a time, verify or resend; a refusal fills the red line, `failed` when its code has no line of its own. */
  async function run<T>(request: () => Promise<ApiResult<T>>, failed: string, done: (data: T) => void) {
    const result = await once(request);
    if (!result) return;
    if (result.ok) done(result.data);
    else setError(refusalLine(result.error, locale, dict.code, failed));
  }

  function resend(channel: OtpChannel) {
    return run(() => send(channel), dict.code.sendFailed, (next) => {
      setChallenge(next);
      setValue('');
      setError(null);
      setSecondsLeft(RESEND_AFTER_S);
      field.current?.focus();
    });
  }

  function verify(event: React.FormEvent) {
    event.preventDefault();
    if (!ready) return;
    return run(
      () => apiRequest<OtpVerifyResult>('/api/auth/otp/verify', { method: 'POST', body: { otpId: challenge.otpId, code: value } }),
      dict.code.failed,
      (result) => {
        if (onVerified(result) === false) setError(dict.code.failed);
      },
    );
  }

  return (
    <form onSubmit={verify} noValidate className="flex flex-col gap-4 lg:gap-6">
      <DialogHeader className="lg:gap-3">
        <DialogTitle className="text-title-24 text-neutral-1 lg:text-title-32">{dict.code.title}</DialogTitle>
        <DialogDescription>
          {fill(dict.code.sent, { length: OTP_LENGTH, channel: dict.code.channels[challenge.channel], phone: formatPhone(phone) })}
        </DialogDescription>
        {onChangePhone ? (
          <button type="button" onClick={onChangePhone} className={cn(linkClass, 'self-start')}>
            {dict.code.changePhone}
          </button>
        ) : null}
      </DialogHeader>

      {challenge.devCode ? (
        // Mock mode only: the route drops the code everywhere else.
        <Alert role="note">
          <AlertDescription>{fill(dict.code.devCode, { code: challenge.devCode })}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-4">
        <InputOTP
          ref={field}
          maxLength={OTP_LENGTH}
          // shortcut: autofill of "123 456" is rejected (the library cuts to 6 characters, then tests this), upgrade if a real phone fills in a space.
          pattern={REGEXP_ONLY_DIGITS}
          aria-label={dict.otpCode}
          aria-describedby={error ? ERROR_ID : undefined}
          value={value}
          onChange={(next) => {
            setValue(next);
            setError(null);
          }}
          // A whole pasted code replaces what is typed; a paste with no digit is dropped, as the library would delete the selected digit.
          onPasteCapture={(event) => {
            const pasted = digitsOf(event.clipboardData.getData('text')).length;
            if (pasted === 0) {
              event.preventDefault();
              event.stopPropagation();
            } else if (pasted >= OTP_LENGTH) event.currentTarget.select();
          }}
          pasteTransformer={digitsOf}
        >
          {Array.from({ length: OTP_LENGTH }, (_, i) => (
            <InputOTPSlot key={i} index={i} />
          ))}
        </InputOTP>

        {/* With its icon, and Body 14 at both widths, as the code step's frames draw it. */}
        <FieldError live id={ERROR_ID} className="flex items-center gap-2 text-body-14">
          {error ? (
            <>
              <AlertCircle aria-hidden className="size-6 shrink-0 lg:size-5" />
              <span>{error}</span>
            </>
          ) : null}
        </FieldError>

        {secondsLeft > 0 ? (
          <p className="text-body-14 text-neutral-3 lg:text-body-16">
            {dict.code.resendAfter}{' '}
            <span className="lg:text-neutral-1">{fillCount(dict.code.seconds, secondsLeft, locale)}</span>
          </p>
        ) : (
          <p className="flex flex-wrap items-center gap-x-1 text-body-14 text-neutral-2 lg:text-body-16 lg:text-neutral-3">
            {dict.code.notReceived}
            <button type="button" disabled={busy} onClick={() => resend(challenge.channel)} className={linkClass}>
              {dict.code.resend}
            </button>
            {dict.code.or}
            <button type="button" disabled={busy} onClick={() => resend('sms')} className={linkClass}>
              {dict.code.viaSms}
            </button>
          </p>
        )}
      </div>

      <Button type="submit" size="lg" disabled={!ready} className="w-full">
        {dict.code.submit}
      </Button>
    </form>
  );
}
