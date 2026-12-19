import type { Locale } from '@/lib/i18n/config';

/** The FAQ list filtered to returns and warranty, where the return policy lives. Anchor an entry with `#faq-<slug>`. */
export const returnsFaqHref = (locale: Locale) => `/${locale}/support/faq?category=doi-tra-va-bao-hanh`;
