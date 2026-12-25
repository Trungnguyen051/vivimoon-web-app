'use client';
import type { ReactNode } from 'react';
import Form from 'next/form';
import { SearchMd } from '@untitledui/icons';
import { setListAsked } from '@/components/layout/arrive';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils/cn';

/**
 * The box that searches the Knowledge list, on a phone (`1141:12539`). A GET form, so a search is an address that can be
 * shared, and works without JavaScript; with it the list changes in place. For Search, the whole storefront's, use `SearchField`.
 *
 * @summary The search box of a page that filters its own content.
 */
export function SearchForm({
  action,
  label,
  placeholder,
  defaultValue,
  className,
  children,
}: {
  /** The page that reads `?q=` — never Search's results page. */
  action: string;
  /** The accessible name. Required: the icon is decorative and the placeholder is not a label. */
  label: string;
  placeholder: string;
  defaultValue?: string;
  className?: string;
  /** Hidden fields sent with the words, so a search keeps the Reading Theme and the sort. */
  children?: ReactNode;
}) {
  return (
    <Form
      action={action}
      onSubmit={({ currentTarget }) => {
        // The address the browser makes of the fields. The one on screen again brings no list.
        const asked = new URLSearchParams([...new FormData(currentTarget)] as [string, string][]);
        setListAsked(asked.toString() !== new URLSearchParams(window.location.search).toString());
        // No page loads, so a phone's keyboard would stay over the list.
        currentTarget.querySelector('input')?.blur();
      }}
      className={cn(
        'flex h-11 w-full items-center gap-2 rounded-full border border-neutral-5 bg-white px-3.5 transition-colors focus-within:border-neutral-1 has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50',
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
    </Form>
  );
}
