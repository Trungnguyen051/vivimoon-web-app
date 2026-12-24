import { fold } from '@/lib/text/fold';

/** One price in thousands, "100.000", at the start or after a letter or a dash: two of them hold as many digits as a phone. */
const PRICE = /(^|[^\d\s.,]\s*)[1-9]\d{0,2}[.,]000(?![\d.,])/g;
/** Nine digits are a Vietnamese mobile without its 0 or +84, however they are spaced. */
const PHONE = /(?:\d[^\p{L}\d]*){9}/u;
/**
 * The code's `VVM`, as `cleanAddress` knows it; or, for a code typed without it, in part, or a Carrier Tracking Code, a run that goes
 * from digits to letters and back, or a long one with any digit ("lens1thang" and "sandkiss30" are neither).
 */
const ORDER_CODE = /v[^\p{L}\d]*v[^\p{L}\d]*m|(?=[a-z\d]{8})[a-z]*\d+[a-z]+\d|(?=[a-z]*\d)[a-z\d]{16}/u;
const EMAIL = /@/;

/** What follows a number that is no lens power: "1 ngày", "50%", "14.2mm". */
const UNIT = String.raw`(?:%|(?:ngay|thang|tuan|nam|day|week|month|year|k|tr|trieu|mm|doi|cap|hop|pair|box)s?(?![a-z]))`;
const RX = [
  // After a word for it: "cận 3", "cận thị 3.25", "độ 300", "sph 3".
  String.raw`(?:^|[^a-z])(?:can|vien|loan|do|sph|cyl|diop\w*|power)(?:\s+thi)?[^a-z\d]*\d(?![\d.,]*\s?${UNIT})`,
  // Before one: "3 độ", "3 rưỡi".
  String.raw`\d\s?(?:do|diop\w*|ruoi)(?![a-z])`,
  // Signed: "-3".
  String.raw`(?:^|\s)[-−–+]\s?\d(?![\d.,]*\s?${UNIT})`,
  // A quarter step, up to 12: past what the shop sells (10) and short of a lens's diameter (13 and over).
  String.raw`(?:^|[^\d.,])(?:1[0-2]|\d)[.,](?:00|25|50?|75)(?!\d|\s?${UNIT})`,
].map((source) => new RegExp(source, 'u'));

/**
 * Whether words typed into search look like something Google must never get (#553): an Order Code, a phone, an email or an Rx. They
 * are then not sent at all, as part of a code is still a code. A shape tells no name and no street, so those go as typed.
 */
export function holdsPrivate(words: string): boolean {
  const plain = fold(words.normalize('NFKC')).replace(PRICE, '$1 ');
  return [PHONE, ORDER_CODE, EMAIL, ...RX].some((shape) => shape.test(plain));
}
