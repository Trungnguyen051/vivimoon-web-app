import type { ReactNode } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

/** The kit's chevron set in the drawn 32px grey circle (1096:29931). */
const TOGGLE =
  '**:data-[slot=accordion-trigger-icon]:size-8 **:data-[slot=accordion-trigger-icon]:rounded-full **:data-[slot=accordion-trigger-icon]:bg-neutral-6 **:data-[slot=accordion-trigger-icon]:p-1 **:data-[slot=accordion-trigger-icon]:text-neutral-1';

/**
 * The product page's drawn accordion (1095:27938, 1129:4077, 1129:4055): white cards with a round
 * toggle, the open one outlined dark, the first open. Shared by "Lens này có êm không?" and the
 * description's texts on a phone.
 *
 * @summary Card-style accordion of the product page; for a plain list of sections use the kit's `Accordion`.
 */
export function FaqAccordion({ items }: {
  /** Each card's title and body, already in the page's language; `id` keys it. */
  items: { id: string; title: string; body: ReactNode }[];
}) {
  return (
    <Accordion defaultValue={[items[0]?.id]} className="gap-2">
      {items.map((item) => (
        <AccordionItem
          key={item.id}
          value={item.id}
          className="rounded-2xl border border-neutral-4 bg-white p-4 data-open:border-neutral-1 lg:px-6 lg:py-5"
        >
          <AccordionTrigger className={`items-center gap-4 py-0 text-body-18 text-neutral-1 lg:text-body-20 ${TOGGLE}`}>
            {item.title}
          </AccordionTrigger>
          <AccordionContent className="pt-2.5 pb-0 text-body-14 text-neutral-2 lg:text-body-18">{item.body}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

/**
 * "Lens này có êm không?" (spec #384): the lens's questions as the drawn accordion, the first open.
 * Desktop (1095:27938) draws no heading over it, so there the heading is read but not shown.
 *
 * @summary The product page's questions about wearing the lens; for the support centre's FAQ use its own page.
 */
export function BeginnerFaq({ title, entries }: {
  /** The section's heading, already in the page's language. */
  title: string;
  entries: { question: string; answer: string }[];
}) {
  return (
    <section aria-labelledby="beginner-faq-title" className="flex flex-col gap-4">
      <h2 id="beginner-faq-title" className="text-title-20 text-neutral-1 lg:sr-only">{title}</h2>
      <FaqAccordion items={entries.map((e, i) => ({ id: String(i), title: e.question, body: e.answer }))} />
    </section>
  );
}
