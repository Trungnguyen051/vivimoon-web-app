export function toIntlLocale(locale: 'en' | 'vi'): string {
  return locale === 'vi' ? 'vi-VN' : 'en-US';
}

export function formatPrice(
  amount: number,
  currency: 'VND' | 'USD',
  locale: 'en' | 'vi',
): string {
  // The storefront writes đồng as "95.000₫" in both locales; Intl would give "₫95,000" in en.
  if (currency === 'VND') return `${amount.toLocaleString('vi-VN', { maximumFractionDigits: 0 })}₫`;
  return new Intl.NumberFormat(toIntlLocale(locale), { style: 'currency', currency, minimumFractionDigits: 2 }).format(amount);
}

/**
 * A count as the storefront writes it — "Đã bán 3,2k", "128k lượt xem". Not
 * `Intl`'s compact notation, which spells Vietnamese thousands "3,2 N".
 */
export function formatCount(n: number, locale: 'en' | 'vi'): string {
  if (n < 1000) return String(n);
  return `${(n / 1000).toLocaleString(toIntlLocale(locale), { maximumFractionDigits: 1, useGrouping: false })}k`;
}

/*
 * One formatter per locale, built on first use.
 *
 * Three surfaces date authored content — the Knowledge index, an article and a Guide —
 * and a full index datelines up to thirteen articles in one render, where an `Intl`
 * constructor is among the more expensive calls available. Cached rather than rebuilt,
 * and shared rather than copied: three `Intl.DateTimeFormat` literals that drift would
 * date the same article two ways on two pages, with nothing failing to say so.
 */
const publishedDateFormats = new Map<string, Intl.DateTimeFormat>();

/**
 * An authored date, as a reader sees it.
 *
 * Formatted in UTC because a `publishedAt` is a plain date, which parses as UTC
 * midnight: formatted in the server's own zone it would show the previous day
 * anywhere west of UTC, so an article could appear to predate itself.
 */
export function formatPublishedDate(date: string, locale: 'en' | 'vi'): string {
  let format = publishedDateFormats.get(locale);
  if (!format) {
    format = new Intl.DateTimeFormat(toIntlLocale(locale), { dateStyle: 'long', timeZone: 'UTC' });
    publishedDateFormats.set(locale, format);
  }
  return format.format(new Date(date));
}

/** A time of day in the shopper's own zone (or `timeZone`), as "14:05": when a lock ends (spec #343). */
export function formatTime(date: string, locale: 'en' | 'vi', timeZone?: string): string {
  return new Intl.DateTimeFormat(toIntlLocale(locale), { hour: '2-digit', minute: '2-digit', timeZone }).format(new Date(date));
}

/** A date as the shop writes it, "19/12/2026", on the shop's calendar and the same in both locales: a voucher's last day. */
export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(date));
}

/** A month the API sends as "2025-03", as the frames write it in both locales: "03/2025". */
export function formatMonth(month: string): string {
  return month.split('-').reverse().join('/');
}

/** A phone's digits as the frames write them, "0938 123 123" (spec #343): 4, 3, then the rest. Anything but digits (a phone the backend masked) stays as sent. */
export function formatPhone(digits: string): string {
  if (/\D/.test(digits)) return digits;
  return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7)].filter(Boolean).join(' ');
}

/** Today on the shopper's own calendar as "2026-12-21": the latest day a date input may take. */
export function todayIso(): string {
  return new Date().toLocaleDateString('en-CA');
}
