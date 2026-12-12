import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils/cn"

/**
 * The kit's "tag/ Product" (UI kit › Feedback & Status, #272): "Bán chạy" is the dark
 * pill, "Mới" the gold one. The text is the caller's, as for any label.
 */
const productTagVariants = cva(
  "inline-flex w-fit items-center rounded-full px-3 py-1 text-body-14 whitespace-nowrap text-white",
  {
    variants: { tone: { dark: "bg-neutral-1", gold: "bg-primary-4" } },
    defaultVariants: { tone: "dark" },
  }
)

function ProductTag({
  className,
  tone,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof productTagVariants>) {
  return <span data-slot="product-tag" className={cn(productTagVariants({ tone }), className)} {...props} />
}

export { ProductTag, productTagVariants }
