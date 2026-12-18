'use client';
import { usePathname } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';

/** Whether the bar, header and overlays show: everywhere except Home, `/{locale}/home` (ADR-0034). The footer shows everywhere. */
export function showsSiteChrome(pathname: string): boolean {
  const [, locale, page, ...rest] = pathname.replace(/\/$/, '').split('/');
  return !(isLocale(locale ?? '') && page === 'home' && rest.length === 0);
}

/**
 * The parts of the locale layout that Home leaves off: the announcement bar, the
 * header and anything else that can show over the page (ADR-0034).
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return showsSiteChrome(usePathname() ?? '') ? children : null;
}
