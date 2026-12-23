'use client';

import { useRef } from 'react';
import { Drawer as DrawerPrimitive } from '@base-ui/react/drawer';
import { XClose } from '@untitledui/icons';
import { cn } from '@/lib/utils/cn';

/**
 * A phone's bottom sheet (shadcn's drawer on Base UI, #453): it slides up over the page and closes by a swipe down, its X, Esc or a
 * tap outside. Compose it with `DrawerTrigger`, `DrawerContent`, `DrawerHeader` and `DrawerTitle`.
 * A long sheet scrolls in an element of its own (`min-h-0 overflow-y-auto overscroll-contain`) beside the header, never as a whole:
 * a swipe closes the sheet only when what scrolls under the finger is at its top, so the header stays a place to swipe from.
 * A control that a finger drags inside it takes `data-base-ui-swipe-ignore`. For a side panel use `Sheet`, for a centred pop-up `Dialog`.
 *
 * @summary Bottom sheet for phones, closed by a swipe down.
 */
export function Drawer(props: DrawerPrimitive.Root.Props) {
  return <DrawerPrimitive.Root {...props} />;
}

export function DrawerTrigger(props: DrawerPrimitive.Trigger.Props) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

/**
 * The panel, its handle, its X and the dimmed page. The X sits 19px down; a sheet whose title sits elsewhere (1129:4497,
 * 1135:9691) moves it with `[--drawer-x-top:…]` in `className`.
 *
 * @summary The bottom sheet's panel, with its handle and its X.
 */
export function DrawerContent({ className, children, closeLabel, ...props }: Omit<DrawerPrimitive.Popup.Props, 'ref' | 'initialFocus'> & {
  /** The X's accessible name, from the dictionary. */
  closeLabel: string;
}) {
  const popup = useRef<HTMLDivElement>(null);
  return (
    <DrawerPrimitive.Portal>
      <DrawerPrimitive.Backdrop
        data-slot="drawer-overlay"
        className="fixed inset-0 z-50 bg-neutral-1/60 opacity-[calc(1-var(--drawer-swipe-progress,0))] transition-opacity duration-base ease-out data-ending-style:opacity-0 data-ending-style:duration-fast data-ending-style:ease-in-out data-starting-style:opacity-0 data-swiping:transition-none"
      />
      <DrawerPrimitive.Viewport data-slot="drawer-viewport" className="fixed inset-0 z-50">
        <DrawerPrimitive.Popup
          ref={popup}
          data-slot="drawer-content"
          // As the kit's Dialog and Sheet: the first control, or the panel itself when a finger opened it.
          initialFocus={(openedBy) => (openedBy === 'touch' ? popup.current : true)}
          className={cn(
            'absolute inset-x-0 bottom-0 flex flex-col rounded-t-[20px] bg-white bg-clip-padding text-body-14 text-popover-foreground outline-none',
            // The finger moves it by the variable; our tokens time the rest.
            'transform-[translateY(var(--drawer-swipe-movement-y,0px))] transition duration-slow ease-out data-starting-style:transform-[translateY(100%)] data-starting-style:opacity-0 data-ending-style:transform-[translateY(100%)] data-ending-style:opacity-0 data-ending-style:duration-base data-ending-style:ease-in-out data-swiping:transition-none',
            // White under its bottom edge, for a finger that pulls it up.
            'after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-12 after:bg-white',
            className,
          )}
          {...props}
        >
          <span aria-hidden data-slot="drawer-handle" className="absolute top-2 left-1/2 h-1 w-9 -translate-x-1/2 rounded-sm bg-neutral-4" />
          {/* A mouse selects text in here; only a finger swipes from it. */}
          <DrawerPrimitive.Content data-slot="drawer-body" className="flex min-h-0 flex-1 flex-col">
            {children}
            <DrawerPrimitive.Close
              data-slot="drawer-close"
              className="absolute top-(--drawer-x-top,19px) right-4 flex size-6 items-center justify-center text-neutral-1 outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <XClose className="size-6" />
              <span className="sr-only">{closeLabel}</span>
            </DrawerPrimitive.Close>
          </DrawerPrimitive.Content>
        </DrawerPrimitive.Popup>
      </DrawerPrimitive.Viewport>
    </DrawerPrimitive.Portal>
  );
}

export function DrawerHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="drawer-header" className={cn('shrink-0 p-4', className)} {...props} />;
}

export function DrawerTitle({ className, ...props }: DrawerPrimitive.Title.Props) {
  return <DrawerPrimitive.Title data-slot="drawer-title" className={cn('text-title-20 text-foreground', className)} {...props} />;
}
