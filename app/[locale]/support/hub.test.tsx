import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { support } from '@/lib/api/resources/support';
import type { FaqEntry } from '@/lib/api/schemas/support';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import ArticleLayout from '@/app/[locale]/articles/[slug]/layout';
import ArticlePageAlone from '@/app/[locale]/articles/[slug]/page';
import GuideLayout from '@/app/[locale]/support/guides/[slug]/layout';
import GuidePageAlone from '@/app/[locale]/support/guides/[slug]/page';
import { policyAt } from '@/tests/policy-at';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import SupportPage from './page';
import { inLayout } from '@/tests/in-layout';

const ArticlePage = inLayout(ArticleLayout, ArticlePageAlone);
const GuidePage = inLayout(GuideLayout, GuidePageAlone);

afterEach(() => vi.restoreAllMocks());

const renderHub = async (locale: string) => render(await SupportPage({ params: Promise.resolve({ locale }) }));

/** The one drawn list of cards (`1358:27945`) and of questions (`1330:72764`), each in its order. */
const CARDS = ['Đổi trả & bảo hành', 'Vận chuyển', 'Thanh toán', 'Bảo mật thông tin', 'Thành viên Vivimoon', 'Điều khoản điều kiện'];
const QUESTIONS = [
  'Đăng ký hội viên có mất phí không? Cách tham gia như thế nào?',
  'Hạng thành viên được xét dựa trên tiêu chí nào?',
  'Sau bao lâu thì hệ thống update tổng tiền mua hàng?',
  'Hạng thành viên có bị reset theo năm không?',
  'Đổi hàng hoặc trả hàng ảnh hưởng thế nào đến tích lũy và hạng thành viên?',
  'Ưu đãi sinh nhật áp dụng thế nào? Tôi có sửa được ngày sinh không?',
  'Điều kiện để được Freeship là gì?',
  'Làm sao để tra cứu hạng thành viên và lịch sử tích lũy?',
];

