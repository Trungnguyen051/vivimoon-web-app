'use client';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import type { PaymentMethodType } from '@/lib/api/schemas/payments';
import type { ShippingOptionLabel } from '@/lib/api/schemas/checkout';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { PaymentMethodPicker } from './payment-method-picker';
import { ProvinceWardSelect, type ProvinceWardSelectProps } from './province-ward-select';
import { ShippingOptions } from './shipping-options';
import { StepHeading } from './step-heading';

export type CheckoutFields = {
  recipient: string; phone: string; loyaltyPhone: string; email: string;
  province: string; ward: string; line1: string; note: string;
};
export type CheckoutFieldName = keyof CheckoutFields;

/**
 * Checkout's three numbered sections ("Thông tin nhận hàng", "Vận chuyển", "Thanh toán", ADR-0038), drawn
 * from props: the page owns the values, the errors, the picks and the locations read. Same fields for a guest
 * and a member; nothing is filled or picked until the shopper does it. The summary and the bar sit outside.
 *
 * @summary The checkout form's contact, shipping and payment sections.
 */
export function CheckoutFormSections({
  values, errors = {}, onChange, locations, shippingOptions, shippingOptionId, onShippingOption,
  paymentMethod, onPaymentMethod, shippingError, paymentError, dict, addressBook,
}: {
  values: CheckoutFields;
  /** The message under each field that has one. */
  errors?: Partial<Record<CheckoutFieldName, string>>;
  onChange: <K extends CheckoutFieldName>(field: K, value: CheckoutFields[K]) => void;
  locations: Pick<ProvinceWardSelectProps, 'provinces' | 'wards' | 'provincesLoading' | 'wardsLoading' | 'failed' | 'onRetry'>;
  shippingOptions: ShippingOptionLabel[];
  shippingOptionId: string | undefined;
  onShippingOption: (id: string) => void;
  paymentMethod: PaymentMethodType | undefined;
  onPaymentMethod: (type: PaymentMethodType) => void;
  shippingError?: string;
  paymentError?: string;
  dict: Dictionary;
  /** The member's "Chọn từ địa chỉ đã lưu" link and its pop-up, at the right of section 1's heading; a guest has none. */
  addressBook?: React.ReactNode;
}) {
  const t = dict.checkout;
  const section = 'flex flex-col gap-3 border-b-8 border-neutral-6 px-4 py-5 md:px-10 lg:gap-6 lg:border-0 lg:p-0';
  const text = (name: Exclude<CheckoutFieldName, 'province' | 'ward'>, opts: {
    label: string; placeholder: string; type?: string; autoComplete?: string; required?: boolean;
  }) => {
    const error = errors[name];
    return (
      <Field data-invalid={Boolean(error) || undefined} className="gap-1.5 lg:gap-2">
        <FieldLabel htmlFor={name} className={opts.required === false ? undefined : "after:-ml-1.5 after:content-['*'] lg:after:content-none"}>
          {opts.label}
        </FieldLabel>
        <Input
          id={name} type={opts.type ?? 'text'} autoComplete={opts.autoComplete} placeholder={opts.placeholder}
          maxLength={name === 'note' ? 500 : undefined} value={values[name]} onChange={(e) => onChange(name, e.target.value)}
          aria-invalid={Boolean(error)} aria-describedby={error ? `${name}-error` : undefined}
        />
        {error ? <FieldError id={`${name}-error`}>{error}</FieldError> : null}
      </Field>
    );
  };
  return (
    <div className="-mx-4 flex flex-col md:-mx-10 lg:mx-0 lg:gap-10">
      <section aria-labelledby="checkout-contact" className={section}>
        <div className="flex items-center justify-between gap-3">
          <StepHeading id="checkout-contact" step={1}>{t.contact.title}</StepHeading>
          {addressBook}
        </div>
        <div className="grid gap-3 lg:grid-cols-2 lg:gap-4">
          {text('recipient', { label: t.recipient, placeholder: t.contact.recipientPlaceholder, autoComplete: 'name' })}
          {text('phone', { label: t.phone, placeholder: t.contact.phonePlaceholder, type: 'tel', autoComplete: 'tel' })}
          {text('loyaltyPhone', { label: t.loyaltyPhone, placeholder: t.contact.loyaltyPhonePlaceholder, type: 'tel', autoComplete: 'tel' })}
          {text('email', { label: t.email, placeholder: t.contact.emailPlaceholder, type: 'email', autoComplete: 'email', required: false })}
        </div>
        <ProvinceWardSelect
          {...locations} dict={dict} province={values.province} ward={values.ward}
          onProvinceChange={(v) => onChange('province', v)} onWardChange={(v) => onChange('ward', v)}
          errors={{ province: errors.province, ward: errors.ward }}
        />
        {text('line1', { label: t.line1, placeholder: t.contact.line1Placeholder, autoComplete: 'street-address' })}
        {text('note', { label: t.contact.note, placeholder: t.contact.notePlaceholder, required: false })}
      </section>

      <section aria-labelledby="checkout-shipping" className={section}>
        <StepHeading id="checkout-shipping" step={2}>{t.shipping.title}</StepHeading>
        <ShippingOptions options={shippingOptions} value={shippingOptionId} onChange={onShippingOption} dict={dict} error={shippingError} />
      </section>

      <section aria-labelledby="checkout-payment" className={`${section} max-lg:border-b-0`}>
        <StepHeading id="checkout-payment" step={3}>{t.payment.title}</StepHeading>
        <PaymentMethodPicker value={paymentMethod} onChange={onPaymentMethod} dict={dict} error={paymentError} />
      </section>
    </div>
  );
}
