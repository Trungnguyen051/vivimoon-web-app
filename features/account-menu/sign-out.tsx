'use client';
import { useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { LogOut01 } from '@untitledui/icons';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { apiRequest } from '@/lib/api/client';
import { homePath, type Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import { showToast } from '@/features/toast/toast-store';

export type SignOutDict = Dictionary['accountMenu']['signOut'];

/** The pages a signed-out shopper can no longer see, so signing out there goes Home (spec #343). */
const MEMBER_SECTIONS = ['account', 'checkout'] as const;

const onMemberPage = (pathname: string, locale: Locale) =>
  MEMBER_SECTIONS.some((section) => pathname === `/${locale}/${section}` || pathname.startsWith(`/${locale}/${section}/`));

/**
 * @summary The one sign-out: `ask()` opens the confirm, which signs out on "Đăng xuất"; render `dialog` beside the control that calls `ask`.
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
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const inFlight = useRef(false);

  async function signOut() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    const result = await apiRequest('/api/auth/logout', { method: 'POST' });
    inFlight.current = false;
    setBusy(false);
    // Said inside the confirm: a toast would sit under the pop-up's modal layer, hidden from screen readers.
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
    ask: () => { setFailed(false); setAsking(true); },
    dialog: <SignOutConfirm open={asking} onClose={() => setAsking(false)} onConfirm={signOut} busy={busy} failed={failed} dict={dict} closeLabel={closeLabel} />,
  };
}

/**
 * @summary The sign-out confirm as frames `1301:33217` and `1357:27663` draw it; reach it through `useSignOut`, which owns when it opens and what confirming does.
 *
 * The kit Dialog at 480px on desktop and the kit's 343px on mobile. "Bỏ qua", X and Esc (at any
 * width) close it; the backdrop does not, as the rule note `1301:33634` lists only those three.
 */
function SignOutConfirm({ open, onClose, onConfirm, busy, failed, dict, closeLabel }: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  /** The sign-out request is in flight: "Đăng xuất" is off until it answers. */
  busy: boolean;
  /** The last sign-out request failed: the red line says so (no frame draws it). */
  failed: boolean;
  dict: SignOutDict;
  closeLabel: string;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next, { reason }) => {
        if (!next && (reason === 'close-press' || reason === 'escape-key')) onClose();
      }}
    >
      <DialogContent closeLabel={closeLabel} className="lg:max-w-[480px]">
        <span className="flex size-16 items-center justify-center rounded-full bg-red-1">
          <LogOut01 aria-hidden className="size-7 text-red-2" />
        </span>
        <DialogTitle>{dict.title}</DialogTitle>
        <DialogDescription>{dict.body}</DialogDescription>
        {/* Mounted from the start so its text is announced; takes no room while empty. */}
        <p role="alert" className="text-body-12 text-red-2 empty:hidden lg:text-body-14">{failed ? dict.failed : ''}</p>
        <div className="flex gap-3">
          <Button variant="outline" tone="gold" size="lg" className="flex-1" onClick={onClose}>{dict.cancel}</Button>
          <Button variant="solid" tone="red" size="lg" className="flex-1" disabled={busy} onClick={onConfirm}>{dict.confirm}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
