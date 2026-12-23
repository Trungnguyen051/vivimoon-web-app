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

/**
 * The kit's "Account/ Empty state" (`1349:2677`), drawn for the account pages and Search (desktop `1295:28268`, `1408:90351`; mobile
 * `1355:25304`, `1408:90404`): a round icon, a title, a line and the way on. The page gives the icon and the action; a tab or list with
 * nothing in it shows this and not its own controls.
 *
 * Use `Empty` for an empty state on any other page, which has its own look.
 *
 * @summary The empty state of the account pages and Search: icon circle, title, text and an action.
 */
export function AccountEmptyState({ icon, title, text, action, className }: {
  icon: React.ReactNode; title: string; text: string; action?: React.ReactNode; className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center gap-4 py-6 text-center lg:px-6 lg:py-0', className)}>
      <span aria-hidden className="flex size-16 items-center justify-center rounded-full bg-primary-1 text-primary-4 lg:size-24 [&_svg]:size-7 lg:[&_svg]:size-10">{icon}</span>
      <div className="flex flex-col gap-2">
        <h2 className="text-title-20 text-neutral-1 lg:text-title-24">{title}</h2>
        <p className="text-body-14 text-neutral-3 lg:w-110 lg:text-body-16">{text}</p>
      </div>
      {action}
    </div>
  );
}
