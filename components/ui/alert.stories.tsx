import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { AlertCircle, CheckCircle } from '@untitledui/icons';
import { Alert, AlertDescription, AlertTitle } from './alert';

const meta = { title: 'UI/Alert', component: Alert } satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use to compare the default and destructive tones when choosing how to report a state inline.
 *
 * @summary Default and destructive alerts with icon, title and description.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="flex max-w-md flex-col gap-4 bg-neutral-6 p-6">
      <Alert>
        <CheckCircle />
        <AlertTitle>Default alert</AlertTitle>
        <AlertDescription>Something worth knowing.</AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <AlertCircle />
        <AlertTitle>Destructive alert</AlertTitle>
        <AlertDescription>Something went wrong.</AlertDescription>
      </Alert>
    </div>
  ),
};
