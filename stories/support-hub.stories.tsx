import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, spyOn, userEvent, within } from 'storybook/test';
import SupportPage from '@/app/[locale]/support/page';
import { support } from '@/lib/api/resources/support';

/**
 * The Support hub as the server renders it, read from the mock: the title, a card for each of six Policies, the eight questions
 * and the contact block. Frames `1330:72364` (desktop) and `1358:27898` (phone); an open question is the kit's `891:212`.
 *
 * @summary The Support hub with every question closed, one open, an answer with a link, and no question, at 1440 and 375.
 */
const meta = {
  title: 'Support/SupportHub',
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
  /** `-m-6` undoes the preview's padding, so the page has the screen's full width, its own gutter only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const DARK = 'rgb(26, 26, 26)';
const FIRST = 'Đăng ký hội viên có mất phí không? Cách tham gia như thế nào?';

/** The hub at a width. `play` checks what a state adds; `prepare` changes what a read returns, before the page is rendered. */
const at = (viewport: 'desktop' | 'mobile', play?: (canvas: ReturnType<typeof within>) => Promise<void>, prepare?: () => void | Promise<void>): Story => ({
  globals: { viewport: { value: viewport } },
  loaders: [async () => {
    await prepare?.();
    return { page: await SupportPage({ params: Promise.resolve({ locale: 'vi' }) }) };
  }],
  render: (_, { loaded }) => <div>{loaded.page}</div>,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const phone = viewport === 'mobile';
    await expect(canvas.getByRole('heading', { level: 1, name: 'Hỗ trợ' })).toHaveStyle({ fontSize: phone ? '32px' : '64px', color: DARK });

    // Two cards to a row on a phone, three on desktop with an arrow beside the title.
    const cards = canvas.getAllByRole('link', { name: /^(Đổi trả|Vận chuyển|Thanh toán|Bảo mật|Thành viên|Điều khoản)/ });
    await expect(new Set(cards.map((card) => card.getBoundingClientRect().left)).size).toBe(phone ? 2 : 3);
    for (const card of cards) {
      const [icon, arrow] = card.querySelectorAll('svg');
      await expect(icon.parentElement).toHaveStyle({ backgroundColor: 'rgb(153, 126, 79)', color: 'rgb(255, 255, 255)' });
      if (phone) await expect(arrow).not.toBeVisible();
      else await expect(arrow).toBeVisible();
    }

    const contact = canvas.getByRole('region', { name: 'Cần hỗ trợ thêm?' });
    await expect(contact).toHaveStyle({ backgroundColor: 'rgb(244, 240, 232)' });
    await expect(canvas.getByRole('link', { name: 'Hotline 0909.000.000' })).toHaveStyle({ color: 'rgb(107, 79, 29)', fontSize: phone ? '14px' : '16px' });
    const chat = canvas.queryByRole('link', { name: 'Chat Zalo / Messenger' });
    if (phone) await expect(chat).toBeVisible();
    else await expect(chat).not.toBeInTheDocument();

    if (play) await play(canvas);
    else for (const question of canvas.getAllByRole('button')) await expect(question).toHaveAttribute('aria-expanded', 'false');
  },
});

/** Opens the first question and waits for its answer. */
const openFirst = async (canvas: ReturnType<typeof within>) => {
  const question = canvas.getByRole('button', { name: FIRST });
  await userEvent.click(question);
  await expect(question).toHaveAttribute('aria-expanded', 'true');
  await expect(question.closest('[data-slot=accordion-item]')).toHaveStyle({ borderColor: DARK });
  await expect(await canvas.findByText(/^Không mất phí\./)).toHaveStyle({ color: 'rgb(89, 89, 89)', fontSize: '14px' });
  // Drawn without the keyboard's focus ring.
  question.blur();
};

/** An answer that points at a Guide: none of the drawn ones does. */
const withLink = async () => {
  const [first, ...rest] = await support.listFaqEntries();
  const link = { id: 'guide', href: '/support/guides/cach-deo-va-thao-lens', label: { vi: 'Cách đeo và tháo lens cho người mới', en: 'How to put in and take out lenses' } };
  spyOn(support, 'listFaqEntries').mockResolvedValue([{ ...first, links: [link] }, ...rest]);
};
const seeLink = async (canvas: ReturnType<typeof within>) => {
  await openFirst(canvas);
  await expect(canvas.getByRole('link', { name: 'Cách đeo và tháo lens cho người mới' })).toHaveAttribute('href', '/vi/support/guides/cach-deo-va-thao-lens');
};

const noEntries = () => { spyOn(support, 'listFaqEntries').mockResolvedValue([]); };
const seeNone = async (canvas: ReturnType<typeof within>) => {
  await expect(canvas.queryByRole('heading', { name: 'Câu hỏi thường gặp' })).not.toBeInTheDocument();
  await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
};

/** @summary The hub on desktop as it opens, every question closed (1330:72364). */
export const Desktop: Story = at('desktop');
/** @summary The hub on a phone as it opens, every question closed (1358:27898). */
export const Mobile: Story = at('mobile');
/** @summary The first question open on desktop: its card outlined dark, the answer under it (891:212). */
export const QuestionOpenDesktop: Story = at('desktop', openFirst);
/** @summary The first question open on a phone. */
export const QuestionOpenMobile: Story = at('mobile', openFirst);
/** @summary An open answer that carries a link, on desktop: the link stands under the text. Not drawn. */
export const AnswerWithLinkDesktop: Story = at('desktop', seeLink, withLink);
/** @summary An open answer that carries a link, on a phone. Not drawn. */
export const AnswerWithLinkMobile: Story = at('mobile', seeLink, withLink);
/** @summary The hub when the read returns no question, on desktop: the section is left out, heading included. */
export const NoQuestionsDesktop: Story = at('desktop', seeNone, noEntries);
/** @summary The hub when the read returns no question, on a phone. */
export const NoQuestionsMobile: Story = at('mobile', seeNone, noEntries);
