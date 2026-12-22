import type { ReactNode } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { cn } from '@/lib/utils/cn';

/** The kit's chevron, 1.5px thick as drawn, in its 32px grey circle (1096:29931). */
const TOGGLE =
  '**:data-[slot=accordion-trigger-icon]:stroke-[1.5] **:data-[slot=accordion-trigger-icon]:size-8 **:data-[slot=accordion-trigger-icon]:rounded-full **:data-[slot=accordion-trigger-icon]:bg-neutral-6 **:data-[slot=accordion-trigger-icon]:p-1 **:data-[slot=accordion-trigger-icon]:text-neutral-1';

/**
 * The kit's "FAQ item" cards (`891:219`): white, with a round toggle, the open one outlined dark. On the product page the first
 * is open (1095:27938, 1129:4077, 1129:4055): "Lens này có êm không?" and the description's texts on a phone. The Loyalty Lookup's
 * FAQ (1007:3155, 1139:12041) is `closed` and `compact`.
 *
 * @summary Card-style accordion of the product page and the member club; for a plain list of sections use the kit's `Accordion`.
 */
export function CardAccordion({ items, closed = false, compact = false }: {
  /** Each card's title and body, already in the page's language; `id` keys it. */
  items: { id: string; title: string; body: ReactNode }[];
  /** Start with every card closed (1007:3155), where the product page opens the first (1095:27938). */
  closed?: boolean;
  /** Keep the kit's Device=Mobile card on desktop, 16px titles over 14px bodies (1007:3155), where the product page has its Desktop one (1095:27938). */
  compact?: boolean;
}) {
  return (
    <Accordion defaultValue={closed ? [] : [items[0]?.id]} className={cn('gap-2', compact && 'lg:gap-2.5')}>
      {items.map((item) => (
        <AccordionItem
          key={item.id}
          value={item.id}
          className={cn('rounded-[16px] border border-neutral-4 bg-white p-4 data-open:border-neutral-1', !compact && 'lg:px-6 lg:py-5')}
        >
          {/* `border-0`: the kit part's own 1px border would make the card 2px taller than drawn. */}
          <AccordionTrigger className={cn('items-center gap-4 border-0 py-0 text-body-18 text-neutral-1', compact ? 'lg:text-body-16' : 'lg:text-body-20', TOGGLE)}>
            {item.title}
          </AccordionTrigger>
          <AccordionContent className={cn('pt-2.5 pb-0 text-body-14 text-neutral-2', !compact && 'lg:text-body-18')}>{item.body}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
