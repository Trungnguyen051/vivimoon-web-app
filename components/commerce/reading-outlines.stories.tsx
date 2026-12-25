import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { ArticleOutline, EmptyTitledOutline, GuideOutline, KnowledgeOutline, PolicyOutline, SearchOutline } from './reading-outlines';

const OUTLINES = { search: SearchOutline, knowledge: KnowledgeOutline, article: ArticleOutline, guide: GuideOutline, policy: PolicyOutline, titleOnly: EmptyTitledOutline, longTitleOnly: () => <EmptyTitledOutline isLong /> };
type Args = { page: keyof typeof OUTLINES };

/**
 * What stands on Search and the reading pages between a tap and the page's answer, each part the size of what replaces it. The title
 * and the picture above it are the layout's and are there already, so no outline draws them. The outlines take no data and send no event.
 *
 * @summary The loading screens of Search and the reading pages, each at 1440 and 375.
 */
const meta = {
  title: 'Commerce/ReadingOutlines',
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true } },
  /** `-m-6` undoes the preview's padding, so the outline has the screen's full width, as the page does. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  render: ({ page }) => {
    const Outline = OUTLINES[page];
    return <Outline />;
  },
  play: async ({ canvasElement, args }) => {
    const greys = [...canvasElement.querySelectorAll('[data-slot="skeleton"]')].filter((grey) => grey.checkVisibility());
    await expect(greys.length).toBeGreaterThanOrEqual(args.page.endsWith('itleOnly') ? 1 : 15);
    // Gone on a phone while the address narrows the list: here it does not.
    if (args.page === 'knowledge') await expect(canvasElement.querySelector('.bg-primary-1')).toBeVisible();
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { globals: { viewport: { value: 'desktop' } } } as const;
const mobile = { globals: { viewport: { value: 'mobile' } } } as const;

/** @summary Search, 1440: the tabs, a row of four lenses and three Articles. */
export const SearchDesktop: Story = { args: { page: 'search' }, ...desktop };
/** @summary Search, 375: the tabs, lenses two a row, then Articles one a row. */
export const SearchMobile: Story = { args: { page: 'search' }, ...mobile };
/** @summary The Knowledge list, 1440: the Makeup Looks, then cards three a row. */
export const KnowledgeDesktop: Story = { args: { page: 'knowledge' }, ...desktop };
/** @summary The Knowledge list, 375: the Makeup Looks, then rows. */
export const KnowledgeMobile: Story = { args: { page: 'knowledge' }, ...mobile };
/** @summary An Article, 1440: its text, then three related Articles as cards. */
export const ArticleDesktop: Story = { args: { page: 'article' }, ...desktop };
/** @summary An Article, 375: its text, then three related Articles as rows. */
export const ArticleMobile: Story = { args: { page: 'article' }, ...mobile };
/** @summary A Guide, 1440: steps, each a picture beside its text. */
export const GuideDesktop: Story = { args: { page: 'guide' }, ...desktop };
/** @summary A Guide, 375: steps, each a picture above its text. */
export const GuideMobile: Story = { args: { page: 'guide' }, ...mobile };
/** @summary A Policy, 1440: its text. */
export const PolicyDesktop: Story = { args: { page: 'policy' }, ...desktop };
/** @summary A Policy, 375: its text. */
export const PolicyMobile: Story = { args: { page: 'policy' }, ...mobile };
/** @summary The Makeup Looks page and the accessories, 1440: a title. */
export const TitleOnlyDesktop: Story = { args: { page: 'titleOnly' }, ...desktop };
/** @summary The accessories, 375: a title. */
export const TitleOnlyMobile: Story = { args: { page: 'titleOnly' }, ...mobile };
/** @summary The Makeup Looks page, 375: a title of two lines. */
export const LongTitleOnlyMobile: Story = { args: { page: 'longTitleOnly' }, ...mobile };
