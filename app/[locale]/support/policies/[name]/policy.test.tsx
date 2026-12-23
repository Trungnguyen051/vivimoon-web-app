import { describe, it, expect } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { support } from '@/lib/api/resources/support';
import { policyNameSchema } from '@/lib/api/schemas/support';
import SupportPage from '@/app/[locale]/support/page';
import { SEGMENT_ROOT, resolveRoute } from '@/tests/route-tree';
import PolicyPage, { generateMetadata } from './page';

const props = (locale: string, name: string) => ({ params: Promise.resolve({ locale, name }) });

/** The titles the frames and the footer draw (spec #499): the hub's cards `1358:27945`, then the footer's two. */
const TITLES = {
  'returns-warranty': 'Đổi trả & bảo hành',
  shipping: 'Vận chuyển',
  payment: 'Thanh toán',
  privacy: 'Bảo mật thông tin',
  membership: 'Thành viên Vivimoon',
  terms: 'Điều khoản điều kiện',
  promotions: 'Chính sách khuyến mãi',
  complaints: 'Tiếp nhận & xử lý khiếu nại',
};

describe('the Policy pages', () => {
  it('open at each of the eight names, titled as drawn', async () => {
    expect([...policyNameSchema.options].sort()).toEqual(Object.keys(TITLES).sort());
    for (const name of policyNameSchema.options) {
      // One route for all: no name keeps a page of its own.
      expect(resolveRoute(SEGMENT_ROOT, ['support', 'policies', name]), name).toEqual({ viaDynamic: true });
      render(await PolicyPage(props('vi', name)));
      expect(screen.getByRole('heading', { level: 1 }), name).toHaveTextContent(TITLES[name]);
      cleanup();
    }
  });

  it.each(locales)('show the breadcrumb, one H1, the title bar and the document title for every name (%s)', async (locale) => {
    const dict = getDictionary(locale);
    for (const name of policyNameSchema.options) {
      const title = (await support.getPolicyByName(name))!.title[locale];
      const { container } = render(await PolicyPage(props(locale, name)));

      const crumbs = within(screen.getByRole('navigation', { name: dict.common.breadcrumb }));
      expect(crumbs.getByRole('link', { name: dict.nav.support })).toHaveAttribute('href', `/${locale}/support`);
      expect(crumbs.getByRole('link', { current: 'page' })).toHaveTextContent(title);
      expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([title]);
      // The phone's bar comes first and carries the title only: no arrow (spec #499, Departs from Figma row 4).
      const bar = container.querySelector('[data-slot="title-bar"]')!;
      expect(bar).toHaveTextContent(title);
      expect(bar.querySelector('a, button, svg')).toBeNull();
      expect(bar.compareDocumentPosition(crumbs.getByRole('list')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(await generateMetadata(props(locale, name))).toEqual({ title });
      cleanup();
    }
  });

  // What the shell does with the mark is `Shell/SiteShell`'s flush-footer story.
  it('mark themselves for the footer straight under them, as the frames draw', async () => {
    render(await PolicyPage(props('vi', 'returns-warranty')));
    expect(document.querySelector('[data-footer-flush]')).toContainElement(screen.getByRole('heading', { level: 1 }));
  });

  it.each(locales)('open the Support hub from the breadcrumb (%s)', async (locale) => {
    render(await PolicyPage(props(locale, 'shipping')));
    const href = screen.getByRole('link', { name: getDictionary(locale).nav.support }).getAttribute('href')!;
    cleanup();

    expect(href).toBe(`/${locale}/support`);
    render(await SupportPage({ params: Promise.resolve({ locale }) }));
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
  });

  it('show the returns text as Figma writes it, line for line, in one paragraph under the picture (1330:72498)', async () => {
    const { container } = render(await PolicyPage(props('vi', 'returns-warranty')));
    const paragraph = screen.getByText(/^Vivimoon mong muốn/);
    const lines = paragraph.textContent!.split('\n');

    expect(paragraph.tagName).toBe('P');
    expect(paragraph).toHaveClass('whitespace-pre-line');
    expect(lines).toHaveLength(25);
    expect(lines[0]).toBe('Vivimoon mong muốn mang lại trải nghiệm “WOW” cho mọi khách hàng — ngay cả sau khi đã mua và sử dụng sản phẩm.');
    // The two lines that state how long.
    expect(lines[1]).toBe('Vì vậy, nếu bạn chưa thật sự hài lòng, Vivimoon sẵn sàng hỗ trợ đổi hàng trong vòng 60 ngày, dù sản phẩm đã được sử dụng.');
    expect(lines[3]).toBe('Thời gian đổi hàng: Trong vòng 60 ngày kể từ ngày mua hàng.');
    expect(lines.at(-1)).toBe('Hoặc trực tiếp tại cửa hàng Vivimoon gần nhất.');
    // A body has no links: the hotline in it is plain text (Departs from Figma row 6).
    expect(paragraph.querySelector('a')).toBeNull();
    const picture = container.querySelector('img')!;
    expect(picture.compareDocumentPosition(paragraph) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it.each(locales)('show the breadcrumb and the title only while a Policy has no text (Departs from Figma row 22) (%s)', async (locale) => {
    const policies = await Promise.all(policyNameSchema.options.map(async (name) => (await support.getPolicyByName(name))!));
    const silent = policies.filter((policy) => !policy.body);
    expect(silent.length).toBeGreaterThan(0);
    for (const { name, title } of silent) {
      const { container } = render(await PolicyPage(props(locale, name)));
      // The phone's bar, the breadcrumb with its "›", the H1.
      expect(container.textContent, name).toBe(`${title[locale]}${getDictionary(locale).nav.support}  ›  ${title[locale]}${title[locale]}`);
      expect(container.querySelector('img'), name).toBeNull();
      cleanup();
    }
  });

  it('show the English reader an English returns text, line for line', async () => {
    render(await PolicyPage(props('en', 'returns-warranty')));
    const lines = screen.getByText(/^Vivimoon wants/).textContent!.split('\n');
    expect(lines).toHaveLength(25);
    expect(lines[1]).toBe('So if you are not truly satisfied, Vivimoon is happy to exchange it within 60 days, even if the product has been used.');
    expect(lines[3]).toBe('Exchange period: Within 60 days of the purchase date.');
    expect(lines.at(-1)).toBe('Or visit your nearest Vivimoon store.');
  });

  it('are not found under an unknown name or locale', async () => {
    for (const [locale, name] of [['vi', 'refunds'], ['en', 'toString'], ['fr', 'shipping']]) {
      await expect(PolicyPage(props(locale, name))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
      await expect(generateMetadata(props(locale, name))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
    }
  });
});
