import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils/cn"

/**
 * The Figma kit's Button set (UI kit › Buttons & Actions, #271): `variant` × `tone` × `size`.
 * The kit's Device property is not a prop — each size is its Mobile look below `lg` and its
 * Desktop look from `lg`. The kit's "Disable" colour is the `disabled` state, not a tone.
 *
 * Built as drawn (ADR-0027), including two kit quirks listed for the designer: on mobile, gold
 * buttons set larger text than the other tones, and only the Big gold solid carries the shadow.
 *
 * `default`, `secondary` and `destructive` are temporary aliases for the closest kit look so
 * existing call sites keep working; #278 moves them to the kit names and deletes the aliases.
 * `ghost` and the `xs` / `icon*` sizes are not in the kit and stay as token-styled extras.
 */
const solid = {
  gold: "border-primary-4 bg-primary-4 text-white",
  black: "border-neutral-1 bg-neutral-1 text-white",
  white: "border-white bg-white text-primary-4",
  red: "border-red-2 bg-red-2 text-white",
} as const

const outline = {
  gold: "border-primary-4 text-primary-4",
  black: "border-neutral-1 text-neutral-1",
  white: "border-white text-white",
  red: "border-red-2 text-red-2",
} as const

// The kit's Disable colour, worn by any solid or outline button that is `disabled`.
const disabled = {
  solid: "disabled:border-neutral-4 disabled:bg-neutral-4 disabled:text-neutral-3 disabled:shadow-none",
  outline: "disabled:border-neutral-4 disabled:text-neutral-4",
} as const

const sizes = {
  lg: "h-11 gap-2 px-6 text-body-14 lg:h-13 lg:text-body-18 [&_svg:not([class*='size-'])]:size-6",
  sm: "h-8 gap-1 px-4 text-body-12 lg:h-10 lg:gap-2 lg:text-body-16 [&_svg:not([class*='size-'])]:size-5 lg:[&_svg:not([class*='size-'])]:size-6",
} as const

const buttonTones = ["gold", "black", "white", "red"] as const

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border bg-clip-padding font-normal whitespace-nowrap transition-all outline-none select-none hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        solid: disabled.solid,
        // Kept from shadcn: an outline dropdown trigger shades while its menu is open.
        outline: `bg-transparent aria-expanded:bg-muted ${disabled.outline}`,
        link: "border-0 text-blue hover:underline underline-offset-4 disabled:opacity-50",
        ghost: "border-transparent hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground disabled:opacity-50",
        // Temporary aliases (#278).
        default: `${solid.gold} ${disabled.solid}`,
        secondary: `${solid.black} ${disabled.solid}`,
        destructive: `${outline.red} bg-transparent ${disabled.outline}`,
      },
      tone: { gold: "", black: "", white: "", red: "" },
      size: {
        lg: sizes.lg,
        sm: sizes.sm,
        // Temporary aliases (#278): `xl` was the large call-to-action, `default` the everyday size.
        xl: sizes.lg,
        default: sizes.sm,
        xs: "h-6 gap-1 px-2 text-body-12 [&_svg:not([class*='size-'])]:size-3",
        icon: "size-8 [&_svg:not([class*='size-'])]:size-4",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-lg": "size-9 [&_svg:not([class*='size-'])]:size-4",
      },
    },
    compoundVariants: [
      ...buttonTones.flatMap((tone) => [
        { variant: "solid" as const, tone, class: solid[tone] },
        { variant: "outline" as const, tone, class: outline[tone] },
      ]),
      // Gold sets larger text on mobile than the other tones (kit quirk); the kit's Disable
      // colour keeps the smaller size, so a disabled gold button drops back to it.
      { variant: ["solid", "outline", "default"], tone: "gold", size: ["lg", "xl"], class: "text-body-16 max-lg:disabled:text-body-14 lg:text-body-18" },
      { variant: ["solid", "outline", "default"], tone: "gold", size: ["sm", "default"], class: "text-body-14 max-lg:disabled:text-body-12 lg:text-body-16" },
      // Only the Big gold solid carries the Primary Button shadow.
      { variant: ["solid", "default"], tone: "gold", size: ["lg", "xl"], class: "shadow-primary-button" },
      // A link is text: no box, Body 16/18 Big and 14/16 Small.
      { variant: "link", size: ["lg", "xl"], class: "h-auto px-0 text-body-16 lg:h-auto lg:text-body-18" },
      { variant: "link", size: ["sm", "default"], class: "h-auto px-0 text-body-14 lg:h-auto lg:text-body-16" },
    ],
    defaultVariants: {
      variant: "default",
      tone: "gold",
      size: "default",
    },
  }
)

// `className` is narrowed to a string: Base UI types it as
// `string | ((state) => string)`, and a function would stringify into the class
// list on its way through cva.
function Button({
  className,
  variant = "default",
  tone = "gold",
  size = "default",
  ...props
}: Omit<ButtonPrimitive.Props, "className"> &
  VariantProps<typeof buttonVariants> & { className?: string }) {
  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant}
      data-tone={tone}
      data-size={size}
      className={cn(buttonVariants({ variant, tone, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants, buttonTones }
