'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { setListAsked } from '@/components/layout/arrive';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { articleSortSchema, type ArticleSort as Sort } from '@/lib/api/schemas/editorial';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { useDesktop } from './use-desktop';

/**
 * The order of a phone's Article list, "Mới nhất ▾" beside its heading (`1141:12651`). Its options are not drawn: "Mới nhất" and
 * "Cũ nhất", in a select as the product list's sort is (spec #499, Departs from Figma row 12). Picking one opens the list in
 * that order, where the reader is. For a list of lenses use `ListingSort`.
 *
 * @summary The newest-first or oldest-first select of the Knowledge list on a phone.
 */
export function ArticleSort({ sort, hrefs, dict }: {
  /** The order the list is in. */
  sort: Sort;
  /** The list's address in each order. */
  hrefs: Record<Sort, string>;
  dict: Pick<Dictionary, 'articles'>;
}) {
  const router = useRouter();
  const t = dict.articles;
  const [open, setOpen] = useState(false);
  // Desktop hides the select: a screen turned that wide closes its options too.
  if (useDesktop() && open) setOpen(false);
  return (
    <Select
      open={open}
      onOpenChange={setOpen}
      value={sort}
      onValueChange={(value) => {
        const picked = articleSortSchema.safeParse(value);
        if (!picked.success || picked.data === sort) return;
        setListAsked(true);
        router.push(hrefs[picked.data], { scroll: false });
      }}
      items={t.sorts}
    >
      {/* Taller to a finger than its drawn 16px, without moving the row it sits in. */}
      <SelectTrigger
        aria-label={t.sortLabel}
        variant="underline"
        size="sm"
        className="relative overflow-visible rounded-sm border-0 pb-0 text-neutral-2 after:absolute after:-inset-x-2 after:-inset-y-3.5 data-[size=sm]:gap-1 [&_svg]:size-3.5"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end" alignItemWithTrigger={false}>
        <SelectGroup>
          {articleSortSchema.options.map((s) => (
            <SelectItem key={s} value={s}>{t.sorts[s]}</SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
