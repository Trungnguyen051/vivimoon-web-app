'use client';
import { useEffect, useRef, useState } from 'react';
import { AlertCircle } from '@untitledui/icons';
import {
  OTP_LENGTH, type OtpChallenge, type OtpChannel, type OtpPurpose, type OtpVerifyResult,
} from '@/lib/api/schemas/auth';
import type { ApiError } from '@/lib/api/schemas/common';
import { apiRequest, type ApiResult } from '@/lib/api/client';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { cn } from '@/lib/utils/cn';
import { formatPhone, formatTime } from '@/lib/utils/format';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { OtpBox } from '@/components/ui/otp-box';
import { useAuthStore } from './auth-store';
import { linkClass } from './step-parts';

type Dict = Dictionary['auth'];

/** The countdown before a new code can be asked for (spec #343, "Code step"). */
export const RESEND_AFTER_S = 60;

const EMPTY = Array<string>(OTP_LENGTH).fill('');
const ERROR_ID = 'code-error';

/** The red line, from the error's code: a wrong code with the tries left, a send lock with its time, or `otherwise` (a failed send or a failed check). */
function refusalLine(error: ApiError, locale: Locale, dict: Dict['code'], otherwise: string): string {
  if (error.code === 'wrong_code' && error.triesLeft !== undefined) return fillCount(dict.wrongCode, error.triesLeft, locale);
  if (error.code === 'rate_limited' && error.lockedUntil) return fill(dict.locked, { time: formatTime(error.lockedUntil, locale) });
  return otherwise;
}

/** Asks for a new code the plain way: the phone, the purpose and the channel. */
const requestCode = (phone: string, purpose: OtpPurpose) => (channel: OtpChannel) =>
  apiRequest<OtpChallenge>('/api/auth/otp/request', { method: 'POST', body: { identifier: phone, purpose, channel } });

/**
 * @summary The pop-up's shared code step, for any flow that proves a phone; the step that sends the first code renders it and moves there with `go('otp')`.
 *
 * "Xác thực số điện thoại" (frames 1219:29094 desktop, 1430:29308 mobile): names the channel the
 * API reported and the phone, six boxes with the first focused, "Xác nhận" off until six digits.
 * A 60 second countdown, then "Gửi lại mã" (same channel) or "Nhận mã qua SMS"; each restarts it.
 * A wrong code shows the tries left and does not bring the resend row forward (designer gap 8).
 * "Đổi số điện thoại" returns to the step that opened it. It knows nothing of the flow it
 * serves: what a verified result means is `onVerified`'s.
 */
export function CodeStep({
  locale,
  dict,
  phone,
  purpose,
  challenge: firstChallenge,
  send = requestCode(phone, purpose),
  onVerified,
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
  /** The digits the boxes start with. The stories feed mock data here: the project has no network mock. */
  code?: string;
  /** An API refusal the red line starts with, as a story's mock answer. */
  refusal?: ApiError;
  /** Where the countdown starts, in seconds; 0 starts on the resend row. For the stories. */
  secondsLeft?: number;
}) {
  const back = useAuthStore((s) => s.back);
  const [challenge, setChallenge] = useState(firstChallenge);
  const [digits, setDigits] = useState(() => EMPTY.map((_, i) => code[i] ?? ''));
  const [secondsLeft, setSecondsLeft] = useState(startAt);
  const [error, setError] = useState(() => (refusal ? refusalLine(refusal, locale, dict.code, dict.code.failed) : null));
  const [busy, setBusy] = useState(false);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  // A ref flips synchronously, so a double press cannot send twice before `busy` re-renders.
  const inFlight = useRef(false);

  // Restarts with each new code.
  useEffect(() => {
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [challenge.otpId]);

  const value = digits.join('');
  const ready = value.length === OTP_LENGTH && !busy;

  function fillFrom(at: number, chars: string) {
    const next = [...digits];
    for (let i = 0; i < chars.length && at + i < OTP_LENGTH; i++) next[at + i] = chars[i];
    setDigits(next);
    setError(null);
    boxes.current[Math.min(at + chars.length, OTP_LENGTH - 1)]?.focus();
  }

  /** One request at a time, verify or resend; a refusal fills the red line, `failed` when its code has no line of its own. */
  async function once<T>(request: () => Promise<ApiResult<T>>, failed: string, done: (data: T) => void) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    const result = await request();
    inFlight.current = false;
    setBusy(false);
    if (result.ok) done(result.data);
    else setError(refusalLine(result.error, locale, dict.code, failed));
  }

  function resend(channel: OtpChannel) {
    return once(() => send(channel), dict.code.sendFailed, (next) => {
      setChallenge(next);
      setDigits(EMPTY);
      setError(null);
      setSecondsLeft(RESEND_AFTER_S);
      boxes.current[0]?.focus();
    });
  }

  function verify(event: React.FormEvent) {
    event.preventDefault();
    if (!ready) return;
    return once(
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
        <button type="button" onClick={back} className={cn(linkClass, 'self-start')}>
          {dict.code.changePhone}
        </button>
      </DialogHeader>

      {challenge.devCode ? (
        // Mock mode only: the route drops the code everywhere else.
        <Alert role="note">
          <AlertDescription>{fill(dict.code.devCode, { code: challenge.devCode })}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-4">
        <div role="group" aria-label={dict.otpCode} className="flex justify-between lg:justify-start lg:gap-3">
          {digits.map((digit, i) => (
            <OtpBox
              key={i}
              ref={(el) => {
                boxes.current[i] = el;
              }}
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              aria-label={fill(dict.otpDigit, { n: i + 1 })}
              aria-describedby={error ? ERROR_ID : undefined}
              className="h-13 w-11 lg:h-16 lg:w-14"
              value={digit}
              onChange={(event) => {
                const typed = event.target.value.replace(/\D/g, '').slice(-1);
                if (typed) fillFrom(i, typed);
                else {
                  setDigits(digits.map((d, j) => (j === i ? '' : d)));
                  setError(null);
                }
              }}
              onKeyDown={(event) => {
                if (event.key === 'Backspace' && !digit && i > 0) boxes.current[i - 1]?.focus();
              }}
              onPaste={(event) => {
                event.preventDefault();
                fillFrom(0, event.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH));
              }}
            />
          ))}
        </div>

        {/* A live region in the page before its text arrives; hidden while empty, so no room is kept for it. */}
        <div id={ERROR_ID} role="alert" className="flex items-center gap-2 text-body-14 text-red-2 empty:hidden">
          {error ? (
            <>
              <AlertCircle aria-hidden className="size-6 shrink-0 lg:size-5" />
              <span>{error}</span>
            </>
          ) : null}
        </div>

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
