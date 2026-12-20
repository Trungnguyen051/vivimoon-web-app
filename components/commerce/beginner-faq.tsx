import { CardAccordion } from './card-accordion';

/**
 * "Lens này có êm không?" (spec #384): the lens's questions as the drawn accordion, the first open.
 * Desktop (1095:27938) draws no heading over it, so there the heading is read but not shown.
 *
 * @summary The product page's questions about wearing the lens; for the support centre's FAQ use its own page.
 */
export function BeginnerFaq({ title, entries }: {
  /** The section's heading, already in the page's language. */
  title: string;
  entries: { id: string; question: string; answer: string }[];
}) {
  return (
    <section aria-labelledby="beginner-faq-title" className="flex flex-col gap-4">
      <h2 id="beginner-faq-title" className="text-title-20 text-neutral-1 lg:sr-only">{title}</h2>
      <CardAccordion items={entries.map((e) => ({ id: e.id, title: e.question, body: e.answer }))} />
    </section>
  );
}
