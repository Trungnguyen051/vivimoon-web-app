import Image from "next/image"
import { Diamond01, Moon02, Star04 } from "@untitledui/icons"

import { cn } from "@/lib/utils/cn"
import { TIERS, type Tier } from "@/lib/api/schemas/loyalty"

/**
 * The kit's loyalty tier displays (UI kit › Feedback & Status, #272): the round badge
 * ("Bagde hạng thẻ") and the pill tag ("Tag hạng thẻ"), for the four tiers. The badge
 * medals and the tag's shine are the designer's artwork, used as exported (public/tier).
 * The tag's gradient fills and border colours are as drawn; the Thường border (#9E9E9E)
 * has no kit token.
 */
export type { Tier }

/** The four tiers, lowest first: the loyalty schema's one list. */
export const tiers: readonly Tier[] = TIERS

/**
 * The round loyalty badge ("Bagde hạng thẻ") for a card tier: the designer's medal artwork in a
 * 64px box. For the compact pill form use `TierTag`.
 *
 * @summary Round medal badge for a loyalty tier.
 */
// The medal artwork is 75.2×77.6 and overflows its 64px box by 8.75% each side and 21.25% below.
export function TierBadge({
  tier,
  label,
  className,
}: {
  tier: Tier
  /** Accessible name of the medal image, the tier's display name. */
  label: string
  className?: string
}) {
  return (
    <div className={cn("relative size-16", className)}>
      <Image
        src={`/tier/badge-${tier}.svg`}
        alt={label}
        width={75.2}
        height={77.6}
        className="absolute top-0 left-[-8.75%] h-auto w-[117.5%] max-w-none"
      />
    </div>
  )
}

const tagLook: Record<Tier, { box: string; gradient: string; text: string; shine: [number, number] }> = {
  thuong: {
    box: "border-[#9e9e9e]",
    gradient: "radial-gradient(91px 29.4px at 50% 29.2px, #f0f0f0 0%, #bdbdbd 79%)",
    text: "text-neutral-2",
    shine: [103.7, 32.6],
  },
  vilenser: {
    box: "border-primary-3",
    gradient: "radial-gradient(92px 29.4px at 50% 29.2px, #fffefc 0%, var(--color-primary-2) 40%)",
    text: "text-primary-4",
    shine: [127.6, 32.6],
  },
  "vip-vilenser": {
    box: "border-primary-5",
    gradient: "radial-gradient(116px 29.4px at 50% 29.2px, var(--color-primary-2) 0%, #d9cab0 28%, var(--color-primary-3) 55%)",
    text: "text-primary-5",
    shine: [126.3, 32.6],
  },
  "svip-vilenser": {
    box: "border-primary-3",
    gradient:
      "radial-gradient(123px 29.4px at 50% 29.2px, var(--color-primary-3) 0%, #ae9872 14%, #987f55 28%, #826739 41%, #6b4f1d 55%)",
    text: "text-primary-2",
    shine: [127.4, 32.6],
  },
}

const tagIcon = {
  thuong: <Moon02 className="size-5" />,
  vilenser: <Star04 className="size-5" />,
  // No crown in Untitled UI; the kit's own icon, exported from Figma.
  "vip-vilenser": <Image src="/tier/icon-crown.svg" alt="" width={20} height={20} />,
  "svip-vilenser": <Diamond01 className="size-5" />,
} satisfies Record<Tier, React.ReactNode>

/**
 * The loyalty tier pill ("Tag hạng thẻ"): gradient fill, tier icon and the caller's name text.
 * For the round medal use `TierBadge`; for a product label use `ProductTag`.
 *
 * @summary Gradient pill naming a loyalty tier.
 */
export function TierTag({ tier, children, className }: { tier: Tier; children: React.ReactNode; className?: string }) {
  const look = tagLook[tier]
  const [w, h] = look.shine
  return (
    <span
      style={{ backgroundImage: look.gradient }}
      className={cn(
        "relative inline-flex items-center justify-center gap-1 overflow-clip rounded-full border px-2 py-1 text-body-14 whitespace-nowrap",
        look.box,
        look.text,
        className
      )}
    >
      {tagIcon[tier]}
      {children}
      <Image
        src={`/tier/shine-${tier}.svg`}
        alt=""
        width={w}
        height={h}
        className="pointer-events-none absolute -bottom-[15px] left-1/2 max-w-none -translate-x-1/2"
      />
    </span>
  )
}
