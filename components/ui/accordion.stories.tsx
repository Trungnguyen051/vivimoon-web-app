import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './accordion';

const meta = { title: 'UI/Accordion', component: Accordion } satisfies Meta<typeof Accordion>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use to show a short list of questions where the answer is hidden until asked; the first item starts open.
 *
 * @summary Accordion with one open and one closed item.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="bg-neutral-6 p-6">
      <Accordion defaultValue={['a']} className="max-w-md">
        <AccordionItem value="a">
          <AccordionTrigger>Open question</AccordionTrigger>
          <AccordionContent>The answer sits below the question.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>Closed question</AccordionTrigger>
          <AccordionContent>Hidden answer.</AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  ),
};
