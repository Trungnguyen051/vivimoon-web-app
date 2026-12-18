import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { AnnouncementBar } from './announcement-bar';
import { getDictionary } from '@/lib/i18n/dictionaries';

/** Mirrors the bar's frames (#331): three claims at 1440 (1095:7806), free shipping alone at 375 (1157:42580). */
const claims = getDictionary('vi').announcement;

/** `-m-6` cancels the preview's padding, so the bar spans the frame's width as it does on the page. */
function Frame({ width }: { width: number }) {
  return (
    <div data-screenshot-width={width} className="-m-6">
      <AnnouncementBar claims={claims} />
    </div>
  );
}

const meta = { title: 'Layout/AnnouncementBar', component: AnnouncementBar, args: { claims } } satisfies Meta<typeof AnnouncementBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = { render: () => <Frame width={1440} /> };
export const Mobile: Story = { render: () => <Frame width={375} /> };
