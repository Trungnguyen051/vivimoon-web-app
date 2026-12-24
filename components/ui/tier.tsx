import Image, { type StaticImageData } from "next/image"

import { cn } from "@/lib/utils/cn"
import { TIERS, type Tier } from "@/lib/api/schemas/loyalty"
import badgeThuong from "@/assets/tier/badge-thuong.svg"
import badgeVilenser from "@/assets/tier/badge-vilenser.svg"
import badgeVipVilenser from "@/assets/tier/badge-vip-vilenser.svg"
import badgeSvipVilenser from "@/assets/tier/badge-svip-vilenser.svg"
import iconThuong from "@/assets/tier/icon-thuong.svg"
import iconVilenser from "@/assets/tier/icon-vilenser.svg"
import iconVipVilenser from "@/assets/tier/icon-vip-vilenser.svg"
import iconSvipVilenser from "@/assets/tier/icon-svip-vilenser.svg"
import shineThuong from "@/assets/tier/shine-thuong.svg"
import shineVilenser from "@/assets/tier/shine-vilenser.svg"
import shineVipVilenser from "@/assets/tier/shine-vip-vilenser.svg"
import shineSvipVilenser from "@/assets/tier/shine-svip-vilenser.svg"

/**
 * The kit's loyalty tier displays (UI kit › Feedback & Status, #272): the round badge
 * ("Bagde hạng thẻ") and the pill tag ("Tag hạng thẻ", `987:7055`), for the four tiers. The
 * badge medals and the tag's icons and shine are the designer's artwork, used as exported
 * (assets/tier). The tag's gradient fill and gradient border are as drawn; the Thường border
 * (#9E9E9E) has no kit token.
 */
export type { Tier }

/** The four tiers, lowest first: the loyalty schema's one list. */
export const tiers: readonly Tier[] = TIERS

/** The designer's artwork for each tier. */
const artwork: Record<Tier, { badge: StaticImageData; icon: StaticImageData; shine: StaticImageData }> = {
  thuong: { badge: badgeThuong, icon: iconThuong, shine: shineThuong },
  vilenser: { badge: badgeVilenser, icon: iconVilenser, shine: shineVilenser },
  "vip-vilenser": { badge: badgeVipVilenser, icon: iconVipVilenser, shine: shineVipVilenser },
  "svip-vilenser": { badge: badgeSvipVilenser, icon: iconSvipVilenser, shine: shineSvipVilenser },
}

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
        src={artwork[tier].badge}
        alt={label}
        width={75.2}
        height={77.6}
        className="absolute top-0 left-[-8.75%] h-auto w-[117.5%] max-w-none"
      />
    </div>
  )
}

/** `shine` is the ellipse's width and its top inside the border. Only SVip's lies over the icon and the name. */
const tagLook: Record<Tier, { border: string; fill: string; text: string; shine: { width: number; top: number; over?: true } }> = {
  thuong: {
    border: "#9e9e9e, white",
    fill: "radial-gradient(91px 29.4px at 50% 29.2px, #f0f0f0 0%, #bdbdbd 79%)",
    text: "text-neutral-2",
    shine: { width: 103.7, top: 9.4 },
  },
  vilenser: {
    border: "var(--color-primary-3), white",
    fill: "radial-gradient(92px 29.4px at 50% 29.2px, #fffefc 0%, var(--color-primary-2) 40%)",
    text: "text-primary-4",
    shine: { width: 127.6, top: 10.4 },
  },
  "vip-vilenser": {
    border: "#6c4f1d, var(--color-primary-3)",
    fill: "radial-gradient(116px 29.4px at 50% 29.2px, var(--color-primary-2) 0%, #d9cab0 28%, var(--color-primary-3) 55%)",
    text: "text-primary-5",
    shine: { width: 126.3, top: 10.4 },
  },
  "svip-vilenser": {
    border: "var(--color-primary-3), #6c4f1d",
    fill: "radial-gradient(123px 29.4px at 50% 29.2px, var(--color-primary-3) 0%, #ae9872 14%, #987f55 28%, #826739 41%, #6b4f1d 55%)",
    text: "text-primary-2",
    shine: { width: 127.4, top: 15.8, over: true },
  },
}

/**
 * The loyalty tier pill ("Tag hạng thẻ"): gradient fill, tier icon and the caller's name text.
 * For the round medal use `TierBadge`; for a product label use `ProductTag`.
 *
 * @summary Gradient pill naming a loyalty tier.
 */
export function TierTag({ tier, children, className }: { tier: Tier; children: React.ReactNode; className?: string }) {
  const look = tagLook[tier]
  return (
    <span
      // The fill stops at the border, and the gradient border shows through the 1px left around it.
      style={{ background: `${look.fill} border-box padding-box, linear-gradient(${look.border}) border-box` }}
      className={cn(
        "relative isolate inline-flex items-center justify-center gap-1 overflow-clip rounded-full border border-transparent px-2 py-1 text-body-14 whitespace-nowrap",
        look.text,
        className
      )}
    >
      <Image src={artwork[tier].icon} alt="" width={20} height={20} />
      {children}
      <Image
        src={artwork[tier].shine}
        alt=""
        width={look.shine.width}
        height={32.6}
        style={{ top: look.shine.top }}
        className={cn("pointer-events-none absolute left-1/2 max-w-none -translate-x-1/2", !look.shine.over && "-z-1")}
      />
    </span>
  )
}
