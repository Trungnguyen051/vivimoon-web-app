'use client';
import { usePathname } from 'next/navigation';
import { homePath, locales } from '@/lib/i18n/config';

/** Whether the bar, header and overlays show: everywhere except Home, `/{locale}/home` (ADR-0034). The footer shows everywhere. */
export function showsSiteChrome(pathname: string): boolean {
  const path = pathname.replace(/\/$/, '');
  return !locales.some((locale) => path === homePath(locale));
}

/**
 * The parts of the locale layout that Home leaves off: the announcement bar, the
 * header and anything else that can show over the page (ADR-0034).
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  return showsSiteChrome(usePathname() ?? '') ? children : null;
}
