import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { ClubFaq } from './club-faq';

const { faq } = await mockLoyalty.club();
const { title } = getDictionary('vi').loyaltyClub.faq;

/**
 * The member club's eight questions, edge to edge with the page's gutter: desktop `1007:3155`, phone `1139:12041`. The answers
 * are provisional: Vivimoon owes the text. An empty list renders nothing.
 *
 * @summary The member club's FAQ, closed and with one answer open, at 1440 and 375.
 */
const meta = {
  title: 'Commerce/ClubFaq',
  component: ClubFaq,
  args: { title, entries: faq, locale: 'vi' },
  /** `-m-6` undoes the preview's padding: the section brings its own. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: title })).toBeVisible();
    await expect(canvas.getAllByRole('button').map((question) => question.getAttribute('aria-expanded'))).toEqual(faq.map(() => 'false'));
  },
} satisfies Meta<typeof ClubFaq>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use for the FAQ at 1440 (`1007:3155`): a 28px heading in the body font over eight closed cards, 16px questions. */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } } };
/** @summary Use for the FAQ on a phone (`1139:12041`): a 20px title heading, 18px questions. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };

const opened: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: faq[1].question.vi }));
    const answer = canvas.getByText(faq[1].answer.vi);
    await expect(answer).toBeVisible();
    // The kit's open card (`891:212`): a dark outline, the answer Body 14 in grey, on both widths.
    const { color, fontSize } = getComputedStyle(answer);
    await expect([color, fontSize, getComputedStyle(answer.closest('[data-slot=accordion-item]')!).borderColor]).toEqual(['rgb(89, 89, 89)', '14px', 'rgb(26, 26, 26)']);
    (document.activeElement as HTMLElement).blur();
  },
};
/** @summary Use for an open answer at 1440. No page frame draws it: the kit's open card `891:212` does. */
export const OpenDesktop: Story = { globals: { viewport: { value: 'desktop' } }, ...opened };
/** @summary Use for an open answer on a phone (the kit's `891:212`). */
export const OpenMobile: Story = { globals: { viewport: { value: 'mobile' } }, ...opened };
