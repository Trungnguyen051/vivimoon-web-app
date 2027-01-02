import { SPEND_TIERS } from '@/lib/api/resources/pricing/spend-tiers';
import type { LoyaltyClub } from '@/lib/api/schemas/loyalty';
import type { LocalizedText } from '@/lib/api/schemas/editorial';
import type { Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { birthdayOfferText } from '@/lib/loyalty/birthday-offer';
import { formatPrice } from '@/lib/utils/format';

/** "Vivimoon moments" as drawn (Figma 1007:3088). No `image`: Vivimoon owes the four pictures, and a tile without one is grey. */
export const clubMoments: LoyaltyClub['moments'] = [
  { id: 'makeup', caption: { vi: 'Makeup cùng Vivimoon', en: 'Makeup with Vivimoon' } },
  { id: 'birthday-gift', caption: { vi: 'Quà sinh nhật lens 6 tháng', en: '6-month birthday lenses' } },
  { id: 'real-eyes', caption: { vi: 'Lens trên mắt thật', en: 'Lenses on real eyes' } },
  { id: 'new-colour', caption: { vi: 'Đổi màu mới – không lo', en: 'A new colour – no worries' } },
];

/** The four members of the desktop frame (1007:3114), with its tiers; "0đ" is "0₫" (ADR 0040). */
const drawnTestimonials: LoyaltyClub['testimonials'] = [
  {
    id: 'minh-anh', name: 'Minh Anh', avatar: '/images/loyalty/member-minh-anh.jpg', tier: 'vilenser',
    quote: {
      vi: 'Sinh nhật năm nay được tặng nguyên đôi lens 6 tháng, vào giỏ là tự về 0₫ luôn, không cần nhập mã gì cả',
      en: 'This birthday I was given a whole pair of 6-month lenses. In the cart it went to 0₫ by itself, no code to type',
    },
  },
  {
    id: 'thu-trang', name: 'Thu Trang', avatar: '/images/loyalty/member-thu-trang.jpg', tier: 'vip-vilenser',
    quote: {
      vi: 'Đổi màu lens lần đầu mà không mất tích lũy, phần chênh lệch còn được cộng thêm. Rất yên tâm khi mua',
      en: 'I changed my lens colour for the first time and lost none of my total; the difference was even added to it. I buy with real peace of mind',
    },
  },
  {
    id: 'khanh-linh', name: 'Khánh Linh', avatar: '/images/loyalty/member-khanh-linh.jpg', tier: 'svip-vilenser',
    quote: {
      vi: 'Chỉ cần nhập số điện thoại là xem được hạng và các đơn đang tạm tính, rõ ràng từng ngày.',
      en: 'I only type my phone number to see my tier and the orders still being counted, clear every day.',
    },
  },
  {
    id: 'bao-ngoc', name: 'Bảo Ngọc', avatar: '/images/loyalty/member-bao-ngoc.jpg', tier: 'vilenser',
    quote: {
      vi: 'Giảm 10% tự động mỗi đơn nên mua combo nước nhỏ mắt kèm lens lúc nào cũng được freeship',
      en: 'With 10% off every order automatically, buying eye drops with my lenses always gets me free shipping',
    },
  },
];
/** The four twice, under different ids: the row has a second page and no testimonial is invented (spec #466). */
export const clubTestimonials: LoyaltyClub['testimonials'] = [
  ...drawnTestimonials,
  ...drawnTestimonials.map((testimonial) => ({ ...testimonial, id: `${testimonial.id}-2` })),
];

/**
 * The FAQ's eight questions as drawn (1007:3155). PROVISIONAL — owner: Vivimoon. No answer is drawn, so each says only what
 * the design does elsewhere: note `1290:26063` (which orders count), the tier table, the freeship threshold, the birthday
 * rule, the sign-up pop-up (`1195:24600`: free) and the lookup's own frames. How long an update takes and what an exchange
 * does to the total are no rule of theirs, and are left unsaid.
 */
export function clubFaq(tiers: LoyaltyClub['tiers']): LoyaltyClub['faq'] {
  const money = (amount: number, locale: Locale) => formatPrice(amount, 'VND', locale);
  /** Every tier's name with what `say` gives for it. */
  const perTier = (locale: Locale, separator: string, say: (tier: LoyaltyClub['tiers'][number], name: string) => string) =>
    tiers.map((tier) => say(tier, getDictionary(locale).tiers[tier.id])).join(separator);
  const thresholds = (locale: Locale) => perTier(locale, ', ', (tier, name) => `${name} ${money(tier.minSpend, locale)}`);
  const birthdays = (locale: Locale) =>
    perTier(locale, '; ', (tier, name) => `${name}: ${birthdayOfferText(tier.birthdayOffer, getDictionary(locale).loyaltyClub.tiers).toLowerCase()}`);
  /** The account page's two lines on changing it. */
  const birthdayRule = (locale: Locale) => {
    const { birthdayOnce, birthdayLocked } = getDictionary(locale).account;
    return `${birthdayOnce}. ${birthdayLocked}.`;
  };
  const reload = (locale: Locale) => getDictionary(locale).loyaltyLookup.reload;
  const freeFrom = SPEND_TIERS.find((tier) => tier.reward === 'freeShipping')!.threshold;
  const entry = (id: string, question: LocalizedText, answer: LocalizedText) => ({ id, question, answer });

  return [
    entry('join', {
      vi: 'Đăng ký hội viên có mất phí không? Cách tham gia như thế nào?',
      en: 'Does membership cost anything? How do I join?',
    }, {
      vi: 'Không mất phí, và bạn không cần đăng ký. Chỉ cần đơn hàng đầu tiên giao thành công, số điện thoại của bạn sẽ tự động trở thành thẻ hội viên.',
      en: 'It is free, and there is nothing to sign up for. Once your first order is delivered, your phone number becomes your member card automatically.',
    }),
    entry('tier', {
      vi: 'Hạng thành viên được xét dựa trên tiêu chí nào?',
      en: 'What decides my member tier?',
    }, {
      vi: `Hạng thành viên tính theo tổng chi tiêu các đơn “Đã giao” (không tính đơn huỷ hoặc hoàn), cộng dồn trọn đời theo số điện thoại. Mức chi tiêu tối thiểu: ${thresholds('vi')}.`,
      en: `Your total spend on delivered orders (cancelled and returned orders do not count), added up for life under your phone number. Minimum spend: ${thresholds('en')}.`,
    }),
    entry('update', {
      vi: 'Sau bao lâu thì hệ thống update tổng tiền mua hàng?',
      en: 'How long until my total spend is updated?',
    }, {
      vi: `Đơn hàng được tính vào tổng chi tiêu khi ở trạng thái “Đã giao”. Kết quả tra cứu ghi rõ thời điểm cập nhật; bấm “${reload('vi')}” để xem số mới nhất.`,
      en: `An order counts toward your total once it is delivered. Your result says when it was updated; press “${reload('en')}” for the latest figures.`,
    }),
    entry('reset', {
      vi: 'Hạng thành viên có bị reset theo năm không?',
      en: 'Is my tier reset every year?',
    }, {
      vi: 'Không. Tổng chi tiêu được cộng dồn trọn đời theo số điện thoại.',
      en: 'No. Your total spend adds up for life under your phone number.',
    }),
    entry('returns', {
      vi: 'Đổi hàng hoặc trả hàng ảnh hưởng thế nào đến tích lũy và hạng thành viên?',
      en: 'How does an exchange or a return affect my total and my tier?',
    }, {
      vi: 'Đơn huỷ hoặc hoàn không được tính vào tổng chi tiêu, và hạng thành viên được xét theo tổng chi tiêu này.',
      en: 'A cancelled or returned order does not count toward your total spend, and your tier follows that total.',
    }),
    entry('birthday', {
      vi: 'Ưu đãi sinh nhật áp dụng thế nào? Tôi có sửa được ngày sinh không?',
      en: 'How does the birthday offer work? Can I change my date of birth?',
    }, {
      vi: `Ưu đãi áp dụng cho 01 đôi lens 6 tháng vào tháng sinh nhật. ${birthdays('vi')}. ${birthdayRule('vi')}`,
      en: `The offer is for 01 pair of 6-month lenses in your birthday month. ${birthdays('en')}. ${birthdayRule('en')}`,
    }),
    entry('freeship', {
      vi: 'Điều kiện để được Freeship là gì?',
      en: 'What do I need for free shipping?',
    }, {
      vi: `Đơn hàng từ ${money(freeFrom, 'vi')} được miễn phí vận chuyển.`,
      en: `Orders from ${money(freeFrom, 'en')} ship free.`,
    }),
    entry('lookup', {
      vi: 'Làm sao để tra cứu hạng thành viên và lịch sử tích lũy?',
      en: 'How do I look up my tier and what I have built up?',
    }, {
      vi: 'Nhập số điện thoại ở đầu trang này và xác thực bằng mã OTP để xem tổng chi tiêu tích lũy và hạng thành viên hiện tại. Nếu đã đăng nhập, bạn thấy ngay kết quả của mình.',
      en: 'Type your phone number at the top of this page and verify it with the OTP code to see your total spend and your current tier. If you are signed in, your own result is already there.',
    }),
  ];
}
