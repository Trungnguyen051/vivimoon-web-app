import { cn } from '@/lib/utils/cn';

/**
 * The title of an account page: the "Mobile/ Page header" bar on a phone (`1352:25188`, title only, no back arrow, as every
 * mobile frame draws it) and the page's H1 from the desktop breakpoint (`1293:27372`). One element, so the page has one heading.
 * It bleeds out of the frame's 16px padding on a phone. Use it as the first child of an account page; the order detail draws no title bar.
 *
 * @summary The account page's title: a full-width title bar on a phone, the H1 on desktop.
 */
export function AccountTitle({ className, ...props }: React.ComponentProps<'h1'>) {
  return (
    <h1
      className={cn(
        'text-title-20 text-neutral-1 max-lg:-mx-4 max-lg:-mt-4 max-lg:border-b max-lg:border-neutral-5 max-lg:bg-white max-lg:px-4 max-lg:py-3 lg:text-title-32',
        className,
      )}
      {...props}
    />
  );
}

/**
 * The bar of buttons the account frame fixes to the bottom of a phone (`1352:25374`, `1424:103643`, `1357:27165`): 84px with the
 * safe area under it, white with a shadow above. Give it one or two kit buttons; it is not drawn from the desktop breakpoint, where
 * the page puts its buttons in the content. It reserves its own room: `app/globals.css` gives the page bottom padding of
 * `--buy-bar-height` while a `[data-sticky-bar]` is mounted, and the bar is exactly that tall.
 *
 * @summary The mobile sticky bar of buttons, fixed to the bottom, with its own room reserved.
 */
export function AccountStickyBar({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-sticky-bar=""
      className={cn(
        'fixed inset-x-0 bottom-0 z-40 flex h-(--buy-bar-height) items-start gap-[11px] bg-white px-4 pt-3 shadow-[0_-4px_12px_#00000014] lg:hidden',
        className,
      )}
      {...props}
    />
  );
}
