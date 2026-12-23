import { cn } from '@/lib/utils/cn';

/**
 * The kit's "Mobile/ Page header" (`1348:1282`): a white bar with the page's title and a line under it, straight below the phone
 * header, with no back arrow (no mobile frame draws one). It draws the bar below the desktop breakpoint only; what the title is on
 * desktop is the page's.
 *
 * On an account page use `AccountTitle`, which is this bar and the desktop H1 in one. On a page that draws its title again under the
 * bar, pass `as="p"`, `aria-hidden` and `lg:hidden`, so the page keeps one H1 and the title is not read twice.
 *
 * @summary The phone's title bar: the page's title, full width, with a line under it.
 */
export function TitleBar({ as: Tag = 'h1', className, ...props }: React.ComponentProps<'h1'> & {
  /** `p` where the page's H1 is elsewhere on the page. */
  as?: 'h1' | 'p';
}) {
  return (
    <Tag
      data-slot="title-bar"
      className={cn('text-title-20 text-neutral-1 max-lg:border-b max-lg:border-neutral-5 max-lg:bg-white max-lg:px-4 max-lg:py-3', className)}
      {...props}
    />
  );
}
