import type { Product } from '@/lib/types';
import { cheapestVariant } from '@/lib/products/cheapest-variant';

/** The card's price as the backend would choose it: the mock takes the cheapest variant (spec #365). */
const withCardPrice = (p: Product): Product => {
  const { price, currency } = cheapestVariant(p);
  return { ...p, cardPrice: { price, currency } };
};

/** The powers the frames draw, as magnitudes in hundredths: 0, 0.5, 1, then 0.25 steps to 5, then 0.5 steps to 8 (spec #384). */
const DRAWN_POWERS = [0, 50, ...Array.from({ length: 17 }, (_, i) => 100 + i * 25), ...Array.from({ length: 6 }, (_, i) => 550 + i * 50)];
/** The ones the mobile quick-add frame (1127:1444) draws disabled, so the drawn frames render. */
const NOT_AVAILABLE = [350, 475, 550, 600, 650, 700, 750];

/** The lens's power chips as the backend would send them: the drawn powers its range reaches, stored below zero. */
const withPowers = (p: Product): Product => {
  if (!p.requiresRx) return p;
  const min = p.sphRange?.min ?? -10;
  const powers = DRAWN_POWERS.filter((h) => -h / 100 >= min).map((h) => ({ sph: -h / 100 || 0, available: !NOT_AVAILABLE.includes(h) }));
  return { ...p, powers };
};

/** "Kits yêu mắt", as the page top frames (1095:26210, 1129:2463) draw it. */
const KITS_YEU_MAT: NonNullable<Product['giftBox']> = {
  title: { vi: 'Mua lens 6 tháng, tặng Kits yêu mắt', en: 'Buy 6-month lenses, get the Eye Love Kit free' },
  image: '/images/products/gift-box-kit.png',
  items: [
    { id: 'case', text: { vi: 'Khay & bộ dụng cụ đeo lens', en: 'Lens case & fitting tools' } },
    { id: 'sticker', text: { vi: 'Sticker ghi hạn sử dụng', en: 'Expiry date sticker' } },
    { id: 'guide', text: { vi: 'Hướng dẫn sử dụng', en: 'How-to guide' } },
    { id: 'wipes', text: { vi: 'Khăn ướt làm sạch da', en: 'Cleansing wet wipes' } },
  ],
};

/** The backend's choice of Gift Box: the mock gives the kit to every 6-month lens (spec #384). */
const withGiftBox = (p: Product): Product => (p.replacement === 'sixMonth' ? { ...p, giftBox: KITS_YEU_MAT } : p);

const line = (vi: string, en: string) => ({ vi, en });
/** A text's lines as the read sends them, each with an id. */
const lines = (text: string, texts: ReturnType<typeof line>[]) => texts.map((t, i) => ({ id: `${text}-${i + 1}`, text: t }));

/** "Mô tả sản phẩm" as the description frames (1096:28941, 1129:4018) write it, less the lens's own name. */
const DRAWN_DETAILS = {
  table: {
    powerRange: line('0 - 8 độ (có bán cận lệch)', '0 to 8 dioptres (different powers per eye available)'),
    material: line('Silicone Hydrogel - chất liệu cao cấp trong sản xuất kính áp tròng', 'Silicone Hydrogel, a premium contact lens material'),
    expiry: line('06 tháng kể từ khi mở vỉ', '6 months from opening the blister'),
    color: line('Tự nhiên', 'Natural'),
    productLine: line('Vivimoon Breathable Lens - Lens cho mắt thở', 'Vivimoon Breathable Lens, lenses that let the eye breathe'),
    origin: line('Hàn Quốc', 'South Korea'),
  },
  texts: {
    features: {
      lines: lines('features', [
        line(
          'Chất liệu Silicone Hydrogel an toàn, cao cấp, cho “mắt thở” đúng nghĩa với lượng oxy thẩm thấu nhiều hơn gấp 5 lần so với chất liệu thông thường giúp đeo kính áp tròng êm ái, dễ chịu hơn, không lo phát sinh các bệnh về mắt.',
          'Safe, premium Silicone Hydrogel lets the eye truly breathe, passing five times more oxygen than ordinary materials, so the lenses feel soft and comfortable without worry of eye disease.',
        ),
        line('Thành phần nước 45% cho kính mỏng, mềm, không bị mất nước quá nhanh.', '45% water content keeps the lens thin and soft, and slow to dry out.'),
        line('Thiết kế đường viền cong chính xác ôm trọn bề mặt mắt giúp quá trình sử dụng lens êm, thoải mái', 'A precisely curved edge hugs the eye, so the lens stays smooth and comfortable.'),
        line('Sử dụng thiết kế và đóng gói dạng vỉ dễ bóc, dễ sử dụng, tiện lợi khi mang theo trong những chuyến đi xa.', 'Easy-peel blister packs are simple to use and handy to take on long trips.'),
      ]),
    },
    choosingPower: {
      intro: line(
        'CHAT VỚI VIVIMOON ĐỂ NHẬN TƯ VẤN ĐỘ CẬN CHÍNH XÁC NHẤT: LƯU Ý QUAN TRỌNG: Trước khi sử dụng kính áp tròng, nên đi kiểm tra lại khúc xạ mắt và đảm bảo thời điểm kiểm tra khúc xạ mắt không quá 6 tháng trước thời điểm chọn mua kính áp tròng.',
        'CHAT WITH VIVIMOON FOR THE MOST ACCURATE POWER ADVICE. IMPORTANT: before wearing contact lenses, have your eyes tested again, no more than 6 months before you buy.',
      ),
      lines: lines('choosingPower', [
        line('Độ cận < 2 diop: giữ nguyên độ cận để sử dụng', 'Under 2 dioptres: wear your own power'),
        line('Độ cận 2 - 5 diop: Giảm 0.25 diop để sử dụng', '2 to 5 dioptres: wear 0.25 dioptres less'),
        line('Độ cận >5 diop: Giảm 0.5 diop để sử dụng', 'Over 5 dioptres: wear 0.5 dioptres less'),
      ]),
    },
    useAndCare: {
      lines: lines('useAndCare', [
        line('Khi mới bắt đầu sử dụng lens, chỉ nên đeo lens từ 4h-6h, sau đó mới bắt đầu tăng lên mỗi ngày 2h để mắt làm quen với lens.', 'When you start, wear the lenses 4 to 6 hours a day, then add 2 hours a day as your eyes get used to them.'),
        line(
          'Nên ngâm lens 6h-8h trước khi sử dụng với nước ngâm lens chuyên dụng. Sau khi sử dụng xong cần vệ sinh lens bằng dung dịch ngâm rửa lens chuyên dụng. Sau đó bỏ lens vào khay đựng lens và ngâm lens với dung dịch ngâm lens chuyên dụng, nên ngâm úp mặt lens và luôn đảm bảo nước ngâm lens ngập mặt lens, xoay chặt nắp.',
          'Soak the lenses 6 to 8 hours in lens solution before wearing. After wearing, clean them with lens solution, then store them face down in the case, fully covered by solution, with the lid screwed tight.',
        ),
        line('Nếu không đeo lens thường xuyên nên vệ sinh lens và thay mới nước ngâm lens 2 - 3 ngày /1 lần, kiểm tra kĩ thời hạn sử dụng nước ngâm sau khi mở nắp.', 'If you do not wear them often, clean the lenses and change the solution every 2 to 3 days, and check the solution’s expiry once opened.'),
        line('Nhỏ mắt chuyên dụng khi đeo lens là sản phẩm cần thiết trong quá trình đeo lens, nhỏ mắt 1-3h/lần tùy thể trạng mắt sẽ cung cấp độ ẩm cho mắt, tránh mỏi mắt, khô mắt trong quá trình sử dụng.', 'Lens-safe eye drops every 1 to 3 hours keep the eyes moist and stop them tiring or drying out.'),
        line('Trước khi đeo hoặc tháo lens nên rửa tay bằng xà phòng và lau tay khô bằng khăn sạch.', 'Wash your hands with soap and dry them on a clean towel before putting lenses in or out.'),
        line('Nên đeo và tháo lens bằng dụng cụ đeo, sử dụng dung dịch ngâm lens chuyên dụng để vệ sinh đầu dụng cụ đeo lens', 'Use the fitting tool to put lenses in and out, and clean its tip with lens solution.'),
        line('Đeo lens trước khi trang điểm và tháo lens trước khi tẩy trang', 'Put lenses in before makeup and take them out before removing it.'),
        line('Không đeo lens khi đi ngủ, lens không tiếp xúc với bất kỳ nước nào ngoài nước ngâm chuyên dụng', 'Never sleep in lenses, and keep them away from any water but lens solution.'),
        line('Không sử dụng lens sau ngày hết hạn được in trên vỉ lens', 'Do not wear lenses past the expiry date printed on the blister.'),
        line('Để tốt cho mắt, nên thay mới lens sau khoảng 1/2 thời hạn sử dụng hoặc 2/3 thời hạn sử dụng.', 'For healthy eyes, replace lenses after about half to two thirds of their wear life.'),
        line('Không sử dụng lens khi đang bị khô mắt, viêm giác mạc hoặc bị các bệnh về mắt.', 'Do not wear lenses with dry eyes, keratitis or any eye disease.'),
      ]),
    },
  },
  image: '/images/products/hazel-monthly-1.jpg',
};

