'use client';
import { useEffect, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { setListAsked } from '@/components/layout/arrive';
import { isPlainClick } from '@/lib/utils/plain-click';

/**
 * "Xem thêm bài viết", right after the list it makes longer. Without an address every row is there and it draws nothing; it stays
 * mounted so that the keyboard, whose button is then gone, goes on from the first new row and not from the top of the page.
 */
export function ShowMore({ href, className, children }: { href?: string; className?: string; children: ReactNode }) {
  /** The list a key press asked more of, and its rows until then. A mouse or a finger has no place to lose. */
  const pressed = useRef<{ list: Element; rows: number } | null>(null);

  useEffect(() => {
    const from = pressed.current;
    pressed.current = null;
    // Focus that went elsewhere meanwhile stays there.
    if (!from || href || document.activeElement !== document.body) return;
    from.list.children[from.rows]?.querySelector('a')?.focus({ preventScroll: true });
  }, [href]);

  if (!href) return null;
  return (
    // `scroll={false}` keeps the reader's place.
    <Link
      href={href}
      scroll={false}
      className={className}
      onClick={(event) => {
        // The rows on screen stay as they are: no dim, and `Arrive` makes only the new ones rise.
        if (isPlainClick(event)) setListAsked(false);
        const list = event.currentTarget.previousElementSibling!;
        pressed.current = event.detail === 0 ? { list, rows: list.children.length } : null;
      }}
    >
      {children}
    </Link>
  );
}
