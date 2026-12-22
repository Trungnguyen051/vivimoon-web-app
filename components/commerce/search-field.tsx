'use client';
import { useRef, useState, type RefObject } from 'react';
import { SearchLg, XClose } from '@untitledui/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
export function SearchField({ action, dict, defaultValue = '', value, onValueChange, inputRef, autoFocus, onSearch, className }: {
  /** The results page's path; the words are added as `?q=`. */
  action: string;
  dict: Dictionary['search']['field'];
  /** The words it starts with. */
  defaultValue?: string;
  /** Its words, when what is around it reads or fills them; the field keeps its own otherwise. Goes with `onValueChange`. */
  value?: string;
  /** Runs with the words at each change, the × included. */
  onValueChange?: (text: string) => void;
  /** The input, for a control outside the field that puts the cursor back in it. */
  inputRef?: RefObject<HTMLInputElement | null>;
  /** Takes the cursor as it mounts: for a field that opens on a press, so a phone raises its keyboard inside that press. */
  autoFocus?: boolean;
  /** Opens the results itself, instead of the form's page load; the panel closes and keeps the history to one step this way. */
  onSearch?: (words: string) => void;
  /** Its width; the field fills its parent otherwise. */
  className?: string;
}) {
  const [own, setOwn] = useState(defaultValue);
  const text = value ?? own;
  const setText = (next: string) => {
    setOwn(next);
    onValueChange?.(next);
  };
  const ownInput = useRef<HTMLInputElement>(null);
  const input = inputRef ?? ownInput;
  return (
    <form
      action={action}
      role="search"
      onSubmit={(e) => {
        const words = text.trim();
        if (!words || onSearch) e.preventDefault();
        if (words) onSearch?.(words);
      }}
      className={cn(
        'flex h-12 w-full items-center gap-3 rounded-full border border-neutral-4 bg-white pr-2 pl-5 transition-colors duration-fast ease-out focus-within:border-[1.5px] focus-within:border-neutral-1 has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50 lg:h-14',
        text && 'border-[1.5px] border-neutral-1',
        className,
      )}
    >
      <SearchLg aria-hidden className="size-6 shrink-0 text-neutral-2" />
      {/* The pill wears the kit input's outline and focus ring, so the input itself has none. */}
      <Input
        ref={input}
        autoFocus={autoFocus}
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
        className="h-full flex-1 rounded-none border-0 bg-transparent p-0 text-body-16 focus-visible:ring-0 lg:h-full lg:p-0 [&::-webkit-search-cancel-button]:hidden"
      />
      {text ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={dict.clear}
          onClick={() => {
            setText('');
            input.current?.focus();
          }}
          className="size-10 border-0 bg-neutral-6 text-neutral-2"
        >
          <XClose aria-hidden />
        </Button>
      ) : null}
    </form>
  );
}