const TONE_PICTURE = '/images/products/makeup-tones/natural.png';

/** "Tông make up gợi ý": the drawn tone (1095:27698) and two more, so the carousel has somewhere to go. */
const DRAWN_TONES: NonNullable<Product['makeupTones']> = [
  {
    id: 'tone-natural',
    title: line('Tự nhiên trong trẻo', 'Clear and natural'),
    text: line(
      'Lens mang đến hiệu ứng đôi mắt long lanh, nhẹ nhàng và tự nhiên, cực kỳ phù hợp với những layout makeup trong trẻo. Tông màu lens hài hòa, giúp ánh nhìn thêm mềm mại, có chiều sâu mà không làm mất đi nét tự nhiên. Một lựa chọn hoàn hảo cho nàng yêu thích vẻ đẹp thanh thoát, ngọt ngào và tươi tắn mỗi ngày!',
      'The lens gives a soft, glossy, natural eye that suits a clear makeup look. Its balanced tone makes the gaze gentler and deeper without losing the natural look: a perfect pick if you love a light, sweet and fresh look every day.',
    ),
    image: TONE_PICTURE,
  },
  {
    id: 'tone-sweet',
    title: line('Ngọt ngào hồng đào', 'Sweet peach'),
    text: line(
      'Kết hợp cùng tông makeup hồng đào, lens giúp đôi mắt thêm trong veo và dịu dàng, hợp cho những buổi hẹn hò hay dạo phố cuối tuần.',
      'With peach-pink makeup the lens makes the eyes look clearer and gentler, right for a date or a weekend walk.',
    ),
    image: TONE_PICTURE,
  },
  {
    id: 'tone-smoky',
    title: line('Sắc sảo cá tính', 'Sharp and bold'),
    text: line(
      'Với layout mắt khói hay kẻ mắt đậm, lens tạo chiều sâu cho ánh nhìn, giúp tổng thể thêm sắc nét và cuốn hút khi đi tiệc.',
      'With a smoky eye or a bold liner the lens adds depth to the gaze, for a sharper, more striking party look.',
    ),
    image: TONE_PICTURE,
  },
];

/** "Đánh giá từ người mua": the four drawn photos (1097:30402). */
const DRAWN_BUYER_PHOTOS: NonNullable<Product['buyerPhotos']> = [1, 2, 3, 4].map((n) => ({
  id: `buyer-photo-${n}`, image: `/images/products/buyer-photos/photo-${n}.jpg`,
}));

/**
 * The backend's choice of description, tones and buyers' photos: the mock gives the drawn ones to the
 * 6-month lenses, the description named for each (spec #384).
 */
const withDetails = (p: Product): Product => (p.replacement === 'sixMonth'
  ? {
    ...p,
    details: { ...DRAWN_DETAILS, table: { ...DRAWN_DETAILS.table, name: line(`Kính áp tròng cận VIVIMOON LENS ${p.name}`, `VIVIMOON LENS myopia contact lenses ${p.name}`) } },
    makeupTones: DRAWN_TONES,
    buyerPhotos: DRAWN_BUYER_PHOTOS,
  }
  : p);

