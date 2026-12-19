'use client';
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { LG_UP } from '@/lib/utils/breakpoints';
import { showToast } from '@/features/toast/toast-store';
import { CLOSING_FAILS, useAuthStore } from './auth-store';
import { SignInStep } from './sign-in-step';
import { SignUpFlow } from './sign-up-step';
import { ForgotPasswordFlow } from './forgot-password-step';

type Props = {
  dict: Dictionary['auth'];
  /** The X's accessible name: it shows only an icon. */
  closeLabel: string;
};

/**
 * @summary The sign-in pop-up's container with its close rules; to show the pop-up, mount `AuthPopup` and call `openAuth`.
 *
 * The pop-up's container (spec #343, ADR 0030), open while the store says so. The kit Dialog
 * gives it 343px with 24px padding on mobile and 560px with 40px on desktop; it grows with its
 * step up to 90% of the screen, then the step scrolls under the fixed X. It closes by X, or Esc
 * on desktop only, never by the backdrop; closing before the account exists shows the red toast,
 * and goes to the opening's `leaveTo` when it has one.
 */
export function AuthPopupFrame({ dict, closeLabel, children }: Props & { children: React.ReactNode }) {
  const { isOpen, step, leaveTo, close } = useAuthStore();
  const router = useRouter();
  const popupRef = useRef<HTMLDivElement>(null);

  // A move to another step inside the open pop-up hands focus to its first field, as opening does.
  useEffect(() => {
    popupRef.current?.querySelector('input')?.focus();
  }, [step]);

  function onOpenChange(open: boolean, { reason }: { reason: string }) {
    if (open) return;
    if (reason !== 'close-press' && !(reason === 'escape-key' && window.matchMedia(LG_UP).matches)) return;
    close();
    if (!CLOSING_FAILS[step]) return;
    showToast('error', dict.signInFailed);
    // A router move, so the toast survives it (#344).
    if (leaveTo) router.push(leaveTo);
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        ref={popupRef}
        closeLabel={closeLabel}
        // The step's first field takes focus with its keypad, even when the pop-up was opened by touch.
        initialFocus={() => popupRef.current?.querySelector('input') ?? true}
        className="flex max-h-[90dvh] flex-col p-0 lg:p-0"
      >
        <div className="min-h-0 overflow-y-auto p-6 lg:p-10">{children}</div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * @summary The one sign-in pop-up, already mounted in the locale layout; open it with `openAuth(step, { phone, next })`, never mount a second.
 *
 * The one sign-in pop-up, mounted once in the locale layout, outside the shell's "not on Home"
 * check: the container with the step the store names. Each opening mounts the step afresh, so
 * nothing typed survives a close.
 */
export function AuthPopup({ locale, ...props }: Props & { locale: Locale }) {
  const { step, from, phone, openingId } = useAuthStore();
  // The code step belongs to the flow that moved there.
  const flow = step === 'otp' ? from : step;
  return (
    <AuthPopupFrame {...props}>
      {/* The other steps join with their tickets (#352). */}
      {flow === 'sign-in' ? <SignInStep key={openingId} locale={locale} dict={props.dict} phone={phone} /> : null}
      {flow === 'sign-up' ? <SignUpFlow key={openingId} locale={locale} dict={props.dict} phone={phone} /> : null}
      {/* New password is the end of forgot password, so the same flow stays mounted through it. */}
      {flow === 'forgot-password' || flow === 'new-password' ? (
        <ForgotPasswordFlow key={openingId} locale={locale} dict={props.dict} phone={phone} />
      ) : null}
    </AuthPopupFrame>
  );
}
