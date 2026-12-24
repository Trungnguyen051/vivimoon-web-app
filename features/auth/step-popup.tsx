'use client';
import { useRef } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { LG_UP } from '@/lib/utils/breakpoints';

/**
 * @summary The kit Dialog as the sign-in pop-up's steps need it: their padding, scroll, close rules and first focus. A pop-up with no auth step in it uses `Dialog` directly.
 *
 * 343px with 24px padding on mobile and 560px with 40px on desktop; it grows with its step up to 90% of the screen, then the
 * step scrolls under the fixed X. It closes by X, or Esc on desktop only, never by the backdrop. The step's first field takes
 * focus with its keypad, even when it was opened by touch.
 */
export function StepPopup({ open, onClose, closeLabel, stepRef, finalFocus, children }: {
  open: boolean;
  onClose: () => void;
  /** The X's accessible name: it shows only an icon. */
  closeLabel: string;
  /** The box around the step, for a host that moves focus when its step changes. */
  stepRef?: React.Ref<HTMLDivElement>;
  /** Where focus goes on closing; by default, back to what had it. */
  finalFocus?: () => HTMLElement | null;
  children: React.ReactNode;
}) {
  const popupRef = useRef<HTMLDivElement>(null);
  return (
    <Dialog
      open={open}
      onOpenChange={(next, { reason }) => {
        if (!next && (reason === 'close-press' || (reason === 'escape-key' && window.matchMedia(LG_UP).matches))) onClose();
      }}
    >
      <DialogContent
        ref={popupRef}
        closeLabel={closeLabel}
        initialFocus={() => popupRef.current?.querySelector('input') ?? popupRef.current?.querySelector<HTMLElement>('[data-initial-focus]') ?? true}
        finalFocus={finalFocus}
        // A ticket's "Điều kiện voucher" is drawn over the page alone (`1296:30483`, `1355:27125`), so the step hides under it.
        className="data-nested-dialog-open:invisible flex max-h-[90dvh] flex-col p-0 lg:p-0"
      >
        <div ref={stepRef} className="min-h-0 overflow-y-auto p-6 lg:p-10">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
