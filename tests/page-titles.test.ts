import { readFileSync } from 'node:fs';
import { describe, it, expect, vi } from 'vitest';
import { locales } from '@/lib/i18n/config';
import { catalog } from '@/lib/api/resources/catalog';
import { editorial } from '@/lib/api/resources/editorial';
import { support } from '@/lib/api/resources/support';
import { SEGMENT_ROOT } from './route-tree';
import { sourceFiles, withoutComments } from './source-files';

// An order that exists, for the two pages that ask for one before they name themselves.
const { fetchViaSelf } = vi.hoisted(() => ({ fetchViaSelf: vi.fn(async () => Response.json({ ok: true, data: {} })) }));
vi.mock('@/lib/api/server-fetch', () => ({ fetchViaSelf }));

/**
 * Every page names itself through the one helper (`lib/seo/page-metadata.ts`, spec #526): without it a page falls back to the
 * site's own title, and a private one is left open to search engines. Walks the pages as the page transition guard does.
 */
const FACTORY = 'components/layout/empty-titled-page.tsx';
const read = (path: string) => withoutComments(readFileSync(path, 'utf8'));
const pages = sourceFiles(SEGMENT_ROOT).filter((path) => path.endsWith('/page.tsx'));

/** The catch-all only throws `notFound()`, and the retired addresses only redirect: no tab ever shows them. `account/page.tsx` redirects too, but signed out its address answers 200 with its own title. */
const RENDERS_NOTHING = [
  '[...rest]/page.tsx', '(auth)/forgot-password/page.tsx', '(auth)/sign-in/page.tsx', '(auth)/sign-up/page.tsx',
  'support/faq/page.tsx',
].map((page) => `${SEGMENT_ROOT}/${page}`);

