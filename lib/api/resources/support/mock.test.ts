import { describe, expect, it } from 'vitest';
import { policyNameSchema } from '@/lib/api/schemas/support';
import { mockSupport } from './mock';

describe('mockSupport', () => {
  it("lists the hub's six Policies in the drawn order (1330:72982), without the footer's two", async () => {
    const names = (await mockSupport.listHubPolicies()).map((policy) => policy.name);
    expect(names).toEqual(['returns-warranty', 'shipping', 'payment', 'privacy', 'membership', 'terms']);
    expect(policyNameSchema.options.filter((name) => !names.includes(name))).toEqual(['promotions', 'complaints']);
  });

  it('returns the eight questions with the answers their FAQ items carry (1330:72764), exactly as written', async () => {
    expect((await mockSupport.listFaqEntries()).map((entry) => [entry.question.vi, ...entry.answer.vi.map((paragraph) => paragraph.text)])).toEqual([
      ['Đăng ký hội viên có mất phí không? Cách tham gia như thế nào?', 'Không mất phí. Bạn tự động trở thành hội viên khi có đơn hàng giao thành công, định danh bằng số điện thoại đặt hàng.'],
      ['Hạng thành viên được xét dựa trên tiêu chí nào?', 'Dựa trên Tổng chi tiêu tích lũy chính thức (tổng tiền mua thành công) gắn với số điện thoại: từ 1.500.000đ Vilenser, 5.000.000đ Vip Vilenser, 10.000.000đ SVIP Vilenser.'],
      ['Sau bao lâu thì hệ thống update tổng tiền mua hàng?', 'Đơn giao thành công được giữ Tạm tính 15 ngày (lens 1 ngày / 1 tháng) hoặc 30 ngày (lens 3 / 6 tháng) — hết thời hạn hoàn tiền mới được kích hoạt để xét hạng.'],
      ['Hạng thành viên có bị reset theo năm không?', 'Không. Tích lũy được tính trọn đời theo số điện thoại.'],
      ['Đổi hàng hoặc trả hàng ảnh hưởng thế nào đến tích lũy và hạng thành viên?', 'Đổi ngang giá: giữ nguyên. Đổi giá cao hơn: cộng phần chênh lệch. Trả hàng & hoàn tiền: khấu trừ số tiền hoàn và xét lại hạng ngay nếu xuống dưới mốc.'],
      ['Ưu đãi sinh nhật áp dụng thế nào? Tôi có sửa được ngày sinh không?', 'Mã được phát hành tự động trong tháng sinh nhật, áp dụng cho tối đa 01 đôi lens 6 tháng (hoặc 02 chiếc lẻ). Ngày sinh chỉ nhập 01 lần và không thể tự chỉnh sửa.'],
      ['Điều kiện để được Freeship là gì?', 'Đơn hàng có giá trị sau chiết khấu hạng thành viên từ 280.000đ được giảm tối đa 30.000đ phí vận chuyển.'],
      ['Làm sao để tra cứu hạng thành viên và lịch sử tích lũy?', 'Vào trang Tra cứu hạng thành viên, nhập số điện thoại đặt hàng và mã OTP để xem hạng, tổng tích lũy và lịch sử giao dịch.'],
    ]);
  });
});
