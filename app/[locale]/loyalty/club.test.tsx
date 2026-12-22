import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { SPEND_TIERS } from '@/lib/api/resources/pricing/spend-tiers';
import { TIERS, type Tier } from '@/lib/api/schemas/loyalty';
import { formatPrice } from '@/lib/utils/format';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import ProductsHome from '../products/page';
import LoyaltyPage from './page';

/** The member club under the Loyalty Lookup (spec #466, #471, #473): reasons, tier table, moments, testimonials, join banner and FAQ. */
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

afterEach(() => { vi.restoreAllMocks(); });

describe('the member club on the Loyalty Lookup page', () => {
  it.each(locales)('comes under the form in the order of the frames, in %s', async (locale) => {
    const { loyaltyLookup, loyaltyClub } = await open(locale);
    const headings = screen.getAllByRole('heading').filter((h) => ['H1', 'H2'].includes(h.tagName)).map((h) => h.textContent);
    expect(headings).toEqual([
      loyaltyLookup.title,
      ...(['reasons', 'tiers', 'moments', 'testimonials', 'banner', 'faq'] as const).map((section) => loyaltyClub[section].title),
    ]);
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

  it('shows the four moments, each with its caption, in a row the keyboard can reach', async () => {
    await open();
    const row = within(screen.getByRole('region', { name: 'Vivimoon moments' })).getByRole('group', { name: 'Vivimoon moments' });
    expect(row).toHaveAttribute('tabindex', '0');
    expect(within(row).getAllByRole('figure').map(plain)).toEqual([
      'Makeup cùng Vivimoon', 'Quà sinh nhật lens 6 tháng', 'Lens trên mắt thật', 'Đổi màu mới – không lo',
    ]);
  });

  it('quotes the four drawn members twice, with the tier the desktop frame gives them', async () => {
    const { tiers } = await open();
    const cards = within(screen.getByRole('region', { name: 'Chia sẻ của hội viên' })).getAllByRole('figure').map(plain);
    const drawn = [
      ['Minh Anh', tiers.vilenser, '“Sinh nhật năm nay được tặng nguyên đôi lens 6 tháng, vào giỏ là tự về 0₫ luôn, không cần nhập mã gì cả”'],
      ['Thu Trang', tiers['vip-vilenser'], '“Đổi màu lens lần đầu mà không mất tích lũy, phần chênh lệch còn được cộng thêm. Rất yên tâm khi mua”'],
      ['Khánh Linh', tiers['svip-vilenser'], '“Chỉ cần nhập số điện thoại là xem được hạng và các đơn đang tạm tính, rõ ràng từng ngày.”'],
      ['Bảo Ngọc', tiers.vilenser, '“Giảm 10% tự động mỗi đơn nên mua combo nước nhỏ mắt kèm lens lúc nào cũng được freeship”'],
    ].map((parts) => parts.join(''));
    expect(cards).toEqual([...drawn, ...drawn]);
  });

  it('asks the eight questions of the frames, all closed until one is opened', async () => {
    await open();
    const faq = within(screen.getByRole('region', { name: 'FAQ – Câu hỏi thường gặp' }));
    const questions = faq.getAllByRole('button');
    expect(questions.map(plain)).toEqual([
      'Đăng ký hội viên có mất phí không? Cách tham gia như thế nào?',
      'Hạng thẻ được xét dựa trên tiêu chí nào?',
      'Sau bao lâu thì hệ thống update tổng tiền mua hàng?',
      'Hạng thẻ có bị reset theo năm không?',
      'Đổi hàng hoặc trả hàng ảnh hưởng thế nào đến tích lũy và hạng thẻ?',
      'Ưu đãi sinh nhật áp dụng thế nào? Tôi có sửa được ngày sinh không?',
      'Điều kiện để được Freeship là gì?',
      'Làm sao để tra cứu hạng thẻ và lịch sử tích lũy?',
    ]);
    for (const question of questions) expect(question).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(questions[3]);
    expect(questions.map((q) => q.getAttribute('aria-expanded') === 'true')).toEqual(questions.map((_, i) => i === 3));
    expect(faq.getByText(/cộng dồn trọn đời theo số điện thoại/)).toBeVisible();
  });

  it.each(locales)('answers with the figures of the tier table and the freeship threshold, in %s', async (locale) => {
    const { tiers, loyaltyClub } = await open(locale);
    const club = await mockLoyalty.club();
    const answer = async (id: string) => {
      const entry = club.faq.find((e) => e.id === id)!;
      await userEvent.click(screen.getByRole('button', { name: entry.question[locale] }));
      return screen.getByText(entry.answer[locale]).textContent!;
    };
    const criteria = await answer('tier');
    const birthday = await answer('birthday');
    for (const tier of club.tiers) {
      expect(criteria).toContain(`${tiers[tier.id]} ${formatPrice(tier.minSpend, 'VND', locale)}`);
      const offer = tier.birthdayOffer.kind === 'percent' ? `${tier.birthdayOffer.percent}%` : loyaltyClub.tiers.birthdayOffers[tier.birthdayOffer.kind];
      expect(birthday.toLowerCase()).toMatch(new RegExp(`${tiers[tier.id]}: [^;]*${offer}`.toLowerCase()));
    }
    const free = SPEND_TIERS.find((tier) => tier.reward === 'freeShipping')!;
    expect(await answer('freeship')).toContain(formatPrice(free.threshold, 'VND', locale));
  });

  it.each(['moments', 'testimonials', 'faq'] as const)('leaves %s out whole when the read has none', async (list) => {
    const club = await mockLoyalty.club();
    vi.spyOn(mockLoyalty, 'club').mockResolvedValue({ ...club, [list]: [] });
    const { loyaltyClub } = await open();
    expect(screen.queryByRole('region', { name: loyaltyClub[list].title })).not.toBeInTheDocument();
    expect(screen.queryByText(loyaltyClub[list].title)).not.toBeInTheDocument();
    for (const other of (['moments', 'testimonials', 'faq'] as const).filter((l) => l !== list)) {
      expect(screen.getByRole('region', { name: loyaltyClub[other].title })).toBeInTheDocument();
    }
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
