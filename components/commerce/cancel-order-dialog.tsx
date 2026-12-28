'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { InfoCircle } from '@untitledui/icons';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { apiRequest } from '@/lib/api/client';
import { CANCEL_NOTE_MAX, CANCEL_REASONS, type CancelReason, type CancelRequest, type Order } from '@/lib/api/schemas/orders';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { useOnce } from '@/features/auth/use-once';
import { showToast } from '@/features/toast/toast-store';

/** What the pop-up needs of an order: its id to cancel it, its code for the title, and how it is paid for the refund line. */
export type CancellableOrder = Pick<Order, 'id' | 'code' | 'payment'>;

export type CancelDict = Dictionary['orders']['cancel'];
export type ReceivedDict = Dictionary['orders']['received'];

/** The cancel itself (spec #425): the request, apart from any click handler, so the pop-up's confirm is a wrapper around it. */
export const cancelOrder = (id: string, request: CancelRequest) =>
  apiRequest<Order>(`/api/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST', body: request });

/** "Đã nhận được hàng": the member says the order arrived; the answer is the delivered order. */
export const receiveOrder = (id: string) => apiRequest<Order>(`/api/orders/${encodeURIComponent(id)}/received`, { method: 'POST' });

/** The request the pop-up sends, or `null` while "Lý do khác" is picked and its note is blank. Only `other` carries a note, trimmed. */
export function cancelRequestOf(reason: CancelReason, note: string): CancelRequest | null {
  if (reason !== 'other') return { reason };
  const trimmed = note.trim();
  return trimmed ? { reason, note: trimmed } : null;
}

/** The refusals that say the order is no longer what the page shows: it moved on, or it is not this member's. */
const isOutdated = (code: string): code is 'conflict' | 'not_found' => code === 'conflict' || code === 'not_found';
/** A refusal's words, branching on its error code; any other code is the general line. */
const refusalLine = (errors: CancelDict['errors'], code: string) => (isOutdated(code) ? errors[code] : errors.failed);

/** After such a refusal: gives the order as it is now to the view. `false` when it cannot be read, and the page is to be asked for again. */
async function readAgain(id: string, onOrder: (order: Order) => void) {
  const now = await apiRequest<Order>(`/api/orders/${encodeURIComponent(id)}`);
  if (now.ok) onOrder(now.data);
  return now.ok;
}

/** How many cancels and receives were answered since this page was loaded; module state, so it survives a client-side navigation and a reload clears it. */
// shortcut: never reset in the app, so every list or detail mounted after the first action refreshes once; upgrade if a refresh per visit costs.
let answeredActions = 0;
/** Test helper: forgets the answered actions. */
export const resetAnsweredActions = () => { answeredActions = 0; };

/**
 * The order a view shows: the server read it was given, until an action answers with a newer one. The answer is dropped when the read changes
 * (a refresh or another page of the list brings a newer read), so a stale answer never covers fresh data.
 */
export function useLiveOrder<T>(read: T): [T, (answer: T) => void] {
  const [answered, setAnswered] = useState<{ read: T; answer: T } | null>(null);
  return [answered && answered.read === read ? answered.answer : read, (answer) => { answeredActions += 1; setAnswered({ read, answer }); }];
}

/**
 * Read-side guard (CODING_STANDARDS, #417): Back and Forward bring a page from the client's cache, which holds the order as it was before a
 * cancel or a received. A list or detail that mounts after an action was answered reads the server again once, so it never shows the order
 * live again. The page where the action happened is already showing the answer and does not refresh.
 */
export function RefreshAfterActions() {
  const router = useRouter();
  // Once per mount, on purpose: the check is of the page's history, not of anything the component renders.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (answeredActions > 0) router.refresh(); }, []);
  return null;
}

/**
 * "Đã nhận được hàng": one request at a time; the answer goes to `onOrder` and the view shows it where it is, with no toast (none drawn).
 * A refusal is a red toast with the line for its error code, and the view shows the order as it is by now.
 */
export function useReceived(orderId: string, onOrder: (order: Order) => void, dict: ReceivedDict) {
  const { busy, once } = useOnce();
  const router = useRouter();
  async function received() {
    const result = await once(() => receiveOrder(orderId));
    if (!result) return;
    if (result.ok) return onOrder(result.data);
    showToast('error', refusalLine(dict.errors, result.error.code));
    if (isOutdated(result.error.code) && !(await readAgain(orderId, onOrder))) router.refresh();
  }
  return { busy, received };
}

function CancelForm({ order, onClose, onOutdated, onOrder, dict }: {
  order: CancellableOrder;
  onClose: () => void;
  /** The page shows an order that is no more, and it could not be read. */
  onOutdated: () => void;
  onOrder: (order: Order) => void;
  dict: CancelDict;
}) {
  const { busy, once } = useOnce();
  const introId = useId();
  const noteId = useId();
  const noteErrorId = useId();
  const noteRef = useRef<HTMLInputElement>(null);
  const [reason, setReason] = useState<CancelReason>(CANCEL_REASONS[0]);
  const [note, setNote] = useState('');
  const [noteMissing, setNoteMissing] = useState(false);
  const [refusal, setRefusal] = useState('');
  // The note takes focus only when "Lý do khác" is picked by pointer: a keyboard user arrowing through the reasons stays in the
  // group, free to arrow back, and reaches the note with Tab.
  const byPointer = useRef(false);
  const [focusNote, setFocusNote] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const request = cancelRequestOf(reason, note);
    if (!request) {
      setNoteMissing(true);
      noteRef.current?.focus();
      return;
    }
    setRefusal('');
    const result = await once(() => cancelOrder(order.id, request));
    if (!result) return;
    if (!result.ok) {
      setRefusal(refusalLine(dict.errors, result.error.code));
      if (isOutdated(result.error.code) && !(await readAgain(order.id, onOrder))) onOutdated();
      return;
    }
    onOrder(result.data);
    onClose();
    showToast('neutral', fill(dict.done, { code: order.code }));
  }

  return (
    <>
      <DialogHeader className="gap-3 lg:gap-6">
        <DialogTitle>{fill(dict.title, { code: order.code })}</DialogTitle>
        <DialogDescription id={introId}>{dict.intro}</DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="grid gap-3 lg:gap-6">
        <RadioGroup
          aria-labelledby={introId} className="gap-4" value={reason}
          onValueChange={(id) => { setReason(id); setNoteMissing(false); setFocusNote(byPointer.current); }}
          onPointerDown={() => { byPointer.current = true; }} onKeyDown={() => { byPointer.current = false; }}
        >
          {CANCEL_REASONS.map((id) => (
            <label key={id} className="flex items-center gap-3 text-body-14 text-neutral-1 lg:text-body-16">
              <RadioGroupItem value={id} />
              {dict.reasons[id]}
            </label>
          ))}
        </RadioGroup>

        {reason === 'other' ? (
          <div className="flex flex-col gap-1.5">
            <Input
              id={noteId} ref={noteRef} autoFocus={focusNote}
              value={note} maxLength={CANCEL_NOTE_MAX}
              aria-label={dict.noteLabel} placeholder={dict.notePlaceholder}
              aria-invalid={noteMissing ? true : undefined} aria-describedby={noteMissing ? noteErrorId : undefined}
              onChange={(event) => { setNote(event.target.value); setNoteMissing(false); }}
            />
            <div className="flex items-start justify-between gap-3">
              <FieldError live id={noteErrorId}>{noteMissing ? dict.noteRequired : undefined}</FieldError>
              <span className="ml-auto text-body-12 text-neutral-2 lg:text-body-14">{fill(dict.noteCount, { count: note.length, max: CANCEL_NOTE_MAX })}</span>
            </div>
          </div>
        ) : null}

        {/* Cash on delivery has nothing to refund (designer answer 36). */}
        {order.payment.method === 'cod' ? null : (
          <div className="flex items-start gap-2 rounded-2xl bg-neutral-6 p-3 text-body-12 text-neutral-1 lg:p-4 lg:text-body-14">
            <InfoCircle aria-hidden className="size-5 shrink-0 lg:size-6" />
            <p>{dict.refund}</p>
          </div>
        )}

        <FieldError live>{refusal || undefined}</FieldError>
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" size="lg" className="flex-1" onClick={onClose}>{dict.keep}</Button>
          <Button type="submit" tone="red" size="lg" className="flex-1" disabled={busy}>{dict.confirm}</Button>
        </div>
      </form>
    </>
  );
}

/**
 * The cancel pop-up (`1295:28995`, `1355:25985`): "Huỷ đơn hàng #{code}?", one of five reasons (the first picked), a note box for "Lý do khác"
 * with its counter, the refund line (not for cash on delivery) and "Bỏ qua" / "Huỷ đơn hàng". It is the confirm (designer answer 11): "Huỷ đơn hàng" sends the cancel,
 * and on success the pop-up closes, `onOrder` gets the order the route answered and the neutral toast shows. A refusal is a red line in
 * the pop-up, which stays; when the order has moved on, `onOrder` gets it as it is now, and one that cannot be read has the page asked
 * for again once the pop-up is closed: that may take the pop-up away. One pop-up for the card and the detail; the form is mounted per opening, so it always starts clean.
 *
 * @summary The cancel-order pop-up: five reasons, a note for "Lý do khác", the refund line, "Bỏ qua" and "Huỷ đơn hàng".
 */
export function CancelOrderDialog({ order, open, onOpenChange, onOrder, dict, closeLabel, finalFocus }: {
  order: CancellableOrder;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Gets the order the route answered, cancelled or, after a refusal, as it is now. Keep the pop-up mounted: its line is still to be read. */
  onOrder: (order: Order) => void;
  dict: CancelDict;
  closeLabel: string;
  /** Where focus goes when it closes: the trigger is gone once the order is cancelled. */
  finalFocus?: () => HTMLElement | null;
}) {
  const router = useRouter();
  const refreshOnCloseRef = useRef(false);
  // Read when an answer arrives, which may be after the shopper closed the pop-up.
  const isOpenRef = useRef(open);
  useEffect(() => { isOpenRef.current = open; }, [open]);
  const change = (next: boolean) => {
    onOpenChange(next);
    if (next || !refreshOnCloseRef.current) return;
    refreshOnCloseRef.current = false;
    router.refresh();
  };
  const refreshOnceClosed = () => {
    if (isOpenRef.current) refreshOnCloseRef.current = true;
    else router.refresh();
  };
  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent closeLabel={closeLabel} finalFocus={finalFocus}>
        <CancelForm order={order} onClose={() => change(false)} onOutdated={refreshOnceClosed} onOrder={onOrder} dict={dict} />
      </DialogContent>
    </Dialog>
  );
}
