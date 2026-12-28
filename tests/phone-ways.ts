/** The ways people write one and the same number, `PHONE_WRITTEN`: by hand, by autofill, and copied from a contact or a message. */
export const PHONE_WAYS = [
  '0912345678', '0912 345 678', '0912.345.678', '0912-345-678', '(0912) 345 678', ' 0912345678 ',
  '+84912345678', '+84 912 345 678', '+84 0912 345 678', '84912345678', '0084 912 345 678',
  // An iPhone wraps a copied contact's number in marks nobody sees.
  '\u202a0912\u00a0345\u00a0678\u202c',
];
/** What every one of them is sent as. */
export const PHONE_WRITTEN = '0912345678';
