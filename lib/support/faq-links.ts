import type { Locale } from '@/lib/i18n/config';

/** The FAQ list filtered to returns and warranty, where the return policy lives, opened at one entry if given. */
export const returnsFaqHref = (locale: Locale, entry?: string) =>
  `/${locale}/support/faq?category=doi-tra-va-bao-hanh${entry ? `#faq-${entry}` : ''}`;
