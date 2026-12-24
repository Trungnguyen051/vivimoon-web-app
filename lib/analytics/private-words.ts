/** Nine digits are a Vietnamese mobile without its 0 or +84, however they are spaced. */
const PHONE = /(?:\d[^\p{L}\d]*){9}/u;
/** The code's `VVM`, as `cleanAddress` knows it, or one long run of letters with digits: a code typed without it, a Carrier Tracking Code. */
const ORDER_CODE = /v[^\p{L}\d]*v[^\p{L}\d]*m|(?=[a-z]*\d)[a-z\d]{10}/iu;
const EMAIL = /@/;
/** A signed number, a quarter step up to 12 (no lens's size: those are 13 and over), or a number of "độ". */
const EYE_POWER = /(?:^|\s)[-−–+]\s?\d|(?:^|[^\d.,])(?:1[0-2]|\d)[.,](?:00|25|50?|75)(?!\d)|\d\s?(?:độ|do)(?!\p{L})/iu;

/** Whether words typed into search look like something Google must never get (#553). They are then not sent at all: part of a code is still a code. */
export function holdsPrivate(words: string): boolean {
  const plain = words.normalize('NFKC');
  return [PHONE, ORDER_CODE, EMAIL, EYE_POWER].some((shape) => shape.test(plain));
}
