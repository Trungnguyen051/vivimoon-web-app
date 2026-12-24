import { Fragment } from 'react';
import Link from 'next/link';
import {
  Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious,
} from '@/components/ui/pagination';
import type { Dictionary } from '@/lib/i18n/dictionaries';

/** The most numbers a row draws in full; a longer list's row takes no more places than this, which is what fits a phone. */
const ALL_SHOWN = 7;

/**
 * The page numbers a row shows, the gaps between them being "…" (#493): the first, the last, the current page and its
 * neighbours. By either end it is three numbers at each end, as the frames draw page 1 of 14; no frame draws a middle
 * page (designer question, PR #505). A gap of one page shows its number, which takes the same place.
 */
function shownPages(page: number, pageCount: number): number[] {
  const atEachEnd = page <= 2 || page >= pageCount - 1 ? 3 : 1;
  const kept = (n: number) => pageCount <= ALL_SHOWN || n <= atEachEnd || n > pageCount - atEachEnd || Math.abs(n - page) <= 1;
  return Array.from({ length: pageCount }, (_, i) => i + 1).filter((n) => kept(n) || (kept(n - 1) && kept(n + 1)));
}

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
    <Pagination data-list-pages aria-label={t.label} className={className}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious render={<Link href={hrefFor(Math.max(1, page - 1))} prefetch={false} />} aria-label={t.previous} disabled={page === 1} />
        </PaginationItem>
        {shownPages(page, pageCount).map((n, i, shown) => (
          <Fragment key={n}>
            {i > 0 && n - shown[i - 1] > 1 ? <PaginationItem aria-hidden><PaginationEllipsis /></PaginationItem> : null}
            <PaginationItem>
              <PaginationLink render={<Link href={hrefFor(n)} prefetch={false} />} isActive={n === page}>{n}</PaginationLink>
            </PaginationItem>
          </Fragment>
        ))}
        <PaginationItem>
          <PaginationNext render={<Link href={hrefFor(Math.min(pageCount, page + 1))} prefetch={false} />} aria-label={t.next} disabled={page === pageCount} />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
