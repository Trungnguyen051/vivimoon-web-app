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
import { CompleteProfileStep } from './complete-profile-step';
import { WelcomeStep, type WelcomeDict } from './welcome-step';
import { useLeave } from './use-signed-in';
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
 * and after it, the page refreshes (or goes to `next`) with no toast. An opening with `leaveTo`
 * goes there on a failing close.
 */
export function AuthPopupFrame({ dict, closeLabel, children }: Props & { children: React.ReactNode }) {
  const { isOpen, step, leaveTo, close } = useAuthStore();
  const leave = useLeave();
  const router = useRouter();
  const popupRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef<HTMLDivElement>(null);

  // A move to another step inside the open pop-up hands focus to its first field, as opening does;
  // a step with no field (welcome) gives it to its first control, so focus never drops out of the pop-up.
  useEffect(() => {
    const box = stepRef.current;
    (box?.querySelector('input') ?? box?.querySelector<HTMLElement>('button, a[href]'))?.focus();
  }, [step]);

  function onOpenChange(open: boolean, { reason }: { reason: string }) {
    if (open) return;
    if (reason !== 'close-press' && !(reason === 'escape-key' && window.matchMedia(LG_UP).matches)) return;
    if (CLOSING_FAILS[step]) {
      showToast('error', dict.signInFailed);
      close();
      // A router move, so the toast survives it (#344).
      if (leaveTo) router.push(leaveTo);
      // The account exists: closing quietly at complete profile, and as "Mua sắm ngay" at welcome.
    } else leave();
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
        <div ref={stepRef} className="min-h-0 overflow-y-auto p-6 lg:p-10">{children}</div>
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
export function AuthPopup({ locale, shared, ...props }: Props & {
  locale: Locale;
  /** The words the welcome step borrows from outside `auth`: tier names, the tier-up toast, the voucher ticket. */
  shared: WelcomeDict;
}) {
  const { step, from, phone, openingId } = useAuthStore();
  // The code step belongs to the flow that moved there.
  const flow = step === 'otp' ? from : step;
  return (
    <AuthPopupFrame {...props}>
      {flow === 'sign-in' ? <SignInStep key={openingId} locale={locale} dict={props.dict} phone={phone} /> : null}
      {flow === 'sign-up' ? <SignUpFlow key={openingId} locale={locale} dict={props.dict} phone={phone} /> : null}
      {/* New password is the end of forgot password, so the same flow stays mounted through it. */}
      {flow === 'forgot-password' || flow === 'new-password' ? (
        <ForgotPasswordFlow key={openingId} locale={locale} dict={props.dict} phone={phone} />
      ) : null}
      {step === 'complete-profile' ? <CompleteProfileStep key={openingId} dict={props.dict} /> : null}
      {step === 'welcome' ? <WelcomeStep key={openingId} locale={locale} dict={props.dict} shared={shared} /> : null}
    </AuthPopupFrame>
  );
}
