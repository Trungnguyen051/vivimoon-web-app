'use client';
import { useRef, useState } from 'react';
import { apiRequest } from '@/lib/api/client';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { SubscriptionAck } from '@/lib/api/schemas/newsletter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, FieldLabel } from '@/components/ui/field';

/**
 * "Nhận bài mới mỗi tuần", the form that ends a phone's Knowledge list (`1141:12710`): a title, a line, an email field and
 * "Đăng ký" on one row. Under them it says that it was sent, or why not. It spans its parent, its own gutter included.
 *
 * `noValidate` hands validation to the route rather than the browser: the route names the offending field in its envelope,
 * and a browser bubble would say something different in a language the dictionary does not own.
 *
 * @summary The weekly newsletter form, with its sent and failed lines.
 */
export function NewsletterSignup({ dict }: { dict: Dictionary['newsletter'] }) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /* `busy` alone does not block a second submit fired before the first's re-render
     commits; this is updated synchronously so the second call sees it immediately.
     Same guard as `useOnce` in the sign-in pop-up. */
  const isSubmittingRef = useRef(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    setBusy(true);
    setError(null);
    // Cleared too, or a second submit after a success would show the confirmation and the failure together.
    setDone(false);
    const result = await apiRequest<SubscriptionAck>('/api/newsletter', {
      method: 'POST', body: { email },
    });
    isSubmittingRef.current = false;
    setBusy(false);

    if (result.ok) {
      setDone(true);
      setEmail('');
      return;
    }
    /* Branch on the code, never on the envelope's message. Those messages are authored
       in English — by the schema for a rejected address, by `apiRequest` for a request
       that never arrived — and showing either one puts English on the Vietnamese
       storefront. That is the regression #64 exists to stop, one form over. */
    setError(result.error.code === 'validation_failed' ? dict.invalid : dict.error);
  }

  return (
    <section className="flex flex-col gap-2.5 bg-primary-1 px-4 py-8 md:px-10">
      <h2 className="text-center text-title-20 text-neutral-1">{dict.title}</h2>
      <p className="text-center text-body-14 text-wrap text-neutral-2">{dict.subtitle}</p>

      <form onSubmit={onSubmit} noValidate className="flex items-center gap-2">
        <Field className="min-w-0 flex-1" data-invalid={error ? true : undefined}>
          {/* The frame's only label is the field's placeholder, which is gone once there is text. */}
          <FieldLabel htmlFor="newsletter-email" className="sr-only">{dict.emailLabel}</FieldLabel>
          <Input
            id="newsletter-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={dict.emailLabel}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'newsletter-error' : undefined}
            className="h-12 rounded-full border-neutral-5 px-3.5"
          />
        </Field>
        <Button type="submit" disabled={busy} size="lg" className="h-12">
          {busy ? dict.pending : dict.submit}
        </Button>
      </form>

      {/* Not drawn: sent and failed keep their lines, in the kit's text (spec #499, Departs from Figma row 21). The live region
          is always mounted and filled on success: one that appears with its text already in it is announced unreliably. */}
      <div role="status" className="text-center text-body-14 text-neutral-1 empty:absolute">{done ? dict.success : null}</div>
      {error ? <p role="alert" id="newsletter-error" className="text-center text-body-14 text-red-2">{error}</p> : null}
    </section>
  );
}
