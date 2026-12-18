/** The checkout flow's grey page; the site shell around it comes from the locale layout (ADR-0034). */
export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-svh bg-muted/60">{children}</div>;
}
