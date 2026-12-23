import type { Locale } from '@/lib/i18n/config';
import type { Policy } from '@/lib/api/schemas/support';

/** The address of a Policy's page. */
export const policyPath = (locale: Locale, name: Policy['name']) => `/${locale}/support/policies/${name}`;
