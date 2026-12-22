'use client';
import { useRef, useState } from 'react';
import Form from 'next/form';
import { SearchLg, XClose } from '@untitledui/icons';
import { SEARCH_MAX_LENGTH } from '@/lib/api/schemas/search';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils/cn';

/**
 * The storefront's Search field (kit "Search/ Field" `1333:1323`): a pill with a magnifier and, once there is text,
 * a round × that empties it and keeps the cursor in it. A GET form to the results page, so it also searches without
 * JavaScript; an empty field sends nothing. Filled, it starts with the words of the page it is on (`1336:33288`, `1351:23953`).
 * The Support hub, the FAQ and the Knowledge list filter their own page: they use `SearchForm`.
 *
 * @summary The Search field: magnifier, words and a clear button, opening the results page.
 */
export function SearchField({ action, dict, defaultValue = '', className }: {
  /** The results page's path; the words are added as `?q=`. */
  action: string;
  dict: Dictionary['search']['field'];
  /** The words it starts with. */
  defaultValue?: string;
  /** Its width; the field fills its parent otherwise. */
  className?: string;
}) {
  const [text, setText] = useState(defaultValue);
  const input = useRef<HTMLInputElement>(null);
  return (
    <Form
      action={action}
      role="search"
      onSubmit={(e) => {
        if (!text.trim()) e.preventDefault();
      }}
      className={cn(
        'flex h-12 w-full items-center gap-3 rounded-full border border-neutral-4 bg-white pr-2 pl-5 transition-colors duration-fast ease-out focus-within:border-[1.5px] focus-within:border-neutral-1 has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50 lg:h-14',
        text && 'border-[1.5px] border-neutral-1',
        className,
      )}
    >
      <SearchLg aria-hidden className="size-6 shrink-0 text-neutral-2" />
      <input
        ref={input}
        type="search"
        name="q"
        value={text}
        onChange={(e) => setText(e.target.value)}
        // `required` stops an empty Enter without JavaScript; with it, the browser's own warning is left out.
        required
        onInvalid={(e) => e.preventDefault()}
        maxLength={SEARCH_MAX_LENGTH}
        autoComplete="off"
        enterKeyHint="search"
        aria-label={dict.label}
        placeholder={dict.placeholder}
        className="h-full min-w-0 flex-1 bg-transparent text-body-16 text-neutral-1 outline-none placeholder:text-neutral-3 [&::-webkit-search-cancel-button]:hidden"
      />
      {text ? (
        <button
          type="button"
          aria-label={dict.clear}
          onClick={() => {
            setText('');
            input.current?.focus();
          }}
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-6 text-neutral-2 outline-none focus-visible:ring-2 focus-visible:ring-primary-4"
        >
          <XClose aria-hidden className="size-4" />
        </button>
      ) : null}
    </Form>
  );
}