const callsHelper = (source: string) =>
  /from '@\/lib\/seo\/page-metadata'/.test(source) && /\b(?:fixedPageMetadata|pageMetadata)\(/.test(source);
const exportsMetadata = (source: string) => /export (?:async function|const) generateMetadata\b|export \{ generateMetadata \}/.test(source);

describe('every page gets its title from the helper', () => {
  it('finds the pages', () => {
    expect(pages.length).toBeGreaterThan(30);
  });

  it('the empty titled pages get it from their factory', () => {
    expect(callsHelper(read(FACTORY))).toBe(true);
  });

  it.each(RENDERS_NOTHING)('%s returns nothing, so it needs no title', (path) => {
    expect(pages).toContain(path);
    expect(read(path)).toMatch(/export default (?:async )?function \w+\(.*\):\s*(?:never|Promise<never>)\s*\{/);
  });

  it.each(pages.filter((path) => !RENDERS_NOTHING.includes(path)))('%s', (path) => {
    const source = read(path);
    expect(exportsMetadata(source), 'exports no generateMetadata').toBe(true);
    expect(callsHelper(source) || /generateMetadata \} = emptyTitledPage\(/.test(source), 'does not use the helper').toBe(true);
  });

  it.each(sourceFiles('app').filter((path) => /\/(?:page|layout|not-found)\.tsx$/.test(path)))(
    '%s writes no robots mark, canonical address or fixed metadata of its own',
    (path) => {
      expect(read(path)).not.toMatch(/\brobots:|\balternates:|\bcanonical:|export const metadata\b/);
    },
  );
});

/** The words of spec #526, "Title texts"; the pages it leaves "as today" have their own tests, and Search too. Home shows the site's title. */
const TITLES: Record<string, [vi: string | undefined, en: string | undefined, params?: Record<string, string>]> = {
  home: [undefined, undefined],
  products: ['Sản phẩm', 'Products'],
  'collection/[slug]': ['Tất cả mẫu lens', 'All lenses', { slug: 'all-lenses' }],
  'product/[slug]': ['Aqua Daily Clear', 'Aqua Daily Clear', { slug: 'aqua-daily-clear' }],
  'articles/(list)': ['Kiến thức', 'Knowledge'],
  'articles/[slug]': ['5 màu lens phù hợp nhất với tông da vàng Việt Nam 2025', 'The 5 lens colours that suit warm Vietnamese skin tones best in 2025', { slug: 'mau-lens-hop-tong-da-vang' }],
  support: ['Hỗ trợ', 'Support'],
  'support/guides/[slug]': ['Cách đeo và tháo lens cho người mới', 'How to put in and take out lenses, for first-timers', { slug: 'cach-deo-va-thao-lens' }],
  cart: ['Giỏ hàng', 'Your Cart'],
  'checkout/(flow)': ['Đặt hàng', 'Checkout'],
  'checkout/(flow)/qr/[code]': ['Thanh toán', 'Payment', { code: 'VVM-SEED0001' }],
  'checkout/success': ['Đặt hàng thành công!', 'Order placed!'],
  'orders/track': ['Tra cứu đơn hàng', 'Track order'],
  'account/profile': ['Tài khoản của tôi', 'My account'],
  'account/orders/(list)': ['Lịch sử đơn hàng', 'Order history'],
  'account/orders/[id]': ['Đơn hàng', 'Order', { id: 'order-seed-1' }],
  'account/vouchers': ['Ví Voucher', 'Voucher Wallet'],
  'account/addresses': ['Sổ địa chỉ', 'Address book'],
  'account/favorites': ['Yêu thích', 'Favorites'],
};

describe('each page is named as the spec writes it', () => {
  it.each(Object.entries(TITLES))('%s', async (route, [vietnamese, english, params]) => {
    const { generateMetadata } = await import(/* @vite-ignore */ `../app/[locale]/${route}/page.tsx`);
    for (const locale of locales) {
      const { title } = await generateMetadata({ params: Promise.resolve({ locale, ...params }), searchParams: Promise.resolve({}) });
      expect(title, locale).toBe(locale === 'vi' ? vietnamese : english);
    }
  });

  it.each([...Object.entries(TITLES).map(([route, [, , params]]) => [route, params] as const), ['search', {}] as const])(
    '%s is not found under a language that does not exist', async (route, params) => {
      const { generateMetadata } = await import(/* @vite-ignore */ `../app/[locale]/${route}/page.tsx`);
      await expect(generateMetadata({ params: Promise.resolve({ locale: 'fr', ...params }), searchParams: Promise.resolve({}) }))
        .rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
    },
  );

  it.each([
    ['checkout/(flow)/qr/[code]', 'generateMetadata'], ['checkout/(flow)/qr/[code]', 'default'], ['account/orders/[id]', 'generateMetadata'],
  ])('%s: an order that does not exist is the 404 (%s)', async (route, part) => {
    fetchViaSelf.mockResolvedValueOnce(Response.json({ ok: false, error: { code: 'not_found', message: 'no order' } }, { status: 404 }));
    const page = await import(/* @vite-ignore */ `../app/[locale]/${route}/page.tsx`);
    await expect(page[part]({ params: Promise.resolve({ locale: 'vi', code: 'VVM-NOSUCH', id: 'no-such-order' }) }))
      .rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  });

  it('an order that cannot be read keeps its name and stays out of search engines', async () => {
    fetchViaSelf.mockResolvedValueOnce(Response.json({ ok: false, error: { code: 'server', message: 'down' } }));
    const { generateMetadata } = await import('../app/[locale]/account/orders/[id]/page');
    expect(await generateMetadata({ params: Promise.resolve({ locale: 'vi', id: 'order-seed-1' }) }))
      .toEqual({ title: 'Đơn hàng', robots: { index: false, follow: false } });
  });
});

/** These pages read a thing to name themselves. */
const NAMED_BY_A_READ = [
  ['product/[slug]', catalog, 'getProductBySlug'],
  ['collection/[slug]', catalog, 'getCollection'],
  ['articles/[slug]', editorial, 'getArticleBySlug'],
  ['support/guides/[slug]', support, 'getGuideBySlug'],
  ['support/policies/[name]', support, 'getPolicyByName'],
] as const;

describe.each(NAMED_BY_A_READ)('%s, naming itself by a read', (route, resource, method) => {
  const props = (locale: string) => ({ params: Promise.resolve({ locale, slug: 'no-such-thing', name: 'no-such-thing' }) });

  it.each(locales)('a failed read leaves the site its title (%s)', async (locale) => {
    const { generateMetadata } = await import(/* @vite-ignore */ `../app/[locale]/${route}/page.tsx`);
    const down = new Error('down');
    const read = vi.spyOn(resource as unknown as Record<string, () => Promise<unknown>>, method).mockRejectedValueOnce(down);
    const log = vi.spyOn(console, 'error').mockImplementationOnce(() => {});
    // No title and no mark of its own: the root layout's default title and mark stand, in the page's language.
    expect(await generateMetadata(props(locale))).toEqual({});
    expect(log).toHaveBeenCalledExactlyOnceWith('Page name read failed', down);
    log.mockRestore();
    read.mockRestore();
  });

  it('a thing that does not exist is still the 404', async () => {
    const { generateMetadata } = await import(/* @vite-ignore */ `../app/[locale]/${route}/page.tsx`);
    await expect(generateMetadata(props('vi'))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  });
});
