import { describe, expect, it } from 'vitest';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

/**
 * The storefront's own copy states no return or warranty window: the only promise a shopper reads is the Policy's, which is content
 * the backend owns (ADR 0032, spec #499). How long a refund takes to arrive is not one. A string that names both a number of days or months, or a placeholder for it, and a return or warranty is one.
 */
const WINDOW = /(?:\d+|\{\w+\})[\s-]*(?:ngày|tháng|days?|months?)/i;
const PROMISE = /đổi|trả hàng|bảo hành|return|exchange|warranty|defect/i;
const states = (text: string) => WINDOW.test(text) && PROMISE.test(text);

const strings = (value: unknown, path = ''): [string, string][] =>
  typeof value === 'string'
    ? [[path, value]]
    : value && typeof value === 'object'
      ? Object.entries(value).flatMap(([key, child]) => strings(child, `${path}.${key}`))
      : [];

describe('one promise', () => {
  it.each(locales)('no dictionary string states a return or warranty window (%s)', (locale) => {
    const all = strings(getDictionary(locale), locale);
    expect(all.length).toBeGreaterThan(100);
    expect(all.filter(([, text]) => states(text))).toEqual([]);
  });

  it('finds the sentences the site used to state', () => {
    for (const old of [
      'Đổi 1–1 miễn phí trong 15 ngày kể từ khi nhận hàng, áp dụng lens khoá ẩm & lens cho mắt thở',
      'Đổi trả trong {count} ngày',
      'Free 1-for-1 exchange within 15 days of delivery, for moisture-lock and breathable lenses',
      'Lens lỗi do nhà sản xuất được đổi mới trong 30 ngày, kèm ảnh chụp tem và vỉ.',
      'Manufacturing defects are replaced within 30 days, with a photo of the seal and blister.',
    ]) expect(states(old), old).toBe(true);
  });
});
