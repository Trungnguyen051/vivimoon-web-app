'use client';

import { Collapsible as CollapsiblePrimitive } from '@base-ui/react/collapsible';

/**
 * A button that shows and hides what it names (shadcn's collapsible, on Base UI): `CollapsibleTrigger` is announced as
 * open or closed and, while open, linked to `CollapsibleContent`. It has no look of its own; pass `className`, or
 * `render` to draw a part as another element. Content is removed while closed unless it has `keepMounted`; to link the
 * trigger while closed too, add that and an `id`, and name the `id` in the trigger's `aria-controls`. For several headed
 * sections use `Accordion`.
 *
 * @summary Show and hide one region from one button.
 */
function Collapsible(props: CollapsiblePrimitive.Root.Props) {
  return <CollapsiblePrimitive.Root data-slot="collapsible" {...props} />;
}

function CollapsibleTrigger(props: CollapsiblePrimitive.Trigger.Props) {
  return <CollapsiblePrimitive.Trigger data-slot="collapsible-trigger" {...props} />;
}

function CollapsibleContent(props: CollapsiblePrimitive.Panel.Props) {
  return <CollapsiblePrimitive.Panel data-slot="collapsible-content" {...props} />;
}

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