export const products: Product[] = ([
  {
    id: 'p-aqua-daily',
    slug: 'aqua-daily-clear',
    name: 'Aqua Daily Clear',
    brandId: 'vivimoon',
    brandName: 'Vivimoon',
    productLine: 'trongSuot',
    replacement: 'daily',
    makeupStyles: ['natural'], series: ['clear'], occasions: ['daily'],
    description:
      'Ultra-breathable daily disposable lenses with high moisture retention for all-day comfort.',
    images: ['/images/products/aqua-daily-1.jpg', '/images/products/aqua-daily-2.jpg'],
    cardImages: { closeUp: '/images/products/aqua-daily-1.jpg', eye: '/images/products/aqua-daily-1.jpg', face: '/images/products/aqua-daily-2.jpg' },
    badges: ['bestseller'],
    cardBadge: 'bestseller',
    specs: {
      material: 'Silicone Hydrogel',
      waterContent: '55%',
      baseCurve: '8.6mm',
      diameter: '14.2mm',
      origin: 'South Korea',
    },
    requiresRx: true,
    sphRange: { min: -10, max: 0 },
    variants: [
      {
        id: 'p-aqua-daily-30',
        sku: 'AQD-30',
        price: 125_000,
        currency: 'VND',
        stock: 120,
      },
    ],
    rating: 4.6,
    reviewCount: 2,
    // Pair 50 + drops 3 + tray 2 = 55 apart.
    bundle: { accessoryIds: ['a-nuoc-nho-mat', 'a-khay-dung'], price: 330_000 }, // PROVISIONAL: 354.000₫ apart
    subtitle: 'Lens trong suốt 1 ngày · Silicone Hydrogel ngậm nước 55%',
    soldCount: 3200,
    comfort: { wearHours: 12, sensitiveEyes: true },
    videos: [
      {
        id: 'aqua-tv-1',
        title: { vi: 'Look tự nhiên đi học', en: 'A natural look for class' },
        poster: '/images/tv-thumb-1.jpg',
        url: 'https://www.tiktok.com/@vivimoon.official',
        video: '/videos/tv-1.webm',
        views: 128000,
      },
      {
        id: 'aqua-tv-2',
        title: { vi: 'Makeup tone hồng hẹn hò', en: 'Pink-toned makeup for a date' },
        poster: '/images/tv-thumb-2.jpg',
        url: 'https://www.tiktok.com/@vivimoon.official',
        video: '/videos/tv-2.webm',
        views: 96000,
      },
      {
        id: 'aqua-tv-3',
        title: { vi: 'Đeo 10h đi làm có khô?', en: 'Ten hours at work: does it dry out?' },
        poster: '/images/tv-thumb-3.jpg',
        url: 'https://www.tiktok.com/@vivimoon.official',
        video: '/videos/tv-3.webm',
        views: 74000,
      },
      {
        id: 'aqua-tv-4',
        title: { vi: 'Kỷ yếu cùng Aqua', en: 'Yearbook day with Aqua' },
        poster: '/images/tv-thumb-4.jpg',
        url: 'https://www.tiktok.com/@vivimoon.official',
        video: '/videos/tv-4.webm',
        views: 51000,
      },
      // Two more than four across, so the desktop carousel has somewhere to go (1097:30940 draws its arrows and dots).
      {
        id: 'aqua-tv-5',
        title: { vi: 'Look tự nhiên đi làm', en: 'A natural look for work' },
        poster: '/images/tv-thumb-1.jpg',
        url: 'https://www.tiktok.com/@vivimoon.official',
        video: '/videos/tv-1.webm',
        views: 42000,
      },
      {
        id: 'aqua-tv-6',
        title: { vi: 'Makeup đi tiệc cuối năm', en: 'Year-end party makeup' },
        poster: '/images/tv-thumb-3.jpg',
        url: 'https://www.tiktok.com/@vivimoon.official',
        video: '/videos/tv-3.webm',
        views: 37000,
      },
    ],
    faq: [
      {
        id: 'faq-1',
        question: { vi: 'Đeo có cộm, khô mắt không?', en: 'Will it feel gritty or dry?' },
        answer: {
          vi: 'Chất liệu ngậm nước cao giữ ẩm suốt ngày, viền lens mỏng nên gần như không cảm giác cộm. Nếu khô, nhỏ 1–2 giọt nước nhỏ mắt dành cho lens.',
          en: 'The high-moisture material stays hydrated all day and the thin edge is barely felt. If your eyes feel dry, add one or two drops of lens-safe eye drops.',
        },
      },
      {
        id: 'faq-2',
        question: { vi: 'Đeo được bao lâu mỗi ngày?', en: 'How many hours a day can I wear it?' },
        answer: {
          vi: 'Khuyến nghị tối đa 12 giờ mỗi ngày. Tháo lens trước khi ngủ và cho mắt nghỉ ít nhất 6 tiếng.',
          en: 'Up to 12 hours a day. Take the lenses out before sleeping and give your eyes at least six hours off.',
        },
      },
      {
        id: 'faq-3',
        question: { vi: 'Mắt nhạy cảm có dùng được không?', en: 'Can I wear it with sensitive eyes?' },
        answer: {
          vi: 'Được. Bắt đầu với 4–6 tiếng trong vài ngày đầu rồi tăng dần. Nếu đỏ hoặc rát, tháo lens ngay và nghỉ đeo.',
          en: 'Yes. Start with four to six hours for the first few days and build up. If your eyes turn red or sting, take the lenses out and rest.',
        },
      },
      {
        id: 'faq-4',
        question: { vi: 'Người mới có khó đeo không?', en: 'Is it hard for a first-timer?' },
        answer: {
          vi: 'Không khó. Lần đầu thường mất 5–10 phút; sau vài ngày bạn sẽ đeo được trong chưa đầy một phút.',
          en: 'Not at all. The first time usually takes five to ten minutes; after a few days it takes under a minute.',
        },
      },
      {
        id: 'faq-5',
        question: { vi: 'Mặt trong/mặt ngoài phân biệt thế nào?', en: 'How do I tell the inside from the outside?' },
        answer: {
          vi: 'Đặt lens lên đầu ngón tay: mặt đúng có dạng hình chén với viền cong lên đều; mặt ngược có viền loe ra ngoài.',
          en: 'Rest the lens on a fingertip: the right way round it is a bowl with an even upturned rim; inside out, the rim flares outward.',
        },
      },
    ],
  },
  {
    id: 'p-breeze-daily',
    slug: 'breeze-daily-clear',
    name: 'Breeze Daily Clear',
    brandId: 'vivimoon',
    brandName: 'Vivimoon',
    productLine: 'trongSuot',
    replacement: 'daily',
    subtitle: 'Trong suốt khoá ẩm · mắt nhạy cảm', soldCount: 640,
    makeupStyles: ['natural'], series: ['clear'], occasions: ['daily'],
    description:
      'Lightweight daily lenses engineered for sensitive eyes, with a smooth, low-profile edge design.',
    images: ['/images/products/breeze-daily-1.jpg', '/images/products/breeze-daily-2.jpg'],
    badges: ['new'],
    cardBadge: 'new',
    specs: {
      material: 'Hydrogel',
      waterContent: '58%',
      baseCurve: '8.7mm',
      diameter: '14.0mm',
      origin: 'South Korea',
    },
    requiresRx: true,
    sphRange: { min: -8, max: 0 },
    variants: [
      {
        id: 'p-breeze-daily-30',
        sku: 'BRZ-30',
        price: 110_000,
        currency: 'VND',
        stock: 90,
      },
    ],
    rating: 4.4,
    reviewCount: 0,
  },
  {
    id: 'p-ocean-biweekly',
    slug: 'ocean-3month-clear',
    name: 'Ocean 3-Month Clear',
    brandId: 'vivimoon',
    brandName: 'Vivimoon',
    productLine: 'trongSuot',
    replacement: 'threeMonth',
    subtitle: 'Trong suốt mắt thở · 3 tháng', soldCount: 380,
    makeupStyles: ['natural'], series: ['clear'], occasions: [],
    description:
      'Reusable 3-month lenses offering consistent clarity and reliable hydration between replacements.',
    images: ['/images/products/ocean-biweekly-1.jpg', '/images/products/ocean-biweekly-2.jpg'],
    badges: [],
    specs: {
      material: 'Silicone Hydrogel',
      waterContent: '52%',
      baseCurve: '8.6mm',
      diameter: '14.2mm',
      origin: 'South Korea',
    },
    requiresRx: true,
    sphRange: { min: -6, max: 0 },
    variants: [
      {
        id: 'p-ocean-biweekly-6',
        sku: 'OCB-6',
        price: 140_000,
        currency: 'VND',
        stock: 70,
      },
    ],
    rating: 4.3,
    reviewCount: 0,
  },
  {
    id: 'p-hazel-monthly',
    slug: 'hazel-monthly-colored',
    name: 'Hazel Monthly Colored',
    brandId: 'vivimoon',
    brandName: 'Vivimoon',
    productLine: 'coMau',
    replacement: 'monthly',
    makeupStyles: ['natural', 'orange'], series: ['eyeconic'], occasions: ['daily', 'graduation'],
    description:
      'Monthly colored lenses with a natural gradient pattern for a subtle, everyday enhancement.',
    images: ['/images/products/hazel-monthly-1.jpg', '/images/products/hazel-monthly-2.jpg'],
    badges: [],
    specs: {
      material: 'Hydrogel',
      waterContent: '48%',
      baseCurve: '8.6mm',
      diameter: '14.5mm',
      graphicDiameter: '13.6mm',
      origin: 'South Korea',
    },
    requiresRx: true,
    sphRange: { min: -10, max: 0 },
    variants: [
      {
        id: 'p-hazel-monthly-brown-30',
        sku: 'HZM-BR-30',
        color: 'brown',
        colorLabel: 'Hazel Brown',
        // Collapsed from two pack-size variants (M6.4, #27) — this keeps the
        // smaller 10-pack's price, not the 30-pack's.
        price: 100_000,
        currency: 'VND',
        stock: 30,
      },
      {
        id: 'p-hazel-monthly-gray-30',
        sku: 'HZM-GR-30',
        color: 'gray',
        colorLabel: 'Storm Gray',
        price: 100_000,
        currency: 'VND',
        stock: 25,
      },
    ],
    rating: 4.7,
    reviewCount: 0,
    subtitle: 'Lens màu 1 tháng · Nâu mật ong, viền mềm tự nhiên',
    soldCount: 2100,
    comfort: { wearHours: 10, sensitiveEyes: true },
    makeupTones: DRAWN_TONES,
    buyerPhotos: DRAWN_BUYER_PHOTOS,
    faq: [
      {
        id: 'faq-1',
        question: { vi: 'Đeo có cộm, khô mắt không?', en: 'Will it feel gritty or dry?' },
        answer: {
          vi: 'Chất liệu ngậm nước cao giữ ẩm suốt ngày, viền lens mỏng nên gần như không cảm giác cộm. Nếu khô, nhỏ 1–2 giọt nước nhỏ mắt dành cho lens.',
          en: 'The high-moisture material stays hydrated all day and the thin edge is barely felt. If your eyes feel dry, add one or two drops of lens-safe eye drops.',
        },
      },
      {
        id: 'faq-2',
        question: { vi: 'Đeo được bao lâu mỗi ngày?', en: 'How many hours a day can I wear it?' },
        answer: {
          vi: 'Khuyến nghị tối đa 10 giờ mỗi ngày. Tháo lens trước khi ngủ và cho mắt nghỉ ít nhất 6 tiếng.',
          en: 'Up to 10 hours a day. Take the lenses out before sleeping and give your eyes at least six hours off.',
        },
      },
      {
        id: 'faq-3',
        question: { vi: 'Mắt nhạy cảm có dùng được không?', en: 'Can I wear it with sensitive eyes?' },
        answer: {
          vi: 'Được. Bắt đầu với 4–6 tiếng trong vài ngày đầu rồi tăng dần. Nếu đỏ hoặc rát, tháo lens ngay và nghỉ đeo.',
          en: 'Yes. Start with four to six hours for the first few days and build up. If your eyes turn red or sting, take the lenses out and rest.',
        },
      },
      {
        id: 'faq-4',
        question: { vi: 'Người mới có khó đeo không?', en: 'Is it hard for a first-timer?' },
        answer: {
          vi: 'Không khó. Lần đầu thường mất 5–10 phút; sau vài ngày bạn sẽ đeo được trong chưa đầy một phút.',
          en: 'Not at all. The first time usually takes five to ten minutes; after a few days it takes under a minute.',
        },
      },
      {
        id: 'faq-5',
        question: { vi: 'Mặt trong/mặt ngoài phân biệt thế nào?', en: 'How do I tell the inside from the outside?' },
        answer: {
          vi: 'Đặt lens lên đầu ngón tay: mặt đúng có dạng hình chén với viền cong lên đều; mặt ngược có viền loe ra ngoài.',
          en: 'Rest the lens on a fingertip: the right way round it is a bowl with an even upturned rim; inside out, the rim flares outward.',
        },
      },
    ],
  },
  {
    id: 'p-onyx-monthly',
    slug: 'onyx-monthly-colored',
    name: 'Onyx Monthly Colored',
    brandId: 'vivimoon',
    brandName: 'Vivimoon',
    productLine: 'coMau',
    replacement: 'monthly',
    subtitle: 'Đen tự nhiên · viền mềm', soldCount: 900,
    makeupStyles: ['natural', 'smoky'], series: ['lenspresso'], occasions: ['party', 'wedding'],
    description:
      'Monthly colored lenses with a soft black limbal ring, for definition without an obvious circle-lens look.',
    // Shares Hazel Monthly's photography until black-lens imagery exists (#55), so
    // this product shows brown lenses on its card and PDP. The colour is carried by
    // colorLabel, not the photo, but it reads as a bug until the real images land.
    images: ['/images/products/hazel-monthly-1.jpg', '/images/products/hazel-monthly-2.jpg'],
    badges: [],
    specs: {
      material: 'Silicone Hydrogel',
      waterContent: '45%',
      baseCurve: '8.6mm',
      diameter: '14.2mm',
      graphicDiameter: '13.8mm',
      origin: 'South Korea',
    },
    requiresRx: true,
    sphRange: { min: -5, max: 0 },
    // One black variant, not two shades: productSchema rejects a product whose
    // variants repeat a color, since color is the only thing that tells variants apart.
    variants: [
      {
        id: 'p-onyx-monthly-black-30',
        sku: 'ONX-BK-30',
        color: 'black',
        colorLabel: 'Natural Black',
        price: 105_000,
        currency: 'VND',
        stock: 26,
      },
    ],
    rating: 4.6,
    reviewCount: 0,
  },
  {
    id: 'p-mystic-daily',
    slug: 'mystic-daily-colored',
    name: 'Mystic Daily Colored',
    brandId: 'vivimoon',
    brandName: 'Vivimoon',
    // The one vân nhũ fixture — a glitter-textured colored lens, the third
    // real Vivimoon line alongside trong suốt and có màu.
    productLine: 'vanNhu',
    replacement: 'daily',
    makeupStyles: ['pink', 'smoky'], series: ['eyeconic'], occasions: ['graduation', 'party'],
    description:
      'Daily colored lenses with vivid pigmentation, currently on sale for a limited time.',
    images: ['/images/products/mystic-daily-1.jpg', '/images/products/mystic-daily-2.jpg'],
    cardImages: { closeUp: '/images/products/mystic-daily-2.jpg', eye: '/images/products/mystic-daily-1.jpg', face: '/images/products/mystic-daily-2.jpg' },
    badges: ['sale'],
    cardBadge: 'sale',
    discountPercent: 25,
    specs: {
      material: 'Hydrogel',
      waterContent: '50%',
      baseCurve: '8.6mm',
      diameter: '14.2mm',
      graphicDiameter: '13.3mm',
      origin: 'South Korea',
    },
    requiresRx: true,
    sphRange: { min: -8, max: 0 },
    variants: [
      {
        id: 'p-mystic-daily-violet-30',
        sku: 'MYS-VI-30',
        color: 'violet',
        colorLabel: 'Mystic Violet',
        // Collapsed from two pack-size variants (M6.4, #27) — this keeps the
        // smaller 10-pack's price (and compareAt), not the 30-pack's.
        price: 90_000,
        compareAtPrice: 120_000,
        currency: 'VND',
        stock: 20,
      },
    ],
    rating: 4.5,
    reviewCount: 0,
    // Pair 36 + drops 3 + tray 2 = 41 apart.
    bundle: { accessoryIds: ['a-nuoc-nho-mat', 'a-khay-dung'], price: 260_000 }, // PROVISIONAL: 284.000₫ apart
    subtitle: 'Lens vân nhũ 1 ngày · Tím khói ánh nhũ',
    soldCount: 1500,
    comfort: { wearHours: 8, sensitiveEyes: false },
    videos: [
      {
        id: 'mystic-tv-1',
        title: { vi: 'Look tự nhiên đi học', en: 'A natural look for class' },
        poster: '/images/tv-thumb-1.jpg',
        url: 'https://www.tiktok.com/@vivimoon.official',
        video: '/videos/tv-1.webm',
        views: 128000,
      },
      {
        id: 'mystic-tv-2',
        title: { vi: 'Makeup tone hồng hẹn hò', en: 'Pink-toned makeup for a date' },
        poster: '/images/tv-thumb-2.jpg',
        url: 'https://www.tiktok.com/@vivimoon.official',
        video: '/videos/tv-2.webm',
        views: 96000,
      },
      {
        id: 'mystic-tv-3',
        title: { vi: 'Đeo 10h đi làm có khô?', en: 'Ten hours at work: does it dry out?' },
        poster: '/images/tv-thumb-3.jpg',
        url: 'https://www.tiktok.com/@vivimoon.official',
        video: '/videos/tv-3.webm',
        views: 74000,
      },
      {
        id: 'mystic-tv-4',
        title: { vi: 'Kỷ yếu cùng Mystic', en: 'Yearbook day with Mystic' },
        poster: '/images/tv-thumb-4.jpg',
        url: 'https://www.tiktok.com/@vivimoon.official',
        video: '/videos/tv-4.webm',
        views: 51000,
      },
    ],
    makeupTones: DRAWN_TONES,
    buyerPhotos: DRAWN_BUYER_PHOTOS,
    faq: [
      {
        id: 'faq-1',
        question: { vi: 'Đeo có cộm, khô mắt không?', en: 'Will it feel gritty or dry?' },
        answer: {
          vi: 'Chất liệu ngậm nước cao giữ ẩm suốt ngày, viền lens mỏng nên gần như không cảm giác cộm. Nếu khô, nhỏ 1–2 giọt nước nhỏ mắt dành cho lens.',
          en: 'The high-moisture material stays hydrated all day and the thin edge is barely felt. If your eyes feel dry, add one or two drops of lens-safe eye drops.',
        },
      },
      {
        id: 'faq-2',
        question: { vi: 'Đeo được bao lâu mỗi ngày?', en: 'How many hours a day can I wear it?' },
        answer: {
          vi: 'Khuyến nghị tối đa 8 giờ mỗi ngày. Tháo lens trước khi ngủ và cho mắt nghỉ ít nhất 6 tiếng.',
          en: 'Up to 8 hours a day. Take the lenses out before sleeping and give your eyes at least six hours off.',
        },
      },
      {
        id: 'faq-3',
        question: { vi: 'Mắt nhạy cảm có dùng được không?', en: 'Can I wear it with sensitive eyes?' },
        answer: {
          vi: 'Được. Bắt đầu với 4–6 tiếng trong vài ngày đầu rồi tăng dần. Nếu đỏ hoặc rát, tháo lens ngay và nghỉ đeo.',
          en: 'Yes. Start with four to six hours for the first few days and build up. If your eyes turn red or sting, take the lenses out and rest.',
        },
      },
      {
        id: 'faq-4',
        question: { vi: 'Người mới có khó đeo không?', en: 'Is it hard for a first-timer?' },
        answer: {
          vi: 'Không khó. Lần đầu thường mất 5–10 phút; sau vài ngày bạn sẽ đeo được trong chưa đầy một phút.',
          en: 'Not at all. The first time usually takes five to ten minutes; after a few days it takes under a minute.',
        },
      },
      {
        id: 'faq-5',
        question: { vi: 'Mặt trong/mặt ngoài phân biệt thế nào?', en: 'How do I tell the inside from the outside?' },
        answer: {
          vi: 'Đặt lens lên đầu ngón tay: mặt đúng có dạng hình chén với viền cong lên đều; mặt ngược có viền loe ra ngoài.',
          en: 'Rest the lens on a fingertip: the right way round it is a bowl with an even upturned rim; inside out, the rim flares outward.',
        },
      },
    ],
  },
  {
    id: 'p-torica-monthly',
    slug: 'torica-monthly-clear',
    name: 'Torica Monthly Clear',
    brandId: 'vivimoon',
    brandName: 'Vivimoon',
    productLine: 'trongSuot',
    replacement: 'monthly',
    subtitle: 'Trong suốt mắt thở · ôm định vị', soldCount: 120,
    makeupStyles: ['natural'], series: ['clear'], occasions: [],
    description:
      'Monthly clear lenses with a stabilized fit that holds its position for sharp vision all day.',
    images: ['/images/products/torica-monthly-1.jpg', '/images/products/torica-monthly-2.jpg'],
    badges: [],
    specs: {
      material: 'Silicone Hydrogel',
      waterContent: '46%',
      baseCurve: '8.7mm',
      diameter: '14.5mm',
      origin: 'South Korea',
    },
    requiresRx: true,
    sphRange: { min: -10, max: 0 },
    variants: [
      {
        id: 'p-torica-monthly-6',
        sku: 'TRM-6',
        // PROVISIONAL mock price, set above 300K so the "Trên 300K" preset matches a lens.
        price: 320_000,
        currency: 'VND',
        stock: 35,
      },
    ],
    rating: 4.2,
    reviewCount: 0,
  },
  {
    id: 'p-torica-biweekly',
    slug: 'torica-6month-clear',
    name: 'Torica 6-Month Clear',
    brandId: 'vivimoon',
    brandName: 'Vivimoon',
    productLine: 'trongSuot',
    replacement: 'sixMonth',
    subtitle: 'Trong suốt mắt thở · 6 tháng', soldCount: 210,
    makeupStyles: ['natural'], series: ['clear'], occasions: ['daily'],
    description:
      '6-month clear lenses offering precise vision and consistent all-day comfort.',
    images: [
      '/images/products/torica-biweekly-1.jpg',
      '/images/products/torica-biweekly-2.jpg',
    ],
    badges: [],
    specs: {
      material: 'Silicone Hydrogel',
      waterContent: '47%',
      baseCurve: '8.6mm',
      diameter: '14.3mm',
      origin: 'South Korea',
    },
    requiresRx: true,
    sphRange: { min: -8, max: 0 },
    variants: [
      {
        id: 'p-torica-biweekly-6',
        sku: 'TRB-6',
        price: 160_000,
        currency: 'VND',
        stock: 40,
      },
    ],
    rating: 4.1,
    reviewCount: 0,
  },
  {
    id: 'p-focalpro-monthly',
    slug: 'focalpro-monthly-clear',
    name: 'Focalpro Monthly Clear',
    brandId: 'vivimoon',
    brandName: 'Vivimoon',
    productLine: 'trongSuot',
    replacement: 'monthly',
    subtitle: 'Trong suốt mắt thở · 1 tháng', soldCount: 150,
    makeupStyles: ['natural'], series: ['clear'], occasions: [],
    description:
      'Monthly clear lenses providing seamless, stable vision correction from morning to night.',
    images: [
      '/images/products/focalpro-monthly-1.jpg',
      '/images/products/focalpro-monthly-2.jpg',
    ],
    badges: [],
    specs: {
      material: 'Silicone Hydrogel',
      waterContent: '45%',
      baseCurve: '8.7mm',
      diameter: '14.4mm',
      origin: 'South Korea',
    },
    requiresRx: true,
    sphRange: { min: -6, max: 0 },
    variants: [
      {
        id: 'p-focalpro-monthly-6',
        sku: 'FPM-6',
        price: 210_000,
        currency: 'VND',
        stock: 30,
      },
    ],
    rating: 4.4,
    reviewCount: 0,
  },
  {
    id: 'p-focalpro-daily',
    slug: 'focalpro-daily-clear',
    name: 'Focalpro Daily Clear',
    brandId: 'vivimoon',
    brandName: 'Vivimoon',
    productLine: 'trongSuot',
    replacement: 'daily',
    subtitle: 'Trong suốt khoá ẩm · 1 ngày', soldCount: 330,
    makeupStyles: ['natural'], series: ['clear'], occasions: ['daily'],
    description:
      'Daily disposable clear lenses for effortless vision correction without the upkeep.',
    images: ['/images/products/focalpro-daily-1.jpg', '/images/products/focalpro-daily-2.jpg'],
    badges: [],
    specs: {
      material: 'Hydrogel',
      waterContent: '54%',
      baseCurve: '8.6mm',
      diameter: '14.2mm',
      origin: 'South Korea',
    },
    requiresRx: true,
    sphRange: { min: -10, max: 0 },
    variants: [
      {
        id: 'p-focalpro-daily-30',
        sku: 'FPD-30',
        price: 180_000,
        currency: 'VND',
        stock: 50,
      },
    ],
    rating: 4.3,
    reviewCount: 0,
  },
  /*
   * The wireframe's own lenses (Figma PLP 55:2), added so the collection sidebar's counts
   * and its "Xem thêm" paging have a real catalog to work over (#194). They reuse the
   * existing photography until their own exists, the same stand-in Onyx Monthly uses.
   */
  {
    id: 'p-sandkiss', slug: 'sandkiss', name: 'Sandkiss', brandId: 'vivimoon', brandName: 'Vivimoon',
    productLine: 'coMau', replacement: 'monthly',
    subtitle: 'Nâu cát tự nhiên · giãn nhẹ', soldCount: 3200,
    makeupStyles: ['natural', 'orange'], series: ['eyeconic'], occasions: ['daily', 'graduation'],
    description: 'A sandy brown monthly lens with a soft outer ring for a natural, slightly brighter eye.',
    images: ['/images/products/hazel-monthly-1.jpg', '/images/products/hazel-monthly-2.jpg'],
    badges: ['bestseller'],
    cardBadge: 'bestseller',
    discountPercent: 28,
    specs: { material: 'Hydrogel', waterContent: '50%', baseCurve: '8.6mm', diameter: '14.2mm', graphicDiameter: '13.3mm', origin: 'South Korea' },
    requiresRx: true,
    sphRange: { min: -5, max: 0 },
    variants: [
      { id: 'p-sandkiss-brown', sku: 'SDK-BR', color: 'brown', colorLabel: 'Sand Brown', price: 95_000, currency: 'VND', stock: 60 },
      { id: 'p-sandkiss-gray', sku: 'SDK-GR', color: 'gray', colorLabel: 'Sand Gray', price: 95_000, currency: 'VND', stock: 40 },
      { id: 'p-sandkiss-black', sku: 'SDK-BK', color: 'black', colorLabel: 'Sand Black', price: 95_000, currency: 'VND', stock: 35 },
    ],
    rating: 4.9, reviewCount: 0,
  },
  {
    id: 'p-shadow-end', slug: 'shadow-end', name: 'Shadow End', brandId: 'vivimoon', brandName: 'Vivimoon',
    productLine: 'coMau', replacement: 'monthly',
    subtitle: 'Viền khói sâu · mắt thở', soldCount: 860,
    makeupStyles: ['smoky'], series: ['lenspresso'], occasions: ['graduation', 'party'],
    description: 'A smoky black-gray monthly lens with a deep limbal ring, in breathable silicone hydrogel.',
    images: ['/images/products/hazel-monthly-2.jpg', '/images/products/hazel-monthly-1.jpg'],
    badges: ['new'],
    cardBadge: 'new',
    specs: { material: 'Silicone Hydrogel', waterContent: '46%', baseCurve: '8.6mm', diameter: '14.2mm', graphicDiameter: '13.0mm', origin: 'South Korea' },
    requiresRx: true,
    sphRange: { min: -8, max: 0 },
    variants: [
      { id: 'p-shadow-end-black', sku: 'SHE-BK', color: 'black', colorLabel: 'Shadow Black', price: 95_000, currency: 'VND', stock: 50 },
      { id: 'p-shadow-end-gray', sku: 'SHE-GR', color: 'gray', colorLabel: 'Shadow Gray', price: 95_000, currency: 'VND', stock: 30 },
    ],
    rating: 4.8, reviewCount: 0,
  },
  {
    id: 'p-golden-hour', slug: 'golden-hour', name: 'Golden Hour', brandId: 'vivimoon', brandName: 'Vivimoon',
    productLine: 'coMau', replacement: 'monthly',
    subtitle: 'Nâu mật ong ấm · tone cam', soldCount: 1240,
    makeupStyles: ['orange', 'natural'], series: ['eyeconic'], occasions: ['daily', 'wedding'],
    description: 'A warm honey-brown monthly lens that catches the light like late afternoon sun.',
    images: ['/images/products/hazel-monthly-1.jpg', '/images/products/hazel-monthly-2.jpg'],
    badges: [],
    specs: { material: 'Hydrogel', waterContent: '52%', baseCurve: '8.6mm', diameter: '14.2mm', graphicDiameter: '13.1mm', origin: 'South Korea' },
    requiresRx: true,
    sphRange: { min: -10, max: 0 },
    variants: [
      { id: 'p-golden-hour-brown', sku: 'GDH-BR', color: 'brown', colorLabel: 'Golden Brown', price: 95_000, currency: 'VND', stock: 45 },
    ],
    rating: 4.9, reviewCount: 0,
  },
  {
    id: 'p-olive-air', slug: 'olive-air', name: 'Olive Air', brandId: 'vivimoon', brandName: 'Vivimoon',
    productLine: 'coMau', replacement: 'monthly',
    subtitle: 'Xám rêu nhẹ · mắt thở', soldCount: 540,
    makeupStyles: ['natural'], series: ['lenspresso'], occasions: ['daily'],
    description: 'A soft olive-gray monthly lens in breathable silicone hydrogel for long days out.',
    images: ['/images/products/hazel-monthly-2.jpg', '/images/products/hazel-monthly-1.jpg'],
    badges: [],
    specs: { material: 'Silicone Hydrogel', waterContent: '45%', baseCurve: '8.6mm', diameter: '14.2mm', graphicDiameter: '13.6mm', origin: 'South Korea' },
    requiresRx: true,
    sphRange: { min: -8, max: 0 },
    variants: [
      { id: 'p-olive-air-gray', sku: 'OLA-GR', color: 'gray', colorLabel: 'Olive Gray', price: 95_000, currency: 'VND', stock: 30 },
      { id: 'p-olive-air-brown', sku: 'OLA-BR', color: 'brown', colorLabel: 'Olive Brown', price: 95_000, currency: 'VND', stock: 25 },
    ],
    rating: 4.7, reviewCount: 0,
  },
  {
    id: 'p-moisture-clear', slug: 'moisture-clear', name: 'Moisture Clear', brandId: 'vivimoon', brandName: 'Vivimoon',
    productLine: 'trongSuot', replacement: 'monthly',
    subtitle: 'Trong suốt khoá ẩm · mắt nhạy cảm', soldCount: 980,
    makeupStyles: ['natural'], series: ['clear'], occasions: ['daily'],
    description: 'A clear monthly lens with Water Grip moisture lock, for eyes that dry out easily.',
    images: ['/images/products/breeze-daily-1.jpg', '/images/products/breeze-daily-2.jpg'],
    badges: [],
    specs: { material: 'Hydrogel', waterContent: '58%', baseCurve: '8.6mm', diameter: '14.2mm', origin: 'South Korea' },
    requiresRx: true,
    sphRange: { min: -6, max: 0 },
    variants: [{ id: 'p-moisture-clear-1', sku: 'MSC-1', price: 80_000, currency: 'VND', stock: 80 }],
    rating: 4.8, reviewCount: 0,
  },
  {
    id: 'p-savage-gray', slug: 'savage-gray', name: 'Savage Gray', brandId: 'vivimoon', brandName: 'Vivimoon',
    productLine: 'coMau', replacement: 'sixMonth',
    subtitle: 'Xám khói sắc nét · giãn to', soldCount: 2700,
    makeupStyles: ['smoky'], series: ['lenspresso'], occasions: ['graduation', 'party', 'wedding'],
    description: 'A striking smoke-gray six-month lens with a wide graphic zone for a bold, enlarged eye.',
    images: ['/images/products/hazel-monthly-2.jpg', '/images/products/hazel-monthly-1.jpg'],
    badges: ['bestseller'],
    cardBadge: 'bestseller',
    specs: { material: 'Silicone Hydrogel', waterContent: '44%', baseCurve: '8.7mm', diameter: '14.5mm', graphicDiameter: '14.1mm', origin: 'South Korea' },
    requiresRx: true,
    sphRange: { min: -10, max: 0 },
    variants: [
      { id: 'p-savage-gray-gray', sku: 'SVG-GR', color: 'gray', colorLabel: 'Savage Gray', price: 165_000, currency: 'VND', stock: 40 },
      { id: 'p-savage-gray-black', sku: 'SVG-BK', color: 'black', colorLabel: 'Savage Black', price: 165_000, currency: 'VND', stock: 30 },
      { id: 'p-savage-gray-brown', sku: 'SVG-BR', color: 'brown', colorLabel: 'Savage Brown', price: 165_000, currency: 'VND', stock: 25 },
    ],
    rating: 4.9, reviewCount: 0,
  },
  {
    id: 'p-slayed-gray', slug: 'slayed-gray', name: 'Slayed Gray', brandId: 'vivimoon', brandName: 'Vivimoon',
    productLine: 'coMau', replacement: 'sixMonth',
    subtitle: 'Xám lạnh · tone tây', soldCount: 760,
    makeupStyles: ['smoky', 'pink'], series: ['lenspresso'], occasions: ['party'],
    description: 'A cool gray six-month lens with a crisp outline, made for western-style makeup.',
    images: ['/images/products/hazel-monthly-2.jpg', '/images/products/hazel-monthly-1.jpg'],
    badges: [],
    specs: { material: 'Silicone Hydrogel', waterContent: '44%', baseCurve: '8.7mm', diameter: '14.5mm', graphicDiameter: '14.0mm', origin: 'South Korea' },
    requiresRx: true,
    sphRange: { min: -5, max: 0 },
    variants: [
      { id: 'p-slayed-gray-gray', sku: 'SLG-GR', color: 'gray', colorLabel: 'Slayed Gray', price: 165_000, currency: 'VND', stock: 35 },
    ],
    rating: 4.8, reviewCount: 0,
  },
  {
    id: 'p-sweetie-black', slug: 'sweetie-black', name: 'Sweetie Black', brandId: 'vivimoon', brandName: 'Vivimoon',
    productLine: 'coMau', replacement: 'sixMonth',
    subtitle: 'Đen baby · giãn tròn', soldCount: 1850,
    makeupStyles: ['natural', 'pink'], series: ['eyeconic'], occasions: ['daily', 'graduation'],
    description: 'A soft black six-month lens with a round, doll-like enlargement.',
    comfort: { wearHours: 12, sensitiveEyes: true },
    images: ['/images/products/hazel-monthly-1.jpg', '/images/products/hazel-monthly-2.jpg'],
    badges: [],
    specs: { material: 'Silicone Hydrogel', waterContent: '45%', baseCurve: '8.6mm', diameter: '14.5mm', graphicDiameter: '13.5mm', origin: 'South Korea' },
    requiresRx: true,
    sphRange: { min: -8, max: 0 },
    variants: [
      { id: 'p-sweetie-black-black', sku: 'SWB-BK', color: 'black', colorLabel: 'Sweetie Black', price: 165_000, currency: 'VND', stock: 45 },
      { id: 'p-sweetie-black-brown', sku: 'SWB-BR', color: 'brown', colorLabel: 'Sweetie Brown', price: 165_000, currency: 'VND', stock: 20 },
    ],
    rating: 4.9, reviewCount: 0,
  },
  {
    id: 'p-peach-bloom', slug: 'peach-bloom', name: 'Peach Bloom', brandId: 'vivimoon', brandName: 'Vivimoon',
    productLine: 'coMau', replacement: 'daily',
    subtitle: 'Nâu hồng đào · 1 ngày', soldCount: 410,
    makeupStyles: ['pink'], series: ['eyeconic'], occasions: ['daily', 'graduation'],
    description: 'A peachy brown daily lens — fresh out of the box, nothing to clean.',
    images: ['/images/products/hazel-monthly-1.jpg', '/images/products/hazel-monthly-2.jpg'],
    badges: ['new'],
    cardBadge: 'new',
    specs: { material: 'Hydrogel', waterContent: '55%', baseCurve: '8.6mm', diameter: '14.0mm', graphicDiameter: '13.2mm', origin: 'South Korea' },
    requiresRx: true,
    sphRange: { min: -10, max: 0 },
    variants: [
      { id: 'p-peach-bloom-brown', sku: 'PCB-BR', color: 'brown', colorLabel: 'Peach Brown', price: 70_000, currency: 'VND', stock: 70 },
    ],
    rating: 4.7, reviewCount: 0,
  },
  {
    id: 'p-rosy-mocha', slug: 'rosy-mocha', name: 'Rosy Mocha', brandId: 'vivimoon', brandName: 'Vivimoon',
    productLine: 'coMau', replacement: 'monthly',
    subtitle: 'Nâu mocha ửng hồng', soldCount: 1320,
    makeupStyles: ['pink', 'orange'], series: ['eyeconic'], occasions: ['graduation', 'wedding'],
    description: 'A mocha-brown monthly lens with a rosy undertone that pairs with pink and coral makeup.',
    images: ['/images/products/hazel-monthly-1.jpg', '/images/products/hazel-monthly-2.jpg'],
    badges: ['sale'],
    cardBadge: 'sale',
    discountPercent: 20,
    specs: { material: 'Hydrogel', waterContent: '50%', baseCurve: '8.6mm', diameter: '14.0mm', graphicDiameter: '13.4mm', origin: 'South Korea' },
    requiresRx: true,
    sphRange: { min: -8, max: 0 },
    variants: [
      { id: 'p-rosy-mocha-brown', sku: 'RSM-BR', color: 'brown', colorLabel: 'Rosy Mocha', price: 100_000, compareAtPrice: 125_000, currency: 'VND', stock: 40 },
    ],
    rating: 4.8, reviewCount: 0,
  },
  {
    id: 'p-ash-veil', slug: 'ash-veil', name: 'Ash Veil', brandId: 'vivimoon', brandName: 'Vivimoon',
    productLine: 'coMau', replacement: 'threeMonth',
    subtitle: 'Xám tro mờ · mắt thở', soldCount: 290,
    makeupStyles: ['smoky'], series: ['lenspresso'], occasions: ['party'],
    description: 'A misty ash-gray three-month lens in breathable silicone hydrogel.',
    images: ['/images/products/hazel-monthly-2.jpg', '/images/products/hazel-monthly-1.jpg'],
    badges: [],
    specs: { material: 'Silicone Hydrogel', waterContent: '46%', baseCurve: '8.6mm', diameter: '14.3mm', graphicDiameter: '13.7mm', origin: 'South Korea' },
    requiresRx: true,
    sphRange: { min: -6, max: 0 },
    variants: [
      { id: 'p-ash-veil-gray', sku: 'ASV-GR', color: 'gray', colorLabel: 'Ash Gray', price: 135_000, currency: 'VND', stock: 30 },
    ],
    rating: 4.6, reviewCount: 0,
  },
  {
    id: 'p-midnight-glow', slug: 'midnight-glow', name: 'Midnight Glow', brandId: 'vivimoon', brandName: 'Vivimoon',
    productLine: 'vanNhu', replacement: 'monthly',
    subtitle: 'Vân nhũ tím đêm · lấp lánh', soldCount: 350,
    makeupStyles: ['smoky', 'pink'], occasions: ['graduation', 'party'],
    description: 'A glitter-flecked violet monthly lens that shimmers under party lights.',
    images: ['/images/products/mystic-daily-1.jpg', '/images/products/mystic-daily-2.jpg'],
    badges: ['new'],
    cardBadge: 'new',
    specs: { material: 'Hydrogel', waterContent: '48%', baseCurve: '8.6mm', diameter: '14.3mm', graphicDiameter: '13.8mm', origin: 'South Korea' },
    requiresRx: true,
    sphRange: { min: -10, max: 0 },
    variants: [
      { id: 'p-midnight-glow-violet', sku: 'MNG-VI', color: 'violet', colorLabel: 'Midnight Violet', price: 110_000, currency: 'VND', stock: 25 },
      { id: 'p-midnight-glow-black', sku: 'MNG-BK', color: 'black', colorLabel: 'Midnight Black', price: 110_000, currency: 'VND', stock: 20 },
    ],
    rating: 4.6, reviewCount: 0,
  },
  {
    id: 'p-pure-air-clear', slug: 'pure-air-clear', name: 'Pure Air Clear', brandId: 'vivimoon', brandName: 'Vivimoon',
    productLine: 'trongSuot', replacement: 'threeMonth',
    subtitle: 'Trong suốt mắt thở · đeo nhiều giờ', soldCount: 470,
    makeupStyles: ['natural'], series: ['clear'], occasions: ['daily'],
    description: 'A clear three-month lens in 100% silicone hydrogel, for long wear without dryness.',
    images: ['/images/products/ocean-biweekly-1.jpg', '/images/products/ocean-biweekly-2.jpg'],
    badges: [],
    specs: { material: 'Silicone Hydrogel', waterContent: '47%', baseCurve: '8.6mm', diameter: '14.0mm', origin: 'South Korea' },
    requiresRx: true,
    sphRange: { min: -5, max: 0 },
    variants: [{ id: 'p-pure-air-clear-1', sku: 'PAC-1', price: 130_000, currency: 'VND', stock: 50 }],
    rating: 4.5, reviewCount: 0,
  },
  {
    id: 'p-honey-latte', slug: 'honey-latte', name: 'Honey Latte', brandId: 'vivimoon', brandName: 'Vivimoon',
    productLine: 'coMau', replacement: 'threeMonth',
    subtitle: 'Nâu latte · mắt thở phun màu', soldCount: 690,
    makeupStyles: ['natural', 'orange'], series: ['lenspresso'], occasions: ['daily', 'graduation'],
    description: 'A creamy latte-brown three-month lens with the colour sealed inside breathable silicone hydrogel.',
    images: ['/images/products/hazel-monthly-1.jpg', '/images/products/hazel-monthly-2.jpg'],
    badges: [],
    specs: { material: 'Silicone Hydrogel', waterContent: '46%', baseCurve: '8.6mm', diameter: '14.3mm', graphicDiameter: '13.6mm', origin: 'South Korea' },
    requiresRx: true,
    sphRange: { min: -8, max: 0 },
    variants: [
      { id: 'p-honey-latte-brown', sku: 'HNL-BR', color: 'brown', colorLabel: 'Honey Latte', price: 135_000, currency: 'VND', stock: 35 },
    ],
    rating: 4.7, reviewCount: 0,
  },
] satisfies Omit<Product, 'powers'>[]).map((p) => withDetails(withGiftBox(withCardPrice(withPowers({ ...p, powers: [] })))));
