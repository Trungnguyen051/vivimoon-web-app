'use client';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils/cn';
import { ProvinceWardSelect, type ProvinceWardSelectProps } from './province-ward-select';

export type AddressFields = {
  recipient: string; phone: string; email?: string; line1: string; ward: string; province: string;
};
export type AddressFieldName = keyof AddressFields;

/**
 * An Address's fields (recipient name and phone, province and ward, street), drawn from
 * props: the caller owns the values, the errors and the locations read. Shared by the
 * Address Book and the account address page.
 */
export function AddressForm({
  values, errors = {}, onChange, locations, dict, idPrefix = '', stacked = false, marks = true, provincePlaceholder, showEmail = false,
}: {
  values: AddressFields;
  errors?: Partial<Record<AddressFieldName, string>>;
  onChange: <K extends AddressFieldName>(field: K, value: AddressFields[K]) => void;
  locations: Pick<ProvinceWardSelectProps, 'provinces' | 'wards' | 'provincesLoading' | 'wardsLoading' | 'failed' | 'onRetry'>;
  dict: Dictionary;
  idPrefix?: string;
  /** The account pop-up's layout: recipient over phone, and on a phone province over ward. */
  stacked?: boolean;
  /** Whether a phone writes " *" after the labels. */
  marks?: boolean;
  provincePlaceholder?: string;
  /** The optional email under the phone: only the account's desktop edit pop-up draws it (`1297:31072`). */
  showEmail?: boolean;
}) {
  const t = dict.checkout;
  const text = (name: 'recipient' | 'phone' | 'email' | 'line1', opts: { type?: string; autoComplete?: string; placeholder?: string } = {}) => {
    const id = `${idPrefix}${name}`;
    const error = errors[name];
    return (
      <Field data-invalid={Boolean(error) || undefined} className="gap-2">
        <FieldLabel htmlFor={id} className={cn(marks && name !== 'email' && "after:-ml-1.5 after:content-['*'] lg:after:content-none")}>{t[name]}</FieldLabel>
        <Input
          id={id} type={opts.type ?? 'text'} autoComplete={opts.autoComplete} placeholder={opts.placeholder}
          value={values[name] ?? ''} onChange={(e) => onChange(name, e.target.value)}
          aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined}
        />
        {error ? <FieldError id={`${id}-error`}>{error}</FieldError> : null}
      </Field>
    );
  };
  return (
    <FieldGroup>
      <div className={cn('grid gap-4', !stacked && 'sm:grid-cols-2')}>
        {text('recipient', { autoComplete: 'name', placeholder: t.contact.recipientPlaceholder })}
        {text('phone', { type: 'tel', autoComplete: 'tel', placeholder: t.contact.phonePlaceholder })}
        {showEmail ? text('email', { type: 'email', autoComplete: 'email', placeholder: t.contact.emailPlaceholder }) : null}
      </div>
      <ProvinceWardSelect
        {...locations} idPrefix={idPrefix} dict={dict} stacked={stacked} marks={marks} provincePlaceholder={provincePlaceholder}
        province={values.province} ward={values.ward}
        onProvinceChange={(v) => onChange('province', v)} onWardChange={(v) => onChange('ward', v)}
        errors={{ province: errors.province, ward: errors.ward }}
      />
      {text('line1', { autoComplete: 'street-address', placeholder: t.contact.line1Placeholder })}
    </FieldGroup>
  );
}
