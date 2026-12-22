import Link from 'next/link';
import {
  Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious,
} from '@/components/ui/pagination';
import type { Dictionary } from '@/lib/i18n/dictionaries';

/**
 * The numbered pages under a paged list, each a link (`1098:70980`, `1253:43419`): the product list, the search
 * results and the order history. A list of one page draws nothing. For another row of page links compose the kit's `Pagination`.
 *
 * @summary The page numbers under a paged list.
 */
export function PageNumbers({ page, pageCount, hrefFor, dict, className }: {
  /** The page shown, from 1. */
  page: number;
  pageCount: number;
  /** The address of a page, the rest of the list's state kept. */
  hrefFor: (page: number) => string;
  dict: Dictionary;
  className?: string;
}) {
  if (pageCount <= 1) return null;
  const t = dict.collection.pagination;
  return (
    // shortcut: every page number is drawn; add the kit's ellipsis when a list runs past about seven pages.
    <Pagination aria-label={t.label} className={className}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious render={<Link href={hrefFor(Math.max(1, page - 1))} />} aria-label={t.previous} disabled={page === 1} />
        </PaginationItem>
        {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
          <PaginationItem key={n}>
            <PaginationLink render={<Link href={hrefFor(n)} />} isActive={n === page}>{n}</PaginationLink>
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext render={<Link href={hrefFor(Math.min(pageCount, page + 1))} />} aria-label={t.next} disabled={page === pageCount} />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
