/**
 * A checkout section's numbered heading, "① Thông tin nhận hàng" (Figma 1097:66580 desktop, 1133:8462 mobile):
 * a black circle with the number, then the title. The number is decoration.
 *
 * @summary Numbered section heading for checkout.
 */
export function StepHeading({ id, step, children }: { id?: string; step?: number; children: React.ReactNode }) {
  return (
    <h2 id={id} className="flex items-center gap-2.5 text-body-18 text-neutral-1 lg:gap-3 lg:text-title-28">
      {step ? (
        <span aria-hidden className="flex size-6 shrink-0 items-center justify-center rounded-full bg-neutral-1 text-body-12 text-white lg:size-10 lg:text-body-20">
          {step}
        </span>
      ) : null}
      {children}
    </h2>
  );
}
