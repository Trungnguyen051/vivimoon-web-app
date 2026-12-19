'use client';
import { Toast, toastTones } from '@/components/ui/toast';
import { cn } from '@/lib/utils/cn';
import { useToastStore } from './toast-store';

/**
 * @summary The site's one toast slot, mounted once in the locale layout; to show a toast call `showToast`, never render this again.
 *
 * Shows the toast store's one toast, mounted once in the locale layout outside the shell's
 * "not on Home" check, so it shows on Home too. Placed as the frames draw it: on mobile 16px in
 * from each side and 157px down, under the header ("Đăng nhập/ Thành công (toast)"); on desktop
 * 120px down and 40px in from the right, 349px wide ("Desktop/ Đăng nhập thành công").
 *
 * The kit's Toast is the live region (status, or alert for an error), so one per tone is always
 * in the page, empty until its text arrives, stacked in one grid cell. It drops 12px and fades in
 * over base, and fades out over fast (#310); its text stays through the exit, then is cleared.
 */
export function ToastHost({ closeLabel }: { closeLabel: string }) {
  const { toast, open, dismiss, clear } = useToastStore();
  // z-[60]: above the pop-ups and sheets (z-50), so a toast shows over an open one.
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[157px] z-[60] grid justify-items-center px-4 lg:top-[120px] lg:right-10 lg:left-auto lg:justify-items-end lg:px-0">
      {toastTones.map((tone) => {
        const current = toast?.tone === tone ? toast : undefined;
        const shown = open && current !== undefined;
        // Keyed by the toast, so the same text shown again is new text the region announces.
        const text = current && <span key={current.id}>{current.message}</span>;
        return (
          <div
            key={tone}
            onTransitionEnd={clear}
            className={cn(
              "[grid-area:1/1]",
              shown
                ? "pointer-events-auto transition duration-base ease-out"
                : "-translate-y-3 opacity-0 transition duration-fast ease-in-out",
            )}
          >
            {/* The same element either way, so the region stays mounted; the close button fades out with the text. */}
            {current ? (
              <Toast tone={tone} className="lg:w-[349px]" onClose={dismiss} closeLabel={closeLabel}>{text}</Toast>
            ) : (
              <Toast tone={tone} className="lg:w-[349px]">{text}</Toast>
            )}
          </div>
        );
      })}
    </div>
  );
}
