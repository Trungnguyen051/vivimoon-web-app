import type { ReactNode } from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { cn } from '@/lib/utils/cn';

/** The kit's chevron in its 32px grey circle (1096:29931). */
const TOGGLE =
  '**:data-[slot=accordion-trigger-icon]:size-8 **:data-[slot=accordion-trigger-icon]:rounded-full **:data-[slot=accordion-trigger-icon]:bg-neutral-6 **:data-[slot=accordion-trigger-icon]:p-1 **:data-[slot=accordion-trigger-icon]:text-neutral-1';

/**
 * The kit's "FAQ item" cards (`891:219`): white, with a round toggle, the open one outlined dark. On the product page the first
 * is open (1095:27938, 1129:4077, 1129:4055): "Lens này có êm không?" and the description's texts on a phone. The Loyalty Lookup's
 * FAQ (1007:3155, 1139:12041) and the Support hub's (1330:72764, 1358:27977) are the `club` variant.
 *
 * @summary Card-style accordion of the product page, the member club and the Support hub; for a plain list of sections use the kit's `Accordion`.
 */
export function CardAccordion({ items, variant = 'product', hiddenUntilFound }: {
  /** Each card's title and body, already in the page's language; `id` keys it. */
  items: { id: string; title: string; body: ReactNode }[];
  /**
   * `product` opens the first card and draws the kit's Desktop card at 1440, 20px titles over 18px bodies (1095:27938). `club`
   * starts with every card closed and keeps the kit's Mobile card there, 16px over 14px: the Loyalty Lookup (1007:3155) and
   * the Support hub (1330:72764).
   */
  variant?: 'product' | 'club';
  /** Keeps a closed body in the page's HTML, where the browser's own search finds it and opens its card. The Support hub's answers do. */
  hiddenUntilFound?: boolean;
}) {
  const club = variant === 'club';
  return (
    <Accordion hiddenUntilFound={hiddenUntilFound} defaultValue={club ? [] : [items[0]?.id]} className={cn('gap-2', club && 'lg:gap-2.5')}>
      {items.map((item) => (
        <AccordionItem
          key={item.id}
          value={item.id}
          className={cn('rounded-2xl border border-neutral-4 bg-white p-4 data-open:border-neutral-1', !club && 'lg:px-6 lg:py-5')}
        >
          {/* `border-0`: the kit part's own 1px border would make the card 2px taller than drawn. `text-wrap`: a title breaks its lines plainly, as drawn, where the base style balances headings. */}
          <AccordionTrigger className={cn('items-center gap-4 border-0 py-0 text-wrap text-body-18 text-neutral-1', club ? 'lg:text-body-16' : 'lg:text-body-20', TOGGLE)}>
            {item.title}
          </AccordionTrigger>
          <AccordionContent className={cn('pt-2.5 pb-0 text-body-14 text-neutral-2', !club && 'lg:text-body-18')}>{item.body}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