describe('the Support hub', () => {
  it('shows the title, the cards, the questions and the contact block as drawn, and nothing else', async () => {
    const { container } = await renderHub('vi');

    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual([
      'Hỗ trợ', 'Câu hỏi thường gặp', ...QUESTIONS, 'Cần hỗ trợ thêm?',
    ]);
    // The cards stand between the title and the questions; after them come the three contact links.
    expect(screen.getAllByRole('link').map((a) => a.textContent)).toEqual([
      ...CARDS, 'Hotline 0909.000.000', 'vivimoon@gmail.com', 'Chat Zalo / Messenger',
    ]);
    const lastCard = screen.getByRole('link', { name: CARDS[5] });
    const order = [screen.getByRole('heading', { level: 1 }), lastCard, screen.getByRole('heading', { name: 'Câu hỏi thường gặp' })];
    for (const [i, el] of order.slice(1).entries()) {
      expect(order[i].compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    // No search box, no order lookup form.
    expect(container.querySelector('form, input')).toBeNull();
    expect(container).not.toHaveTextContent(/Facebook|Instagram/);
  });

  it.each(locales)('opens the Policy page of every card (%s)', async (locale) => {
    const policies = await support.listHubPolicies();
    await renderHub(locale);
    const hrefs = policies.map((policy) => screen.getByRole('link', { name: policy.title[locale] }).getAttribute('href')!);
    cleanup();

    expect(hrefs).toHaveLength(CARDS.length);
    for (const [i, href] of hrefs.entries()) {
      render(await policyAt(href));
      expect(screen.getByRole('heading', { level: 1 }), href).toHaveTextContent(policies[i].title[locale]);
      cleanup();
    }
  });

  it.each(locales)('keeps the order of the Policies and the questions the reads return (%s)', async (locale) => {
    const policies = (await support.listHubPolicies()).toReversed();
    const entries = (await support.listFaqEntries()).toReversed();
    vi.spyOn(support, 'listHubPolicies').mockResolvedValue(policies);
    vi.spyOn(support, 'listFaqEntries').mockResolvedValue(entries);
    await renderHub(locale);

    expect(screen.getAllByRole('link').slice(0, policies.length).map((a) => a.textContent)).toEqual(policies.map((p) => p.title[locale]));
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(entries.map((e) => e.question[locale]));
  });

  it.each(locales)('starts with every question closed and opens each in place (%s)', async (locale) => {
    const user = userEvent.setup();
    const entries = await support.listFaqEntries();
    await renderHub(locale);

    for (const button of screen.getAllByRole('button')) expect(button).toHaveAttribute('aria-expanded', 'false');
    for (const entry of entries) {
      // Closed, the answer is in the page for the browser's own search to find and open, and not shown.
      const answer = screen.getByText(entry.answer[locale][0].text);
      expect(answer).not.toBeVisible();
      expect(answer.closest('[hidden]')).toHaveAttribute('hidden', 'until-found');
      await user.click(screen.getByRole('button', { name: entry.question[locale] }));
      for (const { text } of entry.answer[locale]) expect(screen.getByText(text)).toBeVisible();
    }
    // None of the drawn answers carries a link, so none shows an empty list of them.
    expect(screen.queryByRole('list', { name: getDictionary(locale).support.answerLinks })).not.toBeInTheDocument();
  });

  it.each(locales)('shows the links of an open answer, each opening its page (%s)', async (locale) => {
    const [entry] = await support.listFaqEntries();
    const [guide] = await support.listGuides();
    const links: FaqEntry['links'] = [
      { id: 'guide', href: `/support/guides/${guide.slug}`, label: { vi: 'Hướng dẫn', en: 'The guide' } },
      { id: 'article', href: '/articles/mau-lens-hop-tong-da-vang', label: { vi: 'Bài viết', en: 'The article' } },
    ];
    vi.spyOn(support, 'listFaqEntries').mockResolvedValue([{ ...entry, links }]);
    await renderHub(locale);
    await userEvent.click(screen.getByRole('button', { name: entry.question[locale] }));
    const list = within(screen.getByRole('list', { name: getDictionary(locale).support.answerLinks }));
    const hrefs = links.map((link) => list.getByRole('link', { name: link.label[locale] }).getAttribute('href')!);
    cleanup();

    expect(hrefs).toEqual(links.map((link) => `/${locale}${link.href}`));
    for (const [i, Page] of [GuidePage, ArticlePage].entries()) {
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(hrefs[i], { stripLocale: true })), hrefs[i]).toEqual({ viaDynamic: true });
      render(await Page({ params: Promise.resolve({ locale, slug: hrefs[i].split('/').at(-1)! }) }));
      expect(screen.getByRole('heading', { level: 1 }), hrefs[i]).toBeInTheDocument();
      cleanup();
    }
  });

  it('tells the paragraphs and the links of an answer apart by their ids, their content repeated', async () => {
    const [entry] = await support.listFaqEntries();
    const answer = [{ id: 'a', text: 'Như nhau' }, { id: 'b', text: 'Như nhau' }];
    const link = { href: '/support', label: { vi: 'Hỗ trợ', en: 'Support' } };
    vi.spyOn(support, 'listFaqEntries').mockResolvedValue([{ ...entry, answer: { vi: answer, en: answer }, links: [{ id: 'a', ...link }, { id: 'b', ...link }] }]);
    const complaint = vi.spyOn(console, 'error').mockImplementation(() => {});
    await renderHub('vi');
    expect(screen.getAllByText('Như nhau')).toHaveLength(2);
    expect(complaint).not.toHaveBeenCalled();
  });

  it.each(locales)('leaves the questions out whole when there is none, and the cards likewise (%s)', async (locale) => {
    vi.spyOn(support, 'listFaqEntries').mockResolvedValue([]);
    vi.spyOn(support, 'listHubPolicies').mockResolvedValue([]);
    await renderHub(locale);
    const { nav, support: t } = getDictionary(locale);

    expect(screen.getAllByRole('heading').map((h) => h.textContent)).toEqual([nav.support, t.contact.title]);
    // The contact block's list only.
    expect(screen.getAllByRole('list')).toHaveLength(1);
  });

  it.each([
    ['vi', 'Đội ngũ CSKH Vivimoon hỗ trợ 8:00 – 22:00 mỗi ngày.', 'Chat Zalo / Messenger'],
    ['en', 'The Vivimoon care team is here 8:00 – 22:00 every day.', 'Chat on Zalo / Messenger'],
  ] as const)('says when a person answers, starts the call and the message, and opens Zalo (%s)', async (locale, hours, chat) => {
    await renderHub(locale);
    const contact = within(screen.getByRole('region', { name: getDictionary(locale).support.contact.title }));

    expect(contact.getByText(hours)).toBeInTheDocument();
    expect(contact.getByRole('link', { name: 'Hotline 0909.000.000' })).toHaveAttribute('href', 'tel:0909000000');
    expect(contact.getByRole('link', { name: 'vivimoon@gmail.com' })).toHaveAttribute('href', 'mailto:vivimoon@gmail.com');
    expect(contact.getByRole('link', { name: chat })).toHaveAttribute('href', 'https://zalo.me/0909000000');
    expect(contact.getAllByRole('link')).toHaveLength(3);
  });

  it('is not found under an unknown locale', async () => {
    await expect(SupportPage({ params: Promise.resolve({ locale: 'fr' }) })).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
  });
});
