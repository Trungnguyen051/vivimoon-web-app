import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Calendar } from '@untitledui/icons';
import { Field, FieldDescription, FieldError, FieldLabel } from './field';
import { Input } from './input';

/**
 * Mirrors the kit's "Input" set (#273): Default / Error / Disabled, each empty (hint), focused
 * (the kit's "Variant4") and filled, with a title, a trailing icon and an info line. Rows on
 * Neutral/06; the Mobile story is the same set at 375.
 */
const meta = { title: 'UI/Input', component: Input } satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

const FOCUSED = '[&_input]:border-neutral-1';

function Cell({ id, state, mode }: { id: string; state: 'default' | 'error' | 'disabled'; mode: 'empty' | 'focused' | 'filled' }) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>Title</FieldLabel>
      <Input
        id={id}
        icon={<Calendar />}
        placeholder="Hint"
        defaultValue={mode === 'filled' ? 'Hint' : undefined}
        aria-invalid={state === 'error' || undefined}
        disabled={state === 'disabled'}
        className={mode === 'focused' ? FOCUSED : undefined}
      />
      {state === 'default' ? <FieldDescription>Info</FieldDescription> : <FieldError>Info</FieldError>}
    </Field>
  );
}

function Grid({ prefix }: { prefix: string }) {
  const states = ['default', 'error', 'disabled'] as const;
  const modes = ['empty', 'focused', 'filled'] as const;
  return (
    <>
      {modes.map((mode) =>
        (mode === 'focused' ? states.slice(0, 2) : states).map((state) => <Cell key={`${mode}-${state}`} id={`${prefix}-${mode}-${state}`} state={state} mode={mode} />)
      )}
    </>
  );
}

export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="grid grid-cols-3 gap-6 bg-neutral-6 p-6">
      <Grid prefix="d" />
    </div>
  ),
};

export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => (
    <div className="grid gap-4 bg-neutral-6 p-4">
      <Grid prefix="m" />
    </div>
  ),
};
