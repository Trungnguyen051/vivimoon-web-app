'use client';
import { useLayoutEffect, useRef, type RefObject } from 'react';
import { Toaster, useToastManager } from '@/components/ui/toast';
import { TOAST_VISIBLE_MS, toastManager } from './toast-store';

/** The space between the site header's bottom edge (or the screen's top, with no header) and the first toast. */
const GAP = 8;

/**
 * @summary The site's toasts, mounted once in the locale layout; to show a toast call `showToast`, never render this again.
 *
 * shadcn's `Toaster` (on Base UI's Toast) holds the queue, the timers (paused on hover, focus and while the window is away), swipe up
 * or right to dismiss, F6 to reach the stack and the announcements (an error is urgent). Mounted before the shell, so a page that
 * raises a toast as it mounts finds it listening. Not portaled: the live region is in the server's HTML before any toast.
 *
 * The stack starts 8px under the site header's bottom edge, wherever that is (the page at its top or scrolled), or 8px from the
 * screen's top on a page with no header. The newest toast is on top and pushes the older ones down; three show at once. This
 * overrides the frames' fixed toast positions (owner's word, spec #425 round 2); the frames' insets stay: 16px a side and at most
 * 343px wide below `lg`, 349px wide and 40px in from the right from it.
 */
export function ToastHost({ label, closeLabel }: {
  /** The toast region's name for assistive tech. */
  label: string;
  closeLabel: string;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  return (
    <Toaster
      toastManager={toastManager}
      timeout={TOAST_VISIBLE_MS}
      closeLabel={closeLabel}
      viewportProps={{ ref: viewport, 'aria-label': label }}
    >
      <FollowHeader viewport={viewport} />
    </Toaster>
  );
}

/** Keeps the stack's top under the header while a toast is up. */
function FollowHeader({ viewport }: { viewport: RefObject<HTMLDivElement | null> }) {
  const showing = useToastManager().toasts.length > 0;

  // Read every frame: a scroll, a resize, a page change and a page with no header all move the edge.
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
  }, [showing, viewport]);

  return null;
}
