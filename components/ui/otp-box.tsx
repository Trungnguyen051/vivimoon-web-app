import { cn } from "@/lib/utils/cn"

/**
 * One OTP code box (#273): 56x64, 16px corners, Neutral/04 outline, no fill (the kit draws
 * it on the page). Focus darkens the outline to Neutral/01 — the kit's "typing" box.
 * A native input, so the owner keeps its digit, paste and focus handling. For any other
 * text use `Input`.
 *
 * @summary One digit box of an OTP code.
 */
export function OtpBox({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      data-slot="otp-box"
      className={cn(
        "h-16 w-14 rounded-2xl border border-neutral-4 bg-transparent px-0 text-center text-body-18 text-neutral-1 transition-colors outline-none focus-visible:border-neutral-1 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-red-2",
        className
      )}
      {...props}
    />
  )
}
