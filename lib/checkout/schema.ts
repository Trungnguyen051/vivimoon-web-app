import { z } from 'zod';
import { isPhone } from '@/lib/api/schemas/auth';
import { paymentMethodTypeSchema } from '@/lib/api/schemas/payments';

/**
 * The checkout form (ADR-0038): one form for guest and member. Vietnamese addressing, two levels:
 * province → ward, as names from `GET /api/locations`. The Loyalty Phone is required; the email is not.
 * Shipping and payment are picked, never defaulted, so an unpicked one is an error on "Thanh toán".
 */
export const checkoutSchema = z.object({
  recipient: z.string().trim().min(1),
  phone: z.string().refine(isPhone, 'Enter a valid Vietnamese phone number'),
  loyaltyPhone: z.string().refine(isPhone, 'Enter a valid Vietnamese phone number'),
  // An empty input is "no email", not an invalid one.
  email: z.union([z.literal(''), z.string().email()]).optional(),
  line1: z.string().trim().min(1),
  ward: z.string().min(1),
  province: z.string().min(1),
  note: z.string().max(500).optional(),
  shippingOptionId: z.string().min(1),
  paymentMethod: paymentMethodTypeSchema,
});

/** Form field values before zod parses them — what `useForm` manages. */
export type CheckoutFormInput = z.input<typeof checkoutSchema>;
/** Parsed submission shape — what the resolver actually hands `onSubmit`. */
export type CheckoutForm = z.infer<typeof checkoutSchema>;
