/**
 * How a shopper reaches a person, in one place (#122): the Support hub's contact block, the footer and the order detail's
 * "Hoàn hàng" pop-up all read it, so none can answer "what is the hotline" differently.
 *
 * PROVISIONAL, owner Vivimoon: every value is placeholder copy from the design until the real one arrives, and the backend's to
 * supply later (`docs/backend-expectations.md`, "Site shell"). Labels are UI copy and stay in the dictionary.
 */
const HOTLINE = '0909.000.000';
const EMAIL = 'vivimoon@gmail.com';

const CHANNELS = {
  hotline: { value: HOTLINE, href: `tel:${HOTLINE.replace(/\D/g, '')}` },
  email: { value: EMAIL, href: `mailto:${EMAIL}` },
  /** Opened on the hotline's number (spec #425): provisional with the hotline. */
  zalo: { href: `https://zalo.me/${HOTLINE.replace(/\D/g, '')}` },
} as const;

export const contactHotline = () => CHANNELS.hotline;
export const contactEmail = () => CHANNELS.email;
export const contactZalo = () => CHANNELS.zalo;

/** When a person answers, every day (`1330:72776`). */
export const SUPPORT_HOURS = '8:00 – 22:00';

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
