/**
 * How a shopper reaches a person, in one place (#122).
 *
 * PROVISIONAL — owner: Vivimoon. Every value here is placeholder wireframe copy: the
 * email and phone are the Support design's, and the two social names are invented.
 *
 * It exists because two surfaces had already drifted apart. The footer carried
 * `hello@vivimoon.com` and hotline `1900 0000`; the Support design says
 * `vivimoon@gmail.com` and `0909.000.000`. Nothing was wrong with either file on its
 * own, which is exactly why it went unnoticed — and why the hub was about to add a
 * third copy. The design's values win, and both surfaces read them from here so the
 * question cannot be answered twice again.
 *
 * **Hrefs on two channels only (#158, spec #326).** A channel is text until Vivimoon
 * supplies the real one: an invented `m.me/vivimoon` renders as a working link and lands
 * a shopper on a "page not found", which looks finished. The footer's frames make the
 * hotline tap-to-call and the email tap-to-write, so those two carry a `tel:` and a
 * `mailto:` built from the values below; the social handles stay text.
 *
 * It also holds the stores and the company lines the footer draws. Every value here is
 * the backend's to supply later (`docs/backend-expectations.md`, "Site shell").
 *
 * Labels are not here: a channel's name is UI copy and belongs in the dictionary with
 * the parity the `Dictionary` type gives it. This module owns the values a reader sees.
 */
export type ContactChannelId = 'hotline' | 'email' | 'facebook' | 'instagram';

export type ContactChannel = {
  id: ContactChannelId;
  /** What a reader sees — a number, an address or a handle, not a translated word. */
  value: string;
  /** Where tapping it goes, for a channel whose real destination is known. */
  href?: string;
};

const HOTLINE = '0909.000.000';
const EMAIL = 'vivimoon@gmail.com';

/**
 * Keyed, so every channel is proven present at compile time. The footer reads two of
 * these by name on every page of the site; found by `.find(...)!` over an array, a
 * renamed or deleted entry would type-check and then throw on `undefined.value` in the
 * footer — which is to say everywhere.
 */
const CHANNELS = {
  hotline: { id: 'hotline', value: HOTLINE, href: `tel:${HOTLINE.replace(/\D/g, '')}` },
  email: { id: 'email', value: EMAIL, href: `mailto:${EMAIL}` },
  facebook: { id: 'facebook', value: 'Vivimoon' },
  instagram: { id: 'instagram', value: '@vivimoon' },
} as const satisfies Record<ContactChannelId, ContactChannel>;

/**
 * Zalo chat, opened on the hotline's number (spec #425): provisional with the hotline, which Vivimoon still has to settle.
 * Not one of the hub's channels (the hub labels each by `ContactChannelId`): only the order detail's "Hoàn hàng" pop-up reads it.
 */
const ZALO = { id: 'zalo', value: HOTLINE, href: `https://zalo.me/${HOTLINE.replace(/\D/g, '')}` } as const;

/** The order the hub draws them in. */
export const CONTACT_CHANNELS: ContactChannel[] = [
  CHANNELS.hotline, CHANNELS.email, CHANNELS.facebook, CHANNELS.instagram,
];

/** The two the footer shows, read from the same place the hub renders. */
export const contactHotline = () => CHANNELS.hotline;
export const contactEmail = () => CHANNELS.email;
/** Zalo, for the pop-up of the order detail's "Hoàn hàng". */
export const contactZalo = () => ZALO;

/** The two showrooms the footer draws. An address is what a reader sees, in either locale. */
export const STORES = [
  { id: 'ha-noi', address: '23B4 Phạm Ngọc Thạch, Đống Đa, Hà Nội' },
  { id: 'ho-chi-minh', address: '224 Quang Trung, Phường 10, Gò Vấp, TP.HCM' },
] as const;

/** The company lines under the footer. The words around the issuer are dictionary copy. */
export const COMPANY = {
  name: 'CÔNG TY TNHH THƯƠNG MẠI XUẤT NHẬP KHẨU ISU',
  licenceIssuer: 'Sở kế hoạch và đầu tư thành phố Hà Nội',
} as const;
