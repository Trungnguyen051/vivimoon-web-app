'use client';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { PasswordInput } from '@/components/ui/password-input';
import { apiRequest } from '@/lib/api/client';
import { passwordSchema, PASSWORD_MIN, type User } from '@/lib/api/schemas/auth';
import type { Locale } from '@/lib/i18n/config';
import { fillCount } from '@/lib/i18n/fill';
import { openAuth } from '@/features/auth/auth-store';
import { linkClass, lockedLine } from '@/features/auth/step-parts';
import { useOnce } from '@/features/auth/use-once';
import { useSessionStore } from '@/features/session/session-store';
import { showToast } from '@/features/toast/toast-store';
import type { ChangePasswordDict } from './change-password-dict';

/** Which line is red, and under which field: the API's refusals of a change. */
type Refusal = { field: 'current' | 'next' | 'form'; message: string; /** The change is locked: typing does not clear it. */ locked?: boolean };

/**
 * @summary The one change-password pop-up: `open()` shows it, and `dialog` is rendered beside the control that calls `open`.
 *
 * Used by the Account Menu's row and the account sidebar's, as `useSignOut` is. "Quên mật khẩu?"
 * closes it and opens the sign-in pop-up at its forgot-password step; `onLeave` tells the caller
 * (the menu closes itself, so two modal layers never fight for focus).
 *
 * @param dict The pop-up's copy: `changePasswordDict(dict)`.
 * @param closeLabel The X, which shows only an icon: `dict.common.close`.
 */
export function useChangePassword(locale: Locale, dict: ChangePasswordDict, closeLabel: string, onLeave?: () => void) {
  const [opened, setOpened] = useState(false);
  return {
    open: () => setOpened(true),
    dialog: (
      <ChangePasswordDialog
        open={opened}
        onClose={() => setOpened(false)}
        onForgot={() => {
          setOpened(false);
          onLeave?.();
          openAuth('forgot-password', { phone: useSessionStore.getState().user?.phone });
        }}
        locale={locale}
        dict={dict}
        closeLabel={closeLabel}
      />
    ),
  };
}

/**
 * The pop-up as frames `1294:27665` and `1352:25462` draw it: the kit Dialog, 560px on desktop and
 * the kit's 343px on mobile, centred. X and Esc close it; the backdrop does not, and no "Huỷ"
 * is drawn. Reach it through `useChangePassword`.
 */
function ChangePasswordDialog({ open, onClose, onForgot, locale, dict, closeLabel }: {
  open: boolean;
  onClose: () => void;
  onForgot: () => void;
  locale: Locale;
  dict: ChangePasswordDict;
  closeLabel: string;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next, { reason }) => {
        if (!next && (reason === 'close-press' || reason === 'escape-key')) onClose();
      }}
    >
      <DialogContent closeLabel={closeLabel}>
        {/* Mounted with the pop-up, so every opening starts with empty fields. */}
        <ChangePasswordForm onDone={onClose} onForgot={onForgot} locale={locale} dict={dict} />
      </DialogContent>
    </Dialog>
  );
}

// The frames set the label at 12/16 and 14/20 and the helper 8px under the field; the kit's `leading-snug` and the pull-up under a helper followed by an error line would each move them.
const LABEL = 'leading-4 lg:leading-5';
const HELPER = 'nth-last-2:mt-0';
const CURRENT_ERROR_ID = 'change-password-current-error';
const NEXT_ERROR_ID = 'change-password-next-error';
const MISMATCH_ID = 'change-password-mismatch';

