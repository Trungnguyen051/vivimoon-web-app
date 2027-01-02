import type { FaqEntry } from '@/lib/api/schemas/support';

/**
 * The eight questions the Support hub draws (`1330:72764`), in its order, with the answers its FAQ items carry in their "Câu trả lời"
 * property. Shown as written, "15 ngày … 30 ngày", "SVIP Vilenser" and "1.500.000đ" included: "it is content" (spec #499, Departs from
 * Figma row 18). No answer is drawn with a link.
 *
 * PROVISIONAL, owner Vivimoon: the English is our translation until Vivimoon sends its own.
 */
export const faqEntries: FaqEntry[] = [
  {
    slug: 'dang-ky-hoi-vien',
    question: {
      vi: 'Đăng ký hội viên có mất phí không? Cách tham gia như thế nào?',
      en: 'Does membership cost anything? How do I join?',
    },
    answer: {
      vi: [{ id: 'text', text: 'Không mất phí. Bạn tự động trở thành hội viên khi có đơn hàng giao thành công, định danh bằng số điện thoại đặt hàng.' }],
      en: [{ id: 'text', text: 'It is free. You become a member automatically once an order of yours is delivered, identified by the phone number on the order.' }],
    },
    links: [],
  },
  {
    slug: 'tieu-chi-xet-hang',
    question: { vi: 'Hạng thành viên được xét dựa trên tiêu chí nào?', en: 'What decides my member tier?' },
    answer: {
      vi: [{ id: 'text', text: 'Dựa trên Tổng chi tiêu tích lũy chính thức (tổng tiền mua thành công) gắn với số điện thoại: từ 1.500.000đ Vilenser, 5.000.000đ Vip Vilenser, 10.000.000đ SVIP Vilenser.' }],
      en: [{ id: 'text', text: 'Your official total spend (the total of your successful purchases) under your phone number: from 1.500.000đ Vilenser, 5.000.000đ Vip Vilenser, 10.000.000đ SVIP Vilenser.' }],
    },
    links: [],
  },
  {
    slug: 'cap-nhat-tong-tien',
    question: { vi: 'Sau bao lâu thì hệ thống update tổng tiền mua hàng?', en: 'How long until my total spend is updated?' },
    answer: {
      vi: [{ id: 'text', text: 'Đơn giao thành công được giữ Tạm tính 15 ngày (lens 1 ngày / 1 tháng) hoặc 30 ngày (lens 3 / 6 tháng) — hết thời hạn hoàn tiền mới được kích hoạt để xét hạng.' }],
      en: [{ id: 'text', text: 'A delivered order is held as Provisional for 15 days (1-day / 1-month lenses) or 30 days (3 / 6-month lenses) — it counts toward your tier only once the refund period is over.' }],
    },
    links: [],
  },
  {
    slug: 'reset-hang-the',
    question: { vi: 'Hạng thành viên có bị reset theo năm không?', en: 'Is my tier reset every year?' },
    answer: {
      vi: [{ id: 'text', text: 'Không. Tích lũy được tính trọn đời theo số điện thoại.' }],
      en: [{ id: 'text', text: 'No. Your total adds up for life under your phone number.' }],
    },
    links: [],
  },
  {
    slug: 'doi-tra-va-hang-the',
    question: {
      vi: 'Đổi hàng hoặc trả hàng ảnh hưởng thế nào đến tích lũy và hạng thành viên?',
      en: 'How does an exchange or a return affect my total and my tier?',
    },
    answer: {
      vi: [{ id: 'text', text: 'Đổi ngang giá: giữ nguyên. Đổi giá cao hơn: cộng phần chênh lệch. Trả hàng & hoàn tiền: khấu trừ số tiền hoàn và xét lại hạng ngay nếu xuống dưới mốc.' }],
      en: [{ id: 'text', text: 'Exchange at the same price: nothing changes. Exchange at a higher price: the difference is added. Return & refund: the refunded amount is deducted, and your tier is reviewed at once if you fall below its threshold.' }],
    },
    links: [],
  },
  {
    slug: 'uu-dai-sinh-nhat',
    question: {
      vi: 'Ưu đãi sinh nhật áp dụng thế nào? Tôi có sửa được ngày sinh không?',
      en: 'How does the birthday offer work? Can I change my date of birth?',
    },
    answer: {
      vi: [{ id: 'text', text: 'Mã được phát hành tự động trong tháng sinh nhật, áp dụng cho tối đa 01 đôi lens 6 tháng (hoặc 02 chiếc lẻ). Ngày sinh chỉ nhập 01 lần và không thể tự chỉnh sửa.' }],
      en: [{ id: 'text', text: 'The code is issued automatically in your birthday month, for up to 01 pair of 6-month lenses (or 02 single lenses). Your date of birth is entered once only, and you cannot change it yourself.' }],
    },
    links: [],
  },
  {
    slug: 'dieu-kien-freeship',
    question: { vi: 'Điều kiện để được Freeship là gì?', en: 'What do I need for free shipping?' },
    answer: {
      vi: [{ id: 'text', text: 'Đơn hàng có giá trị sau chiết khấu hạng thành viên từ 280.000đ được giảm tối đa 30.000đ phí vận chuyển.' }],
      en: [{ id: 'text', text: 'An order worth 280.000đ or more after the member tier discount gets up to 30.000đ off its shipping fee.' }],
    },
    links: [],
  },
  {
    slug: 'tra-cuu-hang-the',
    question: { vi: 'Làm sao để tra cứu hạng thành viên và lịch sử tích lũy?', en: 'How do I look up my tier and what I have built up?' },
    answer: {
      vi: [{ id: 'text', text: 'Vào trang Tra cứu hạng thành viên, nhập số điện thoại đặt hàng và mã OTP để xem hạng, tổng tích lũy và lịch sử giao dịch.' }],
      en: [{ id: 'text', text: 'Go to the member tier lookup page and enter the phone number you order with and the OTP code to see your tier, your total and your transaction history.' }],
    },
    links: [],
  },
];
