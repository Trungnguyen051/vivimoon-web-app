'use client';
import { useLayoutEffect, useRef } from 'react';
import { Toast as BaseToast } from '@base-ui/react/toast';
import { Toast, type ToastTone } from '@/components/ui/toast';
import { cn } from '@/lib/utils/cn';
import { TOAST_VISIBLE_MS, toastManager } from './toast-store';

/** The space between the site header's bottom edge (or the screen's top, with no header) and the first toast. */
const GAP = 8;

type ToastHostProps = {
  /** The toast region's name for assistive tech. */
  label: string;
  closeLabel: string;
};

/**
 * @summary The site's toasts, mounted once in the locale layout; to show a toast call `showToast`, never render this again.
 *
 * Base UI's Toast (the base of shadcn's) holds the queue, the timers (paused on hover, focus and while the window is away), swipe up
 * or right to dismiss, F6 to reach the stack and the announcements (an error is urgent). The look is the kit's `Toast`. Mounted before
 * the shell, so a page that raises a toast as it mounts finds it listening.
 *
 * The stack starts 8px under the site header's bottom edge, wherever that is (the page at its top or scrolled), or 8px from the
 * screen's top on a page with no header. The newest toast is on top and pushes the older ones down; three show at once. This
 * overrides the frames' fixed toast positions (owner's word, spec #425 round 2); the frames' insets stay: 16px a side and at most
 * 343px wide below `lg`, 349px wide and 40px in from the right from it.
 */
export function ToastHost(props: ToastHostProps) {
  return (
    <BaseToast.Provider toastManager={toastManager} timeout={TOAST_VISIBLE_MS}>
      <ToastStack {...props} />
    </BaseToast.Provider>
  );
}

function ToastStack({ label, closeLabel }: ToastHostProps) {
  const { toasts, close } = BaseToast.useToastManager();
  const viewport = useRef<HTMLDivElement>(null);
  const showing = toasts.length > 0;
  const finger = useRef(false);

  // Base UI holds the timers after a finger's swipe or tap until the next tap elsewhere. Lifting the finger counts as leaving; said
  // again on click, which comes after the mouse events a browser imitates for a tap (they read as hovering).
  const lifted = (event: React.SyntheticEvent) => {
    if (finger.current) event.currentTarget.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: document.body }));
  };

  // Read every frame while a toast is up: a scroll, a resize, a page change and a page with no header all move the edge.
  useLayoutEffect(() => {
    if (!showing) return;
    let frame = 0;
    const place = () => {
      const header = document.querySelector('[data-site-header]')?.getBoundingClientRect().bottom ?? 0;
      viewport.current!.style.top = `${Math.max(header, 0) + GAP}px`;
      frame = requestAnimationFrame(place);
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [showing]);

  // z-[60]: above the pop-ups and sheets (z-50), so a toast shows over an open one.
  return (
    <BaseToast.Viewport
      ref={viewport}
      data-toasts
      aria-label={label}
      onPointerDown={(event) => { finger.current = event.pointerType === 'touch'; }}
      onPointerUp={lifted}
      onClick={lifted}
      className="pointer-events-none fixed inset-x-0 z-[60] flex flex-col items-center gap-2 px-4 lg:right-10 lg:left-auto lg:items-end lg:px-0"
    >
      {toasts.map((toast) => (
        <BaseToast.Root
          key={toast.id}
          toast={toast}
          swipeDirection={['up', 'right']}
          // Not Base UI's `dialog`: a toast is no pop-up, and would count as one to a screen reader's dialog list. It is announced by the live regions.
          role="group"
          aria-modal={undefined}
          // Base UI hides an urgent toast's box while its close button can still be focused (axe `aria-hidden-focus`). Show it, and
          // keep the polite region from reading it: the urgent copy already has.
          aria-hidden={undefined}
          aria-live={toast.priority === 'high' ? 'off' : undefined}
          render={
            <Toast
              // `showToast` is the only way in, so the type is a tone.
              tone={toast.type as ToastTone}
              onClose={() => close(toast.id)}
              closeLabel={closeLabel}
              className={cn(
                // A set width from `lg`: the stack there is only as wide as its toasts, so a share of it would shrink them.
                'pointer-events-auto w-full max-w-[343px] touch-none select-none lg:w-[349px] lg:max-w-full',
                // Drops 12px and fades in over base, fades out over fast (#310); a swipe follows the finger and leaves the way it went.
                '[transform:translate(var(--toast-swipe-movement-x),var(--toast-swipe-movement-y))] transition-[opacity,translate,transform] duration-base ease-out',
                'data-starting-style:-translate-y-3 data-starting-style:opacity-0',
                'data-ending-style:-translate-y-3 data-ending-style:opacity-0 data-ending-style:duration-fast data-ending-style:ease-in-out',
                'data-ending-style:data-[swipe-direction=up]:-translate-y-full',
                'data-ending-style:data-[swipe-direction=right]:translate-x-full data-ending-style:data-[swipe-direction=right]:translate-y-0',
                // Past the limit a toast is unseen until there is room again. It keeps its place at the bottom: taken out of the
                // column it would jump over the newest.
                'data-limited:pointer-events-none data-limited:opacity-0',
              )}
            >
              <BaseToast.Title render={<span />} />
            </Toast>
          }
        />
      ))}
    </BaseToast.Viewport>
  );
}
