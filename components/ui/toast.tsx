import { XClose } from "@untitledui/icons"

import { cn } from "@/lib/utils/cn"

const tones = {
  success: "border-green",
  error: "border-red-2",
  neutral: "border-neutral-1",
} as const

export type ToastTone = keyof typeof tones
export const toastTones = Object.keys(tones) as ToastTone[]

/** The live-region role each tone speaks with: an error interrupts, the rest wait their turn. */
export const toastRole: Record<ToastTone, "status" | "alert"> = { success: "status", error: "alert", neutral: "status" }

/**
 * The kit's Toast (UI kit › Feedback & Status, #272), presentational only: no provider or
 * timer. Its Device property is the `lg` breakpoint, as for Button: a thin border, 14px text
 * and 343 wide below `lg`; a 2px border, 16px text and 360 wide from it. The left edge is
 * 4px in the tone's colour. The close button shows when `onClose` is given. For a message
 * that stays in the page use an inline `FieldError` or alert instead.
 *
 * @summary Transient message box in success, error or neutral tone.
 */
export function Toast({
  tone = "success",
  onClose,
  closeLabel,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  /** Edge colour and live-region role: `error` announces as an alert, the others as status. */
  tone?: ToastTone
  className?: string
  children: React.ReactNode
} & (
  // A close button needs a name for assistive tech, so `onClose` brings `closeLabel` with it.
  { onClose: () => void; closeLabel: string } | { onClose?: undefined; closeLabel?: undefined }
)) {
  return (
    <div
      role={toastRole[tone]}
      className={cn(
        "flex w-[343px] max-w-full items-center gap-2 rounded-2xl border border-l-4 bg-white px-4 py-3 text-body-14 text-neutral-1 shadow-card-1",
        "lg:w-[360px] lg:justify-between lg:border-2 lg:border-l-4 lg:py-4 lg:pr-4 lg:pl-6 lg:text-body-16",
        tones[tone],
        className
      )}
      // Last, so a host that renders this box as its own element (`ToastHost`) brings its handlers and role.
      {...props}
    >
      <p className="min-w-0 flex-1 break-words">{children}</p>
      {onClose ? (
        <button type="button" onClick={onClose} aria-label={closeLabel} className="shrink-0">
          <XClose className="size-5" />
        </button>
      ) : null}
    </div>
  )
}