function ChangePasswordForm({ onDone, onForgot, locale, dict }: { onDone: () => void; onForgot: () => void; locale: Locale; dict: ChangePasswordDict }) {
  // `undefined` until the account read answers: whether there is a current password to ask for is the read's.
  const [hasPassword, setHasPassword] = useState<boolean>();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');
  // The mismatch is judged when the repeat loses focus or on sending, not on every key (as the forgot-password step does).
  const [judged, setJudged] = useState(false);
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const { busy, once } = useOnce();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let live = true;
    // A failed read asks for the current password: the API refuses a missing one, and the form must not block on a read.
    apiRequest<User>('/api/account').then((result) => live && setHasPassword(result.ok ? result.data.hasPassword !== false : true));
    return () => { live = false; };
  }, []);

  // The fields appear after the read, so focus goes to the first once they are there.
  useEffect(() => {
    if (hasPassword !== undefined) formRef.current?.querySelector('input')?.focus();
  }, [hasPassword]);

  const asksCurrent = hasPassword !== false;
  const mismatch = judged && repeat !== next;
  const locked = Boolean(refusal?.locked);
  const ready = hasPassword !== undefined && (!asksCurrent || current !== '') && repeat !== '' && passwordSchema.safeParse(next).success && !locked && refusal?.field !== 'next' && !busy;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready) return;
    if (repeat !== next) {
      setJudged(true);
      return;
    }
    const result = await once(() =>
      apiRequest<User>('/api/account', { method: 'PATCH', body: { password: next, ...(asksCurrent ? { currentPassword: current } : {}) } }),
    );
    if (!result) return;
    if (result.ok) {
      onDone();
      showToast('success', dict.done);
      return;
    }
    const { error } = result;
    if (error.code === 'wrong_credentials') setRefusal({ field: 'current', message: dict.wrong });
    else if (error.code === 'rate_limited') setRefusal({ field: 'current', message: lockedLine(error, locale, dict.locked) ?? dict.failed, locked: true });
    else if (error.code === 'same_password') setRefusal({ field: 'next', message: dict.samePassword });
    else setRefusal({ field: 'form', message: dict.failed });
  }

  const helper = fillCount(dict.helper, PASSWORD_MIN, locale);
  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="contents">
      <DialogHeader className="gap-3 lg:gap-6">
        <DialogTitle className="text-title-24 text-neutral-1 lg:text-title-32">{dict.title}</DialogTitle>
        <DialogDescription>{fillCount(dict.intro, PASSWORD_MIN, locale)}</DialogDescription>
      </DialogHeader>

      {hasPassword === undefined ? (
        // The read is quick; the pop-up keeps its size meanwhile, so nothing jumps.
        <div aria-busy className="h-[270px] lg:h-[324px]" />
      ) : (
        <FieldGroup>
          {asksCurrent ? (
            <Field>
              <FieldLabel htmlFor="change-password-current" className={LABEL}>{dict.current}</FieldLabel>
              <PasswordInput
                id="change-password-current"
                autoComplete="current-password"
                showLabel={dict.showPassword}
                hideLabel={dict.hidePassword}
                value={current}
                onChange={(event) => {
                  setCurrent(event.target.value);
                  // A lock outlasts typing; a wrong password does not.
                  if (!locked) setRefusal(null);
                }}
                aria-invalid={refusal?.field === 'current' || undefined}
                aria-describedby={refusal?.field === 'current' ? CURRENT_ERROR_ID : undefined}
              />
              <FieldError live id={CURRENT_ERROR_ID}>{refusal?.field === 'current' ? refusal.message : null}</FieldError>
            </Field>
          ) : null}
          <Field>
            <FieldLabel htmlFor="change-password-next" className={LABEL}>{dict.next}</FieldLabel>
            <PasswordInput
              id="change-password-next"
              autoComplete="new-password"
              showLabel={dict.showPassword}
              hideLabel={dict.hidePassword}
              value={next}
              onChange={(event) => {
                setNext(event.target.value);
                if (refusal?.field === 'next') setRefusal(null);
              }}
              aria-invalid={refusal?.field === 'next' || undefined}
              aria-describedby={refusal?.field === 'next' ? `change-password-next-rule ${NEXT_ERROR_ID}` : 'change-password-next-rule'}
            />
            <FieldDescription className={HELPER} id="change-password-next-rule">{helper}</FieldDescription>
            <FieldError live id={NEXT_ERROR_ID}>{refusal?.field === 'next' ? refusal.message : null}</FieldError>
          </Field>
          <Field>
            <FieldLabel htmlFor="change-password-repeat" className={LABEL}>{dict.repeat}</FieldLabel>
            <PasswordInput
              id="change-password-repeat"
              autoComplete="new-password"
              showLabel={dict.showPassword}
              hideLabel={dict.hidePassword}
              value={repeat}
              onChange={(event) => {
                setRepeat(event.target.value);
                setJudged(false);
              }}
              onBlur={() => setJudged(repeat !== '')}
              aria-invalid={mismatch || undefined}
              aria-describedby={mismatch ? `change-password-repeat-rule ${MISMATCH_ID}` : 'change-password-repeat-rule'}
            />
            <FieldDescription className={HELPER} id="change-password-repeat-rule">{helper}</FieldDescription>
            <FieldError live id={MISMATCH_ID}>{mismatch ? dict.mismatch : null}</FieldError>
          </Field>
        </FieldGroup>
      )}

      <button type="button" onClick={onForgot} className={`${linkClass} justify-self-end`}>{dict.forgotPassword}</button>
      <FieldError live>{refusal?.field === 'form' ? refusal.message : null}</FieldError>
      <Button type="submit" size="lg" disabled={!ready} className="w-full">{dict.submit}</Button>
    </form>
  );
}
