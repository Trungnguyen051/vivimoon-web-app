import { describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { TIERS, type Tier } from '@/lib/api/schemas/loyalty';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import ProductsHome from '../products/page';
import LoyaltyPage from './page';

/** The member club under the Loyalty Lookup (spec #466, #471): reasons, tier table and join banner. */
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  unstable_rethrow: () => {},
  usePathname: () => '/vi/loyalty',
  useSearchParams: () => new URLSearchParams(),
  notFound: () => { throw new Error('NEXT_NOT_FOUND'); },
}));
// Nobody is signed in: the page's read of a member's own result finds no session.
vi.mock('@/lib/api/server-fetch', async () => {
  const { fail } = await import('@/tests/auth-popup');
  return { fetchViaSelf: async () => fail({ code: 'unauthorized', message: 'Sign in' }, 401) };
});

async function open(locale: Locale = 'vi') {
  render(await LoyaltyPage({ params: Promise.resolve({ locale }) }));
  return getDictionary(locale);
}

/** Every tier's row values as the frames write them (`1007:3034`), "đ" as "₫" (ADR 0040). */
const DRAWN: Record<Tier, [minSpend: string, discount: string, birthday: string]> = {
  thuong: ['0₫', '0%', 'Theo chương trình chung'],
  vilenser: ['1.500.000₫', '5%', 'Giảm 20%'],
  'vip-vilenser': ['5.000.000₫', '10%', 'Giảm 50%'],
  'svip-vilenser': ['10.000.000₫', '15%', 'Miễn phí'],
};
const plain = (el: Element) => el.textContent!.replace(/\s/g, ' ');

describe('the member club on the Loyalty Lookup page', () => {
  it.each(locales)('comes under the form as reasons, tiers and banner, in %s', async (locale) => {
    const { loyaltyLookup, loyaltyClub } = await open(locale);
    const headings = screen.getAllByRole('heading').filter((h) => ['H1', 'H2'].includes(h.tagName)).map((h) => h.textContent);
    expect(headings).toEqual([loyaltyLookup.title, loyaltyClub.reasons.title, loyaltyClub.tiers.title, loyaltyClub.banner.title]);
  });

  it('gives the four reasons in the words of the frames', async () => {
    await open();
    const section = within(screen.getByRole('region', { name: 'Tại sao nên tham gia Vivimoon Club?' }));
    expect(section.getAllByRole('listitem').map(plain)).toEqual([
      'Tự động tích điểmTự động trở thành hội viên ngay khi có đơn giao thành công — không cần đăng ký',
      'Giảm giá mỗi đơn hàngGiảm 5% – 15% trên mọi đơn theo hạng thẻ, tự động trừ khi thanh toán',
      'Quà sinh nhật hàng nămĐặc quyền cho 01 đôi lens 6 tháng: giảm 20%, 50% hoặc tặng miễn phí',
      'Tích lũy trọn đờiCộng dồn điểm theo số điện thoại đến trọn đời',
    ]);
  });

  it('tables what every tier needs and gives, under its settled name', async () => {
    const { tiers } = await open();
    const [header, ...rows] = within(screen.getByRole('table', { name: 'Tất cả hạng thẻ' })).getAllByRole('row');
    expect(within(header).getAllByRole('columnheader').map(plain)).toEqual(['Thường', 'Vilenser', 'Vip Vilenser', 'SVip Vilenser']);
    expect(TIERS.map((tier) => tiers[tier])).toEqual(['Thường', 'Vilenser', 'Vip Vilenser', 'SVip Vilenser']);
    expect(rows.map((row) => plain(within(row).getByRole('rowheader')))).toEqual([
      'Mức chi tiêu tối thiểu (*)', 'Giảm giá mọi đơn hàngTự động trừ tại giỏ hàng', 'Ưu đãi sinh nhậtÁp dụng cho 01 đôi lens 6 tháng',
    ]);
    for (const [i, row] of rows.entries()) expect(within(row).getAllByRole('cell').map(plain)).toEqual(TIERS.map((tier) => DRAWN[tier][i]));
  });

  it("says the same on the phone's cards, in a row the keyboard can reach", async () => {
    const { tiers } = await open();
    const row = screen.getByRole('group', { name: 'Tất cả hạng thẻ' });
    expect(row).toHaveAttribute('tabindex', '0');
    const cards = within(row).getAllByRole('heading', { level: 3 }).map((h) => h.parentElement!);
    expect(cards.map((card) => within(card).getByRole('heading').textContent)).toEqual(TIERS.map((tier) => tiers[tier]));
    for (const [i, tier] of TIERS.entries()) expect(within(cards[i]).getAllByRole('definition').map(plain)).toEqual(DRAWN[tier]);
  });

  it.each(locales)('opens Products Home from the first button, in %s', async (locale) => {
    const { loyaltyClub, home } = await open(locale);
    const href = screen.getByRole('link', { name: loyaltyClub.banner.shop }).getAttribute('href')!;
    expect(resolveRoute(SEGMENT_ROOT, pathSegments(href, { stripLocale: true }))).toEqual({ viaDynamic: false });
    // Followed: the only page at that address, under the shopper's own locale.
    expect(href).toBe(`/${locale}/products`);
    cleanup();
    render(await ProductsHome({ params: Promise.resolve({ locale }) }));
    expect(screen.getByRole('heading', { level: 2, name: home.moments.title })).toBeInTheDocument();
  });

  it('goes back to the form, with focus in its field, from the second', async () => {
    const { auth, loyaltyClub } = await open();
    const scrolled: Element[] = [];
    // jsdom has none to spy on.
    Element.prototype.scrollIntoView = function () { scrolled.push(this); };
    await userEvent.click(screen.getByRole('button', { name: loyaltyClub.banner.lookUp }));
    const field = screen.getByRole<HTMLInputElement>('textbox', { name: auth.phone });
    expect(field).toHaveFocus();
    expect(scrolled).toEqual([field.form]);
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  });
});
