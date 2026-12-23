import type { Policy } from '@/lib/api/schemas/support';

/**
 * The returns text exactly as Figma writes it (`1330:72498`), "1900 272737", "đường may" and "size" included: it is the
 * Policy's content (spec #499, Departs from Figma row 17). Each line is a line of the one paragraph drawn.
 */
const RETURNS_VI = `Vivimoon mong muốn mang lại trải nghiệm “WOW” cho mọi khách hàng — ngay cả sau khi đã mua và sử dụng sản phẩm.
Vì vậy, nếu bạn chưa thật sự hài lòng, Vivimoon sẵn sàng hỗ trợ đổi hàng trong vòng 60 ngày, dù sản phẩm đã được sử dụng.
1. Thời gian & phạm vi áp dụng
Thời gian đổi hàng: Trong vòng 60 ngày kể từ ngày mua hàng.
Áp dụng cho: Tất cả sản phẩm Vivimoon (bao gồm cả sản phẩm đã sử dụng).
Không áp dụng cho:
Các sản phẩm thuộc chương trình giảm giá, khuyến mãi đặc biệt hoặc thanh lý (có ghi chú rõ trên sản phẩm/hoá đơn).
2. Điều kiện chấp nhận đổi hàng
Vivimoon chấp nhận đổi trong các trường hợp:
Sản phẩm còn mới, nguyên tem mác và khách hàng muốn đổi sang mẫu/size khác;
Sản phẩm đã qua sử dụng nhưng khách hàng chưa hài lòng về trải nghiệm, hoặc cảm thấy không phù hợp;
Sản phẩm bị lỗi kỹ thuật do nhà sản xuất (đường may, chất liệu, phụ kiện, v.v.).
⚠️ Lưu ý: Vivimoon khuyến khích khách hàng trung thực chia sẻ lý do đổi hàng để chúng tôi có thể cải thiện sản phẩm và dịch vụ tốt hơn.
3. Hình thức & quy trình đổi hàng
Khách hàng có thể lựa chọn:
Mang sản phẩm trực tiếp đến bất kỳ cửa hàng Vivimoon nào để được hỗ trợ đổi ngay; hoặc
Liên hệ Online (Website, Fanpage, Hotline) để được hướng dẫn gửi hàng đổi về kho.
Vivimoon sẽ hỗ trợ khách hàng chọn sản phẩm mới có giá trị tương đương hoặc cao hơn (bù phần chênh lệch nếu có).
4. Chi phí phát sinh
Vivimoon chịu toàn bộ chi phí.
5. Liên hệ hỗ trợ
Website: www.vivimoon.me
Hotline: 1900 272737
Fanpage: Vivimoon
Hoặc trực tiếp tại cửa hàng Vivimoon gần nhất.`;

/** PROVISIONAL: our translation, line for line, until Vivimoon sends its own. */
const RETURNS_EN = `Vivimoon wants every customer to have a “WOW” experience — even after buying and using a product.
So if you are not truly satisfied, Vivimoon is happy to exchange it within 60 days, even if the product has been used.
1. Period & scope
Exchange period: Within 60 days of the purchase date.
Applies to: All Vivimoon products (including used products).
Does not apply to:
Products in a sale, special promotion or clearance (clearly noted on the product/invoice).
2. When an exchange is accepted
Vivimoon accepts an exchange in these cases:
The product is new with its tags intact, and you want a different style/size;
The product has been used, but you are not satisfied with the experience or feel it does not suit you;
The product has a manufacturing fault (stitching, material, accessories, etc.).
⚠️ Note: Vivimoon encourages you to share your reason for the exchange honestly, so we can improve our products and service.
3. How to exchange
You can choose to:
Bring the product to any Vivimoon store to exchange it on the spot; or
Contact us online (Website, Fanpage, Hotline) for how to send the product back to our warehouse.
Vivimoon will help you choose a new product of equal or higher value (you pay the difference, if any).
4. Costs
Vivimoon covers all costs.
5. Contact
Website: www.vivimoon.me
Hotline: 1900 272737
Fanpage: Vivimoon
Or visit your nearest Vivimoon store.`;

/** The eight Policies. Only the returns Policy has a text and a picture in the design; the others wait for Vivimoon's. The English titles are ours too. */
export const policies: Policy[] = [
  {
    name: 'returns-warranty',
    title: { vi: 'Đổi trả & bảo hành', en: 'Returns & warranty' },
    // The frame's own picture, 201 by 251: it shows soft until Vivimoon sends a larger one.
    image: '/images/policies/returns-warranty.jpg',
    body: {
      vi: [{ id: 'text', kind: 'paragraph', text: RETURNS_VI }],
      en: [{ id: 'text', kind: 'paragraph', text: RETURNS_EN }],
    },
  },
  { name: 'shipping', title: { vi: 'Vận chuyển', en: 'Shipping' } },
  { name: 'payment', title: { vi: 'Thanh toán', en: 'Payment' } },
  { name: 'privacy', title: { vi: 'Bảo mật thông tin', en: 'Privacy' } },
  { name: 'membership', title: { vi: 'Thành viên Vivimoon', en: 'Vivimoon membership' } },
  { name: 'terms', title: { vi: 'Điều khoản điều kiện', en: 'Terms and conditions' } },
  { name: 'promotions', title: { vi: 'Chính sách khuyến mãi', en: 'Promotions policy' } },
  { name: 'complaints', title: { vi: 'Tiếp nhận & xử lý khiếu nại', en: 'Complaints & resolution' } },
];
