'use client';
import { InfoCircle, ShieldTick } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { lookupSent } from './lookup-answer';
import { LookupHelper } from './lookup-hero';

/**
 * Order Lookup's one field (ADR-0022): label, field, button and helper line, in the words of each width (`1329:70183`,
 * phone `2301:66522`). A plain GET form to the Track Order page, so the result lives at `?code=` (refreshable and
 * shareable) and the form works before any JavaScript loads; with it, `LookupAnswer` there puts focus on the result. One per page: the field's id is fixed.
 *
 * @summary The order lookup form, a GET form to the tracking page.
 */
export function OrderLookupForm({ locale, dict, defaultCode }: {
  locale: Locale; dict: Dictionary['tracking']; defaultCode?: string;
}) {
  return (
    <form action={`/${locale}/orders/track`} method="get" role="search" onSubmit={() => lookupSent.set(true)} className="flex w-full flex-col gap-4 lg:gap-6">
      <Field>
        {/* `leading-*`: the frames' 16px and 20px lines, over the kit label's `leading-snug`. */}
        <FieldLabel htmlFor="order-code" className="leading-4 lg:leading-5">{dict.code}</FieldLabel>
        <Input
          id="order-code" name="code" type="text" defaultValue={defaultCode} placeholder={dict.placeholder}
          required autoComplete="off" spellCheck={false} aria-describedby="order-code-helper"
        />
      </Field>
      <div className="flex flex-col gap-4">
        {/* The frames draw it 48px on a phone, 4px over the kit's Big button. */}
        <Button type="submit" size="lg" className="h-12 w-full">
          <span className="lg:hidden">{dict.submit}</span>
          <span className="max-lg:hidden">{dict.submitDesktop}</span>
        </Button>
        <LookupHelper
          id="order-code-helper"
          icon={<><ShieldTick className="lg:hidden" /><InfoCircle className="max-lg:hidden" /></>}
        >
          {dict.helper}
        </LookupHelper>
      </div>
    </form>
  );
}
