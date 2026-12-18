export const locales = ['en', 'vi'] as const;
export type Locale = (typeof locales)[number];
/** Vietnamese by default; `/en` stays reachable for anyone who types it (ADR-0029). */
export const defaultLocale: Locale = 'vi';

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** Home, the splash: where the bare domain, `/{locale}`, the logo and the 404 and error buttons go (ADR-0033). */
export function homePath(locale: Locale): string {
  return `/${locale}/home`;
}
