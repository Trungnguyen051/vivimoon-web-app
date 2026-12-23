import type { ReactNode } from 'react';
import { SearchMd } from '@untitledui/icons';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils/cn';

/**
 * The box that searches a page's own content — three surfaces, one shape.
 *
 * A GET form, so searching works with JavaScript disabled: the same URL-as-state the
 * collection filters use, which is also what makes a result linkable and shareable.
 * Shared because the Support hub, the FAQ page and the Knowledge index all draw it, and
 * three copies would be three chances for one of them to lose its label, its
 * `type="search"` or its no-JS submit without anything failing to say so.
 *
 * It is not storefront Search, which is `SearchField`. Each caller's `action` points at the page that filters
 * its own content (ADR-0020) — this component owns the control, never the query.
 */
export function SearchForm({
  action,
  label,
  placeholder,
  defaultValue,
  size = 'default',
  className,
  children,
}: {
  /** The page that reads `?q=` — never Search's results page. */
  action: string;
  /** The accessible name. Required: the icon is decorative and the placeholder is not a label. */
  label: string;
  placeholder: string;
  defaultValue?: string;
  /** The hub's hero box is drawn taller than the two that sit above a list. */
  size?: 'default' | 'lg';
  /** Width, which is the only thing that varies by surface. */
  className?: string;
  /**
   * Hidden fields that ride along on submit. The Knowledge index carries its Reading
   * Theme and sort this way so searching narrows the view rather than resetting it;
   * the FAQ page deliberately passes none, because a query there replaces the Topic.
   */
  children?: ReactNode;
}) {
  return (
    <form
      action={action}
      className={cn(
        'flex h-11 w-full items-center gap-2 rounded-full border border-neutral-5 bg-white px-3.5 transition-colors focus-within:border-neutral-1 has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50',
        size === 'lg' && 'h-12',
        className,
      )}
    >
      <SearchMd aria-hidden className="size-4.5 shrink-0 text-neutral-3" />
      {/* The pill wears the kit input's outline and focus ring, so the input itself has none. */}
      <Input
        type="search"
        name="q"
        defaultValue={defaultValue}
        enterKeyHint="search"
        aria-label={label}
        placeholder={placeholder}
        className="h-full flex-1 rounded-none border-0 bg-transparent p-0 focus-visible:ring-0 lg:h-full lg:p-0"
      />
      {children}
    </form>
  );
}
