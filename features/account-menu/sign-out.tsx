'use client';
import { useRef, useState, type MouseEvent, type RefObject } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut01 } from '@untitledui/icons';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { FieldError } from '@/components/ui/field';
import { apiRequest } from '@/lib/api/client';
import { homePath, type Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import { showToast } from '@/features/toast/toast-store';
import { useOnce } from '@/features/auth/use-once';

export type SignOutDict = Dictionary['accountMenu']['signOut'];

/** The pages a signed-out shopper can no longer see, so signing out there goes Home (spec #343). */
const MEMBER_SECTIONS = ['account', 'checkout'] as const;

const onMemberPage = (pathname: string, locale: Locale) =>
  MEMBER_SECTIONS.some((section) => pathname === `/${locale}/${section}` || pathname.startsWith(`/${locale}/${section}/`));

/**
 * @summary The one sign-out: `ask` is the control's `onClick` and opens the confirm, which signs out on "Đăng xuất"; render `dialog` beside that control.
 *
 * Used by every sign-out control (the Account Menu, the account sidebar, the account info page
 * and checkout), so each ends the same way. Confirming ends the session, clears the session
 * store and the cart's picked voucher (the lines stay), shows "Đăng xuất thành công", and goes
 * Home from an account page or checkout, else stays and refreshes. Router moves only, so the
 * toast survives them. A failed request leaves the shopper signed in, with a red line in the confirm
 * so they can try again.
 *
 * @param dict The confirm's copy and its two toasts: `dict.accountMenu.signOut`.
 * @param closeLabel The confirm's X, which shows only an icon: `dict.common.close`.
 */
export function useSignOut(locale: Locale, dict: SignOutDict, closeLabel: string) {
  const router = useRouter();
  const pathname = usePathname();
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const { busy, once } = useOnce();
  // Safari does not focus a tapped button, so the confirm is told where focus goes back to.
  const opener = useRef<HTMLElement>(null);

  async function signOut() {
    const result = await once(() => apiRequest('/api/auth/logout', { method: 'POST' }));
    if (!result) return;
    // Said inside the confirm, where the shopper is looking, not in a toast.
    setFailed(!result.ok);
    if (!result.ok) return;
    setAsking(false);
    useSessionStore.getState().clear();
    useCartStore.getState().setVoucherCode(undefined);
    showToast('success', dict.done);
    if (onMemberPage(pathname, locale)) router.push(homePath(locale));
    router.refresh();
  }

  return {
    ask: (event: MouseEvent<HTMLElement>) => { opener.current = event.currentTarget; setFailed(false); setAsking(true); },
    dialog: <SignOutConfirm open={asking} onClose={() => setAsking(false)} onConfirm={signOut} busy={busy} failed={failed} dict={dict} closeLabel={closeLabel} finalFocus={opener} />,
  };
}

/**
 * @summary The sign-out confirm as frames `1301:33217` and `1357:27663` draw it; reach it through `useSignOut`, which owns when it opens and what confirming does.
 *
 * The kit alert dialog at 480px on desktop and the kit's 343px on mobile. "Bỏ qua", X and Esc (at any
 * width) close it; the backdrop does not, as the rule note `1301:33634` lists only those three.
 */
function SignOutConfirm({ open, onClose, onConfirm, busy, failed, dict, closeLabel, finalFocus }: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  /** The sign-out request is in flight: "Đăng xuất" is off until it answers. */
  busy: boolean;
  /** The last sign-out request failed: the red line says so (no frame draws it). */
  failed: boolean;
  dict: SignOutDict;
  closeLabel: string;
  /** The control that asked. */
  finalFocus: RefObject<HTMLElement | null>;
}) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <AlertDialogContent closeLabel={closeLabel} finalFocus={finalFocus} className="lg:max-w-[480px]">
        <span className="flex size-16 items-center justify-center rounded-full bg-red-1">
          <LogOut01 aria-hidden className="size-7 text-red-2" />
        </span>
        <AlertDialogTitle>{dict.title}</AlertDialogTitle>
        <AlertDialogDescription>{dict.body}</AlertDialogDescription>
        <FieldError live>{failed ? dict.failed : null}</FieldError>
        <div className="flex gap-3">
          <Button variant="outline" tone="gold" size="lg" className="flex-1" onClick={onClose}>{dict.cancel}</Button>
          <Button variant="solid" tone="red" size="lg" className="flex-1" disabled={busy} onClick={onConfirm}>{dict.confirm}</Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
