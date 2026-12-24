import { FadeImage as Image } from '@/components/prototype/arrival';
import { Gift01, Moon02 } from '@untitledui/icons';

/**
 * The Gift Box (spec #384): what comes free with the lens, as the read gives it. Desktop
 * (1095:26210, under the gallery) sets the items in two columns; a phone (1129:2475, between the
 * price and the unit switch) in one. The page leaves it out when the lens carries none.
 *
 * @summary The product page's free-gift block for a lens that carries one; for a gift row in the cart use the cart's gift lines.
 */
export function GiftBox({ title, image, items }: {
  /** The title and items, already in the page's language. */
  title: string; image: string; items: { id: string; text: string }[];
}) {
  return (
    <section aria-label={title} className="flex flex-col overflow-hidden rounded-sm border border-neutral-1">
      <p className="flex items-center gap-2.5 bg-neutral-1 px-3 py-2 text-body-12 text-white lg:text-body-16">
        <Gift01 className="size-4 shrink-0 stroke-1" aria-hidden />
        {title}
      </p>
      <div className="flex items-start gap-2 px-3 py-2 lg:items-center">
        <div className="relative h-20 w-[87px] shrink-0">
          <Image src={image} alt="" fill className="object-cover" sizes="87px" />
        </div>
        <ul className="flex min-w-0 flex-1 flex-col gap-1 self-center lg:block lg:columns-2 lg:gap-6">
          {items.map((item) => (
            <li key={item.id} className="flex break-inside-avoid items-center gap-1 text-body-12 text-neutral-1 lg:pb-1 lg:text-body-16 lg:text-neutral-2">
              <Moon02 className="size-3 shrink-0 stroke-1" aria-hidden />
              {item.text}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
