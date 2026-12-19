import type { Locale } from '@/lib/i18n/config';
import { toIntlLocale } from '@/lib/utils/format';

/**
 * Fills `{name}` placeholders in a dictionary string. No React or Next imports, so client
 * and server code share it.
 *
 * A value whose name the template lacks, or a placeholder left without a value, is a
 * mismatch: it throws outside production so a test sees it, and in production fills what
 * it can and leaves the rest as written rather than breaking the page.
 */
export function fill(template: string, values: Record<string, string | number>): string {
  const strict = process.env.NODE_ENV !== 'production';
  // One pass, so a value that itself contains `{x}` is never re-scanned as a placeholder.
  const used = new Set<string>();
  const out = template.replace(/\{(\w+)\}/g, (whole, name: string) => {
    if (!Object.hasOwn(values, name)) {
      if (strict) throw new Error(`fill: no value for {${name}} in "${template}"`);
      return whole;
    }
    used.add(name);
    return String(values[name]);
  });
  const unknown = Object.keys(values).filter((name) => !used.has(name));
  if (strict && unknown.length) {
    throw new Error(`fill: "${template}" has no {${unknown[0]}} placeholder`);
  }
  return out;
}

/** A counted string: picks the `{ one, other }` form for `count` with `Intl.PluralRules`, then fills `{count}`. */
export function fillCount(forms: { one: string; other: string }, count: number, locale: Locale): string {
  const form = new Intl.PluralRules(toIntlLocale(locale)).select(count) === 'one' ? forms.one : forms.other;
  return fill(form, { count });
}
