import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { BodyBlocks } from './body-blocks';

const TEXT = 'Nội dung bài viết: giải thích vì sao người mới nên chọn lens có đường kính màu vừa phải, độ ẩm cao và tone màu gần mắt thật để đeo êm và trông tự nhiên.';

/**
 * The body of a reading page, drawn from its blocks. The words and the picture are the Article frames' own: `1091:1480` on
 * desktop, `1141:12773` on a phone (that one draws no picture between paragraphs; the look is its hero's).
 *
 * @summary A body with its three kinds of block, at 1440 and 375.
 */
const meta = {
  title: 'Commerce/BodyBlocks',
  component: BodyBlocks,
  parameters: { layout: 'fullscreen' },
  /** `-m-6` undoes the preview's padding; the column is a reading page's, 800 wide on desktop. */
  decorators: [(Story) => <div className="-m-6 px-4 py-6 lg:px-10"><div className="mx-auto max-w-200"><Story /></div></div>],
  args: {
    blocks: [
      { id: 'opening', kind: 'paragraph', text: TEXT },
      { id: 'gdia', kind: 'subheading', text: '1. Chọn GDIA vừa phải để mắt trông tự nhiên' },
      { id: 'gdia-text', kind: 'paragraph', text: TEXT },
      { id: 'gdia-picture', kind: 'picture', src: '/images/policies/returns-warranty.jpg', alt: 'Người mẫu đeo lens màu nâu' },
      { id: 'closing', kind: 'paragraph', text: TEXT },
    ],
  },
} satisfies Meta<typeof BodyBlocks>;
export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile', look: Record<'paragraph' | 'subheading' | 'picture', Record<string, string>>): Story => ({
  globals: { viewport: { value: viewport } },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByText(TEXT)[0]).toHaveStyle(look.paragraph);
    await expect(canvas.getByRole('heading', { level: 2 })).toHaveStyle(look.subheading);
    await expect(canvas.getByRole('img', { name: 'Người mẫu đeo lens màu nâu' })).toHaveStyle(look.picture);
  },
});

/** @summary Use to check a body on desktop: 18px grey text, a 28px display subheading, an 800 by 440 picture, 32px between blocks. */
export const Desktop: Story = at('desktop', {
  paragraph: { fontSize: '18px', lineHeight: '28px', color: 'rgb(89, 89, 89)' },
  subheading: { fontSize: '28px', lineHeight: '40px', color: 'rgb(26, 26, 26)' },
  picture: { width: '800px', height: '440px', borderRadius: '24px' },
});

/** @summary Use to check a body on a phone: 14px black text, an 18px subheading in the text font, a 343 by 220 picture, 12px between blocks. */
export const Mobile: Story = at('mobile', {
  paragraph: { fontSize: '14px', lineHeight: '20px', color: 'rgb(26, 26, 26)' },
  subheading: { fontSize: '18px', lineHeight: '28px', textWrap: 'wrap', color: 'rgb(26, 26, 26)' },
  picture: { width: '343px', height: '220px', borderRadius: '16px' },
});
