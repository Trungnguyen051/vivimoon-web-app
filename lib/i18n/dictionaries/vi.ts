import type { Dictionary } from './en';

export const vi: Dictionary = {
  nav: {
    new: 'Mới', men: 'Nam', women: 'Nữ', sport: 'Thể thao', accessories: 'Phụ kiện', sale: 'Giảm giá',
    about: 'Về Vivimoon', products: 'Sản phẩm', knowledge: 'Kiến thức', support: 'Hỗ trợ', orderTracking: 'Tra cứu đơn hàng',
    lookup: 'Tra cứu', loyaltyLookup: 'Tra cứu tích điểm', seeAll: 'Xem tất cả',
    // The four Lens Facets the Sản phẩm menu browses by. `expiry` says the same words
    // as `filters.replacement` on purpose — one axis, one name (ADR-0017).
    facets: {
      color: 'Màu sắc', expiry: 'Hạn sử dụng', diameter: 'Đường kính (GDIA)', accessories: 'Phụ kiện',
    },
  },
  common: { shopNow: 'Mua ngay', seeMore: 'Xem thêm', addToCart: 'Thêm vào giỏ', buyNow: 'Mua ngay', search: 'Tìm kiếm...', decreaseQty: 'Giảm số lượng', increaseQty: 'Tăng số lượng', menu: 'Menu', goToSlide: 'Chuyển tới slide {n}',
    previous: 'Trước', next: 'Tiếp theo', previousSlide: 'Slide trước', nextSlide: 'Slide tiếp theo',
    mainNav: 'Điều hướng chính', breadcrumb: 'Đường dẫn', image: 'Ảnh', close: 'Đóng' },
  announcement: {
    freeShipping: 'MIỄN PHÍ VẬN CHUYỂN ĐƠN TỪ 300.000₫',
    authentic: 'LENS HÀN QUỐC CHÍNH HÃNG',
    licensed: 'BỘ Y TẾ CẤP PHÉP',
  },
  collection: {
    pagination: { label: 'Phân trang', previous: 'Trang trước', next: 'Trang sau' },
    productsLabel: 'sản phẩm', noResults: 'Không có sản phẩm phù hợp với bộ lọc.',
    card: { lines: { moisture: 'Khoá ẩm', breathable: 'Mắt thở' }, details: 'Chi tiết' },
    removeFilter: 'Bỏ lọc {name}',
    imageView: 'Kiểu ảnh', views: { closeUp: 'Cận mắt', eye: 'Lens', face: 'Ảnh mẫu' },
    /** A way on to the product list, unfiltered, where the scored quiz used to be offered. */
    browseAll: 'Xem tất cả mẫu lens',
  },
  home: {
    /** Every "Xem tất cả" on Products Home: the product list with no filter on. */
    viewAll: 'XEM TẤT CẢ',
    /** Under an Occasion or makeup look tile: it opens the product list with that one filter on. */
    seeLenses: 'Xem lens',
    moments: {
      title: 'Lens cho từng khoảnh khắc',
      body: 'Vivimoon có nhiều mẫu lens phù hợp cho mọi nhu cầu của bạn như: dự tiệc, chụp ảnh, đám cưới,...',
    },
    makeup: {
      title: 'Lens cho mọi make-up look',
      body: 'Tìm lens theo nhu cầu make up của bạn',
    },
    shopByFilter: {
      title: 'Bạn đang tìm lens...',
      byColor: 'theo màu sắc?',
      byDuration: 'hay theo thời hạn',
      /** How many lenses a colour or duration tile opens. */
      count: { one: '{count} sản phẩm', other: '{count} sản phẩm' },
    },
    tv: {
      title: 'VIVIMOON TV',
      subtitle: 'Xem chi tiết lens qua các video make up và đánh giá từ người dùng',
      /** The play control over a clip's poster; the product's name follows. */
      play: 'Phát video: {name}',
    },
    /** "Sản phẩm mới", the featured lens carousel; `cta` opens the lens's product page. */
    featured: {
      /** The section's name for assistive technology: the frame draws no heading over it. */
      title: 'Sản phẩm mới',
      cta: 'XEM CHI TIẾT LENS',
    },
  },
  newsletter: {
    title: 'Bản tin mỗi tuần từ Vivimoon',
    subtitle: 'Mẹo đeo lens, màu mới về và ưu đãi riêng — gọn trong một email mỗi tuần.',
    emailLabel: 'Email của bạn',
    emailPlaceholder: 'ten@email.com',
    submit: 'Đăng ký',
    pending: 'Đang gửi…',
    success: 'Xong rồi nha! Bản tin tuần này sẽ tới hộp thư của bạn.',
    error: 'Chưa gửi được. Bạn thử lại giúp mình nhé.',
    invalid: 'Email này chưa đúng. Bạn kiểm tra lại giúp mình nhé.',
  },
  articles: {
    title: 'Kiến thức', backToIndex: 'Tất cả bài viết',
    subtitle: 'Từ lần đầu đeo lens đến ngày cận thật xinh — Vivimoon kể hết cho bạn nè.',
    /* The chip row. `allThemes` is the absence of a filter, not a seventh Reading Theme. */
    allThemes: 'Tất cả',
    readingThemes: {
      beginner: 'Người mới đeo lens',
      comfort: 'Độ êm & thoải mái',
      natural: 'Lens tự nhiên',
      makeup: 'Makeup look',
      occasion: 'Lens theo dịp',
      care: 'Chăm sóc lens',
    },
    filterLabel: 'Lọc bài viết theo chủ đề đọc',
    searchLabel: 'Tìm bài viết',
    searchPlaceholder: 'Bạn đang thắc mắc điều gì?',
    sortLabel: 'Sắp xếp',
    sorts: { newest: 'Mới nhất', oldest: 'Cũ nhất' },
    /* Positional, not a judgement: this is whichever article the current query puts
       first, so the design's "NỔI BẬT" would claim an editorial choice nobody made. */
    leadEyebrow: 'Bài mở đầu',
    gridTitle: 'Bài viết khác',
    showMore: 'Xem thêm bài viết',
    readingTime: '{count} phút đọc',
    makeupLooksTitle: 'Lens lên mắt trông thế nào?',
    inThisArticle: 'Lens cho chủ đề đọc này',
    collectionBannerTitle: 'Xem cả bộ sưu tập',
    /* Vietnamese has one form; the key is still a record so both locales share a
       shape and `Dictionary` holds the parity. */
    collectionBannerCount: { one: '{count} sản phẩm đang có', other: '{count} sản phẩm đang có' },
    collectionBannerCta: 'Xem bộ sưu tập',
    noResults: 'Chưa có bài viết nào ở đây',
    showAll: 'Xem tất cả bài viết',
  },
  brandStory: {
    headingLine1: 'Sinh ra tại Hàn Quốc',
    headingLine2: 'Được yêu tại Việt Nam',
    body: 'Vivimoon tin rằng lens không chỉ là thiết bị y tế — đó là phụ kiện thời trang, là biểu đạt cá tính. Chúng tôi mang công nghệ Silicone Hydrogel Hàn Quốc đến với phụ nữ Việt, kết hợp giữa vẻ đẹp và sức khỏe đôi mắt',
  },
  filters: {
    productLine: 'Loại lens', replacement: 'Hạn sử dụng', color: 'Màu', sort: 'Sắp xếp', clear: 'Xóa bộ lọc',
    colors: { brown: 'Nâu', black: 'Đen', gray: 'Xám', violet: 'Tím' },
    productLines: { trongSuot: 'Trong suốt', coMau: 'Có màu', vanNhu: 'Vân nhũ' },
    replacements: { daily: '1 ngày', monthly: '1 tháng', threeMonth: '3 tháng', sixMonth: '6 tháng' },
    sorts: { default: 'Mặc định', bestselling: 'Bán chạy', newest: 'Mới nhất', 'price-asc': 'Giá thấp đến cao', 'price-desc': 'Giá cao đến thấp', discount: '% Giảm giá nhiều' },
    hide: 'Ẩn bộ lọc', show: 'Hiện bộ lọc', clearFilters: 'Xoá lọc', apply: 'Áp dụng',
    sidebar: {
      title: 'Bộ lọc', lensLine: 'Dòng lens', diameter: 'Đường kính (DIA)', makeupStyle: 'Phong cách makeup',
      series: 'Bộ sưu tập', occasion: 'Dịp sử dụng', price: 'Khoảng giá',
      makeupStyles: { natural: 'Tự nhiên trong trẻo', pink: 'Make up tông hồng', orange: 'Make up tông cam', smoky: 'Tông Tây mắt khói' },
      occasions: { daily: 'Hằng ngày', graduation: 'Kỷ yếu', party: 'Dự tiệc', wedding: 'Cô dâu' },
      yourRx: {
        title: 'Độ cận của bạn', subtitle: 'Ưu tiên hiển thị lens có độ cận của bạn', close: 'Ẩn độ cận',
        saveFailed: 'Chưa lưu được độ cận của bạn. Vui lòng thử lại.',
      },
    },
  },
  // The review form's sub-ratings and tags, written from an order in the account.
  reviews: {
    subRatings: { comfort: 'Độ êm', colorMatch: 'Màu giống ảnh', easeOfWear: 'Dễ đeo' },
    tags: { sensitiveEyes: 'Mắt nhạy cảm', allDay: 'Đeo cả ngày', beginner: 'Người mới đeo', myopic: 'Người cận' },
  },
  pdp: {
    related: 'Có thể bạn cũng thích',
    quantity: 'Số lượng', quantityOf: { single: 'Số lượng (chiếc)', pair: 'Số lượng (đôi)' },
    badges: { new: 'Mới', bestseller: 'Bán chạy', sale: 'Giảm giá' },
    /** The product page's last section (spec #384, Recently Viewed). */
    recentlyViewed: 'Sản phẩm bạn đã xem',
    buyAs: 'Mua theo',
    unitOptions: { single: 'Mua theo chiếc', pair: 'Mua theo đôi' },
    perUnit: { single: '/ chiếc' },
    // Sheet "Chọn độ cận" trên điện thoại và toast sau khi thêm vào giỏ ở trang sản phẩm (#390); độ cận viết như chip.
    chooseRx: 'Chọn độ cận',
    added: { pair: 'Đã thêm {name} (L {left} · R {right}) vào giỏ', single: 'Đã thêm {name} ({power}) vào giỏ' },
    sold: 'Đã bán {n}', allLenses: 'Tất cả mẫu lens',
    faq: { title: 'Lens này có êm không?' },
    description: {
      title: 'Mô tả sản phẩm',
      figures: { waterContent: 'thành phần nước', wearHours: 'giờ / ngày', graphicDiameter: 'GDIA', diameter: 'DIA' },
      rows: {
        name: 'Tên sản phẩm', powerRange: 'Độ cận', material: 'Chất liệu', expiry: 'Hạn sử dụng',
        color: 'Màu sắc', productLine: 'Sản phẩm', origin: 'Xuất xứ',
      },
      texts: { features: 'Đặc điểm & công dụng', choosingPower: 'Hướng dẫn chọn độ cận', useAndCare: 'Hướng dẫn sử dụng & bảo quản' },
    },
    tones: { title: 'Tông make up gợi ý', note: 'Hình ảnh mang tính chất minh hoạ' },
    photos: {
      title: 'Đánh giá từ người mua', subtitle: 'Tham khảo đánh giá sản phẩm từ những người mua trước đó',
      photo: 'Ảnh từ người mua {n}',
    },
    videos: {
      title: 'Video cận chất', subtitle: 'Tham khảo các make up looks & video review chi tiết lens',
      lensUsed: 'Lens dùng: {name}', play: 'Xem video: {title}',
    },
  },
  rx: {
    power: 'Độ cận',
    leftEye: 'Mắt trái (L)', rightEye: 'Mắt phải (R)',
    leftGrid: 'Độ cận mắt trái (L)', rightGrid: 'Độ cận mắt phải (R)',
    noPower: 'Không độ',
    hint: {
      title: 'Lưu ý khi chọn độ cận',
      // Design fidelity: the frame draws these three lines word for word, thresholds in the text (Figma 1096:28776 in 1095:28257); kept as drawn, not split into {count} values.
      lines: {
        under2: 'Độ cận < 2 diop: giữ nguyên độ cận để sử dụng',
        twoToFive: 'Độ cận 2 - 5 diop: Giảm 0.25 diop để sử dụng',
        over5: 'Độ cận >5 diop: Giảm 0.5 diop để sử dụng',
      },
    },
    units: { single: '1 chiếc', pair: '1 đôi' },
    left: 'L', right: 'R',
  },
  cart: {
    title: 'Giỏ hàng', empty: 'Giỏ hàng của bạn đang trống', subtotal: 'Tạm tính',
    emptyBody: 'Khám phá các mẫu lens Hàn Quốc êm, tự nhiên - hoặc để Vivimoon gợi ý cho bạn.', emptyBrowse: 'Khám phá mẫu lens',
    checkout: 'Thanh toán', remove: 'Xóa',
    accessoryOptions: { volume: 'Dung tích', type: 'Loại' },
    orderSummary: 'Tóm tắt đơn hàng', shipping: 'Phí vận chuyển', free: 'Miễn phí', total: 'Tổng thanh toán',
    discount: 'Giảm giá', bundleSaving: 'Tiết kiệm combo',
    unavailable: 'Sản phẩm không còn bán',
    unavailableNote: 'Sản phẩm không còn bán không được tính vào tổng cộng.',
    unavailableBlocksCheckout: 'Vui lòng xóa sản phẩm không còn bán để tiếp tục.',
    priceError: 'Không cập nhật được tổng tiền. Vui lòng thử lại.',
    eyes: { left: 'Mắt trái', right: 'Mắt phải' },
    tierDiscount: 'Ưu đãi đơn từ {threshold}',
    pointsRow: 'Điểm thưởng', pointsPrompt: 'Đăng nhập để dùng {points} điểm & tích thêm {earn} điểm',
    titleCount: 'Giỏ hàng ({count})', continueShopping: 'Tiếp tục mua sắm', continueShort: 'Mua tiếp',
    selectAll: 'Chọn tất cả ({count})', selectLine: 'Chọn {name}', nothingSelected: 'Chọn ít nhất một sản phẩm để thanh toán.',
    gift: 'Quà tặng: {name}', giftWith: 'Quà tặng: {name} (kèm {product})',
    giftRows: { product: 'Quà tặng lens 6 tháng', spendTier: 'Quà tặng đơn từ {threshold}' },
    moveToFavorites: 'Chuyển sản phẩm chưa mua vào Yêu thích', movedToFavorites: 'Đã chuyển {count} sản phẩm vào Yêu thích',
    subtotalCount: 'Tạm tính ({count})', voucherRow: 'Voucher {code}',
    saved: 'Tiết kiệm {amount} · Đã gồm VAT', vatIncluded: 'Đã gồm VAT',
    proceed: 'Tiến hành thanh toán', paymentMethods: 'Phương thức thanh toán chấp nhận',
    payments: { cod: 'COD', transfer: 'Chuyển khoản / QR', ewallet: 'Ví điện tử' },
    voucher: {
      title: 'Mã giảm giá', viewAll: 'Xem tất cả',
      label: 'Mã ưu đãi', placeholder: 'Nhập mã giảm giá', apply: 'Áp dụng', list: 'Voucher khả dụng',
      minSpend: 'Đơn từ {amount}', expires: 'HSD {date}',
      errors: {
        unknown: 'Mã {code} không tồn tại.',
        expired: 'Mã {code} đã hết hạn.',
        memberOnly: 'Mã {code} chỉ dành cho thành viên. Đăng nhập để dùng.',
        minSpend: 'Đơn hàng chưa đủ giá trị tối thiểu để dùng mã {code}.',
      },
    },
  },
  // The cart's Freeship bar and sign-in banner (frames 1097:65896 / 1097:65897, 1131:8457 / 1131:8468).
  freeship: { remaining: 'Mua thêm {amount} để được Freeship', progress: 'Tiến độ Freeship' },
  signInBanner: {
    title: 'Đừng bỏ lỡ ưu đãi', body: 'Đăng nhập để tích điểm và dùng mã giảm giá của bạn ngay', action: 'Đăng nhập',
  },
  spendTier: {
    remaining: {
      freeShipping: 'Mua thêm {amount} để được Freeship',
      gift: 'Mua thêm {amount} để được tặng Khay đựng',
      discount: 'Mua thêm {amount} để được giảm {value}',
    },
    caption: {
      freeShipping: 'Freeship cho đơn từ {threshold}',
      gift: 'Tặng Khay đựng cho đơn từ {threshold}',
      discount: 'Giảm {value} cho đơn từ {threshold}',
    },
    allReached: 'Bạn đã nhận đủ ưu đãi: Freeship, tặng Khay đựng và giảm giá',
    reached: 'Bạn đã được {rewards}!', and: ' & ',
    rewards: { freeShipping: 'Freeship', gift: 'quà Khay đựng', discount: 'giảm {value}' },
    marks: { freeShipping: 'Freeship', gift: 'Tặng khay', discount: 'Giảm {value}' },
    upsell: { freeShipping: 'Mua thêm để được Freeship', gift: 'Mua thêm để được tặng Khay đựng', discount: 'Mua thêm để được giảm {value}' },
    upsellDone: 'Có thể bạn cũng cần',
  },
  miniCart: {
    title: 'Giỏ hàng ({count})', close: 'Đóng giỏ hàng',
    added: 'Đã thêm {item} vào giỏ', addedMany: 'Đã thêm {count} sản phẩm vào giỏ',
    upsell: 'Thêm để đủ Freeship', addItem: 'Thêm {name} vào giỏ',
    note: 'Phí vận chuyển & voucher áp dụng ở bước thanh toán', viewCart: 'Xem giỏ hàng',
  },
  /** Trang đặt hàng thành công (#206). */
  orderSuccess: {
    title: 'Đặt hàng thành công!', orderCode: 'Mã đơn hàng:',
    copyCode: 'Sao chép mã đơn hàng', copied: 'Đã sao chép mã đơn hàng',
    sentVia: 'Xác nhận đơn đã được gửi qua {channel} {contact}.', sentViaChannel: 'Xác nhận đơn đã được gửi qua {channel}.', lookupHint: 'Dùng mã đơn để tra cứu bất cứ lúc nào.',
    track: 'Theo dõi đơn hàng', continue: 'Tiếp tục mua sắm',
    guest: {
      title: 'Bạn vừa tích {points} điểm',
      body: 'Điểm đang được giữ theo SĐT {phone}. Tạo tài khoản để dùng điểm, nhận voucher 30K cho lần mua sau và xem lịch sử đơn hàng.',
      zalo: 'Tiếp tục với Zalo', google: 'Google', otp: 'Dùng SĐT (OTP)',
    },
    member: { earned: 'Bạn nhận +{points} điểm', total: 'Bạn nhận +{points} điểm, tổng {total} điểm', link: 'Xem điểm thưởng' },
    info: {
      title: 'Thông tin đơn hàng', recipient: 'Người nhận', address: 'Giao tới', shipping: 'Vận chuyển',
      eta: 'dự kiến {date}', payment: 'Thanh toán', total: 'Tổng thanh toán', gifts: 'Quà tặng',
    },
    methods: { qr: 'Chuyển khoản', cod: 'Thanh toán khi nhận hàng', ewallet: 'Ví điện tử' },
    paymentStatus: { paid: 'Đã nhận', pending: 'Chờ thanh toán', expired: 'Hết hạn thanh toán' },
    reads: {
      title: 'Chuẩn bị cho lần đeo đầu tiên', subtitle: 'Đọc trong lúc chờ lens tới tay – 3 phút là đủ',
      video: 'Video {duration}', article: 'Bài viết · {minutes} phút',
    },
  },
  qrPayment: {
    title: 'Quét mã để thanh toán', subtitle: 'Mở app ngân hàng bất kỳ và quét mã. Đơn sẽ được xác nhận tự động.',
    expiresIn: 'Mã QR hết hạn sau', qrLabel: 'Mã VietQR cho đơn {code}', saveQr: 'Lưu ảnh QR',
    bank: 'Ngân hàng', accountNumber: 'Số tài khoản', accountHolder: 'Chủ tài khoản', amount: 'Số tiền',
    reference: 'Nội dung chuyển khoản', copy: 'Sao chép {label}', copied: 'Đã sao chép {label}',
    note: 'Vui lòng giữ nguyên nội dung chuyển khoản để hệ thống tự xác nhận trong 1–2 phút. Đơn hàng được giữ trong {n} phút.',
    switchToCod: 'Đổi sang COD', paid: 'Tôi đã chuyển khoản',
    expiredTitle: 'Mã QR đã hết hạn',
    expiredBody: 'Đơn hàng không còn được giữ để chuyển khoản. Bạn có thể đổi sang thanh toán khi nhận hàng hoặc tạo mã QR mới.',
    newQr: 'Tạo mã QR mới', failed: 'Đã có lỗi xảy ra. Vui lòng thử lại.',
    order: 'Đơn hàng #{code}', awaiting: 'Đang chờ thanh toán', expired: 'Hết hạn thanh toán',
    total: 'Tổng thanh toán', deliverTo: 'Giao tới: {address}', help: 'Gặp khó khăn? Chat với Vivimoon',
  },
  checkout: {
    shipping: {
      title: 'Vận chuyển', pending: 'Nhập địa chỉ để xem phương thức vận chuyển.',
      day: '{n} ngày', days: '{n} ngày', arrivesBy: 'Dự kiến nhận {date}', free: 'Miễn phí',
      failed: 'Chưa tính được phí vận chuyển lúc này. Vui lòng thử lại để đặt hàng.',
    },
    title: 'Thanh toán', recipient: 'Họ và tên', email: 'Email (không bắt buộc)', line1: 'Địa chỉ cụ thể',
    ward: 'Phường / Xã', district: 'Quận / Huyện', province: 'Tỉnh / Thành phố',
    phone: 'Số điện thoại', placeOrder: 'Đặt hàng', placeOrderTotal: 'Đặt hàng · {total}',
    success: 'Cảm ơn bạn! Đơn hàng đã được xác nhận.', orderId: 'Mã đơn hàng',
    signInPrompt: {
      title: 'Đã có tài khoản? Đăng nhập để tự điền địa chỉ & dùng điểm',
      optional: 'Không bắt buộc - bạn vẫn có thể đặt hàng ngay',
      google: 'Google', zalo: 'Zalo', signIn: 'Đăng nhập',
    },
    member: {
      greeting: 'Xin chào, {name}', points: '{points} điểm', prefilled: 'Đã tự điền thông tin theo lần mua trước',
      notYou: 'Không phải bạn?',
    },
    loyalty: {
      use: 'Dùng {points} điểm', balance: 'Bạn có {balance} điểm · 1 điểm = {value}',
      earn: 'Đơn này tích {points} điểm', earnHeld: 'Đơn này tích {points} điểm · giữ theo SĐT của bạn',
      createAccount: 'Tạo tài khoản bằng SĐT này để tích {points} điểm & nhận voucher 30K lần sau',
      createAccountHint: 'Không cần mật khẩu – đăng nhập bằng OTP',
    },
    contact: {
      title: 'Thông tin nhận hàng', phoneHint: 'Dùng để giao hàng, tra cứu đơn và tích điểm',
      emailPlaceholder: 'Nhận hoá đơn & mã đơn hàng qua email', line1Placeholder: 'Số nhà, tên đường',
      note: 'Ghi chú cho đơn hàng', notePlaceholder: 'VD: Giao giờ hành chính',
      channel: 'Nhận thông báo đơn hàng qua', channels: { zalo: 'Zalo', sms: 'SMS', email: 'Email' },
    },
    address: {
      title: 'Địa chỉ nhận hàng', default: 'Mặc định', edit: 'Sửa', add: '+ Thêm địa chỉ mới',
      save: 'Lưu địa chỉ', cancel: 'Hủy', saveFailed: 'Chưa lưu được địa chỉ. Vui lòng thử lại.',
    },
    payment: {
      title: 'Thanh toán', remembered: 'Đã chọn sẵn theo lần mua trước',
      methods: {
        qr: { name: 'Chuyển khoản / Quét mã QR', hint: 'Xác nhận tự động trong 1–2 phút' },
        cod: { name: 'Thanh toán khi nhận hàng (COD)', hint: 'Kiểm tra hàng trước khi thanh toán' },
        ewallet: { name: 'Ví điện tử (MoMo, ZaloPay, VNPay)', hint: '' },
      },
    },
    summary: {
      title: 'Đơn hàng ({count})', editCart: 'Sửa giỏ', changeVoucher: 'Đổi mã', closeVoucher: 'Đóng',
      bestVoucher: 'Đã tự áp mã tốt nhất cho bạn', addVoucher: 'Thêm mã ưu đãi',
    },
    errors: {
      required: 'Bắt buộc', invalidEmail: 'Email không hợp lệ', emailForChannel: 'Nhập email để nhận thông báo qua email',
      invalidPhone: 'Vui lòng nhập số điện thoại Việt Nam hợp lệ',
      summary: 'Vui lòng sửa các mục sau trước khi đặt hàng.',
      orderFailed: 'Đã có lỗi xảy ra khi đặt hàng. Vui lòng thử lại.',
    },
  },
  auth: {
    signInTitle: 'Đăng nhập',
    password: 'Mật khẩu', name: 'Họ và tên',
    signInSubtitle: 'Đăng nhập để tích điểm, theo dõi đơn hàng và nhận ưu đãi dành riêng cho thành viên Vivimoon.',
    phone: 'Số điện thoại', phonePlaceholder: 'Nhập số điện thoại', passwordPlaceholder: 'Nhập mật khẩu',
    forgotPassword: 'Quên mật khẩu?',
    noAccount: 'Chưa có tài khoản?', signUpNow: 'Đăng ký ngay',
    submitSignIn: 'Đăng nhập',
    otpCode: 'Mã xác minh',
    otpDigit: 'Chữ số {n}',
    // The password field's eye (#345), named for what a press will do.
    showPassword: 'Hiện mật khẩu', hidePassword: 'Ẩn mật khẩu',
    // The sign-in pop-up (spec #343). The legal line's two links are the Policy pages' (ADR 0032).
    legal: { before: 'Bằng việc đăng nhập, bạn đồng ý với ', terms: 'Điều khoản sử dụng', between: ' và ', privacy: 'Chính sách bảo mật', after: ' của Vivimoon' },
    signedIn: 'Đăng nhập thành công', signInFailed: 'Đăng nhập thất bại',
    signInErrors: {
      wrongDetails: { one: 'Số điện thoại hoặc mật khẩu chưa đúng. Bạn còn {count} lần thử.', other: 'Số điện thoại hoặc mật khẩu chưa đúng. Bạn còn {count} lần thử.' },
      locked: 'Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau {time}.',
      failed: 'Chưa đăng nhập được. Vui lòng thử lại.',
    },
    // The pop-up's sign-up step (frames 1219:27039, 1430:29144). The footer is as each width writes it (designer gap 3).
    signUp: {
      title: 'Đăng ký',
      subtitle: 'Tạo tài khoản miễn phí để nhận voucher 50K cho đơn đầu tiên, tích điểm trọn đời và quà sinh nhật mỗi năm.',
      namePlaceholder: 'Nhập họ và tên', passwordPlaceholder: 'Tạo mật khẩu',
      passwordRule: { one: 'Tối thiểu {count} ký tự, gồm chữ và số', other: 'Tối thiểu {count} ký tự, gồm chữ và số' },
      submit: 'Đăng ký',
      footer: { desktop: 'Chưa có tài khoản?', mobile: 'Đã có tài khoản?' }, signIn: 'Đăng nhập',
      legalBefore: 'Bằng việc đăng ký, bạn đồng ý với ',
      phoneRegistered: 'Số điện thoại đã được đăng ký. Vui lòng đăng nhập.',
      failed: 'Chưa đăng ký được. Vui lòng thử lại.',
    },
    // The shared code step (frames 1219:29094, 1430:29308). `channels` names what the API reports.
    code: {
      title: 'Xác thực số điện thoại',
      sent: 'Nhập mã OTP gồm {length} số đã được gửi qua {channel} tới số {phone}',
      channels: { zalo: 'Zalo', sms: 'SMS' },
      changePhone: 'Đổi số điện thoại',
      resendAfter: 'Gửi lại mã sau', seconds: { one: '{count} giây', other: '{count} giây' },
      notReceived: 'Chưa nhận được mã?', resend: 'Gửi lại mã', or: 'hoặc', viaSms: 'Nhận mã qua SMS',
      submit: 'Xác nhận',
      devCode: 'Chế độ thử: mã của bạn là {code}',
      wrongCode: { one: 'Mã OTP chưa đúng. Bạn còn {count} lần thử.', other: 'Mã OTP chưa đúng. Bạn còn {count} lần thử.' },
      // No frame draws the send lock (designer gap 7): one sentence in the red line, with the API's time.
      locked: 'Bạn đã yêu cầu mã quá nhiều lần. Vui lòng thử lại sau {time}.',
      failed: 'Chưa xác nhận được mã. Vui lòng thử lại hoặc gửi lại mã.',
      sendFailed: 'Chưa gửi được mã. Vui lòng thử lại.',
    },
    // Complete profile, straight after a sign-up code (frames 1196:24767, 1430:29379).
    completeProfile: {
      title: 'Chào mừng {name} đến với Vivimoon',
      subtitle: 'Cập nhật thêm vài thông tin để nhận quà sinh nhật và gợi ý độ cận phù hợp. Bạn có thể bỏ qua và cập nhật sau.',
      dob: 'Ngày sinh', gender: 'Giới tính', genders: { female: 'Nữ', male: 'Nam', other: 'Khác' },
      rx: 'Độ cận của bạn', leftEye: 'Mắt trái (L)', rightEye: 'Mắt phải (R)',
      skip: 'Bỏ qua', submit: 'Hoàn tất',
      // No frame draws a failed save: one sentence in the red line.
      failed: 'Chưa lưu được thông tin. Vui lòng thử lại hoặc bỏ qua.',
    },
    // Welcome, the end of sign-up (frames 1196:24876, 1430:29436).
    welcome: {
      title: 'Chào mừng {name} đến với Vivimoon!',
      intro: 'Tài khoản của bạn đã sẵn sàng. Quà chào mừng đã được thêm vào ví voucher:',
      tier: 'Hạng thành viên hiện tại:',
      benefits: 'Xem quyền lợi', shop: 'Mua sắm ngay',
      // A failed wallet or tier read; no frame draws it.
      readFailed: 'Chưa tải được quà và hạng thành viên lúc này.', wallet: 'Xem ví voucher',
    },
    // Forgot password (frames 1219:27743, 1421:27442; not registered 1421:27768), then the code step, then a new password
    // (1219:28076, 1421:28417; mismatch 1421:28744). "Same as the old password" has no frame (designer gap 7).
    forgot: {
      backToSignIn: 'Quay lại đăng nhập',
      title: 'Quên mật khẩu',
      intro: 'Nhập số điện thoại đã đăng ký, Vivimoon sẽ gửi mã OTP qua Zalo để bạn đặt lại mật khẩu.',
      submit: 'Gửi mã OTP',
      helper: 'Mã OTP sẽ được gửi qua Zalo tới số điện thoại này',
      noAccount: 'Số điện thoại chưa đăng ký tài khoản Vivimoon.',
    },
    reset: {
      title: 'Tạo mật khẩu mới',
      intro: 'Mật khẩu mới cần khác mật khẩu cũ để bảo vệ tài khoản của bạn.',
      password: 'Mật khẩu mới', passwordPlaceholder: 'Nhập mật khẩu mới',
      confirm: 'Nhập lại mật khẩu mới', confirmPlaceholder: 'Nhập lại mật khẩu',
      submit: 'Cập nhật mật khẩu',
      mismatch: 'Mật khẩu nhập lại chưa khớp.',
      samePassword: 'Mật khẩu mới trùng với mật khẩu cũ. Vui lòng chọn mật khẩu khác.',
      failed: 'Chưa đặt lại được mật khẩu. Vui lòng thử lại.',
      done: 'Đặt lại mật khẩu thành công!',
    },
    errors: {
      password: 'Dùng ít nhất 8 ký tự',
      passwordRequired: 'Nhập mật khẩu',
    },
  },
  // The account info page's gender and Default Rx words, left from the deleted welcome dialog.
  // The shared voucher ticket (frames 1196:24876 desktop, 1430:29436 mobile).
  voucherTicket: {
    minSpend: 'Đơn từ {amount}', anyOrder: 'Mọi đơn hàng', code: 'Mã {code}',
    expires: { one: 'HSD: {count} ngày kể từ hôm nay', other: 'HSD: {count} ngày kể từ hôm nay' },
    conditions: 'Điều kiện', expiresOn: 'HSD{date}', close: 'Đóng',
  },
  account: {
    accountInfo: 'Thông tin tài khoản', backToAccount: 'Tài khoản',
    title: 'Tài khoản của tôi',
    phone: 'Số điện thoại', email: 'Email', name: 'Họ và tên', dob: 'Ngày sinh', gender: 'Giới tính',
    personalInfo: 'Thông tin cá nhân', edit: 'Chỉnh sửa', cancel: 'Hủy',
    currentPassword: 'Mật khẩu hiện tại', newPassword: 'Mật khẩu mới',
    changePassword: 'Đổi mật khẩu', signOut: 'Đăng xuất', deleteAccount: 'Xóa tài khoản',
    deleteTitle: 'Xóa tài khoản của bạn?', deleteBody: 'Tài khoản, địa chỉ và danh sách yêu thích sẽ bị xóa vĩnh viễn. Không thể hoàn tác.',
    save: 'Lưu thay đổi',
    // The Default Rx steppers; the gender words are complete profile's (auth.completeProfile.genders).
    defaultRx: { title: 'Độ cận mặc định', leftEye: 'Mắt trái', rightEye: 'Mắt phải', increase: 'Tăng', decrease: 'Giảm' },
    errors: {
      email: 'Nhập địa chỉ email hợp lệ',
      name: 'Nhập họ và tên',
      password: 'Dùng ít nhất 8 ký tự',
      currentPassword: 'Nhập mật khẩu hiện tại',
      summary: 'Vui lòng sửa các mục sau để lưu.',
    },
  },
  tiers: {
    thuong: 'Thường', vilenser: 'Vilenser', 'vip-vilenser': 'Vip Vilenser', 'svip-vilenser': 'SVip Vilenser',
  },
  accountMenu: {
    greeting: 'Xin chào,',
    toNextTier: 'Cần thêm {amount} để lên hạng {tier}',
    topTier: 'Bạn đang là {tier}',
    birthdayTitle: 'Ưu đãi sinh nhật',
    birthdayBody: 'Thêm ngày sinh để nhận quà sinh nhật theo hạng thẻ – tới 50% hoặc 1 đôi lens miễn phí.',
    addBirthday: 'Thêm ngay',
    rows: {
      'account-info': 'Thông tin tài khoản', orders: 'Lịch sử đơn hàng', vouchers: 'Ví Voucher', addresses: 'Sổ địa chỉ',
      'change-password': 'Đổi mật khẩu', 'sign-out': 'Đăng xuất',
    },
    failed: 'Chưa tải được hạng thẻ và voucher của bạn.',
    retry: 'Thử lại',
    signOut: {
      title: 'Đăng xuất?',
      body: 'Bạn cần đăng nhập lại để xem đơn hàng, ví voucher và quyền lợi hạng thẻ',
      cancel: 'Bỏ qua',
      confirm: 'Đăng xuất',
      done: 'Đăng xuất thành công',
      failed: 'Chưa đăng xuất được. Vui lòng thử lại.',
    },
    tierUp: 'Chúc mừng bạn đã lên hạng {tier}',
  },
  orders: {
    title: 'Lịch sử đơn hàng', empty: 'Bạn chưa có đơn hàng nào.',
    code: 'Đơn hàng', date: 'Ngày đặt', status: 'Trạng thái', total: 'Tổng cộng',
    cancelOrder: 'Hủy đơn hàng', cancelTitle: 'Hủy đơn hàng này?',
    cancelBody: 'Đơn hàng sẽ bị hủy và không thể khôi phục.', cancelConfirm: 'Đồng ý hủy đơn',
    cancelKeep: 'Giữ đơn hàng', cancelFailed: 'Đơn hàng này không thể hủy được nữa.',
    returnItems: 'Trả hàng', review: 'Đánh giá', buyAgain: 'Mua lại',
    showMore: 'Xem thêm {n} sản phẩm', showLess: 'Thu gọn', totalItems: 'Tổng ({n} sản phẩm)',
    unavailable: '{n} sản phẩm không còn bán nên chưa được thêm vào giỏ hàng.', viewCart: 'Xem giỏ hàng',
    statuses: {
      placed: 'Đã đặt', confirmed: 'Đã xác nhận', packed: 'Đã đóng gói', shipped: 'Đang vận chuyển',
      out_for_delivery: 'Đang giao hàng', delivered: 'Đã giao', cancelled: 'Đã hủy', returned: 'Đã hoàn trả',
    },
  },
  favorites: {
    title: 'Yêu thích', empty: 'Bạn chưa có sản phẩm yêu thích nào.',
    add: 'Thêm vào yêu thích', remove: 'Bỏ yêu thích', addNamed: 'Thêm {name} vào yêu thích', saveFailed: 'Chưa lưu được yêu thích. Vui lòng thử lại.',
  },
  /** Quick-add (spec #384, 1095:20870, 1127:1444): its title on both widths and the desktop "Xem chi tiết" button. */
  quickAdd: { title: 'Thêm nhanh vào giỏ', details: 'Xem chi tiết' },
  /** Chính sách đổi trả. `terms` là chuỗi duy nhất nêu thời hạn và dòng lens áp dụng — mọi nơi nhắc tới chính sách đều dùng lại nó. */
  returnPolicy: {
    title: 'Không thích đổi luôn · Không êm hoàn tiền',
    terms: 'Đổi 1–1 miễn phí trong 15 ngày kể từ khi nhận hàng, áp dụng lens khoá ẩm & lens cho mắt thở',
    // The checkout's one-line note; keep its period in step with `terms`.
    refundWindow: 'Không êm hoàn tiền trong 15 ngày',
    details: 'Xem chi tiết chính sách', link: 'Chính sách đổi trả',
  },
  search: {
    resultsFor: 'Kết quả cho “{q}”', breadcrumb: 'Kết quả tìm kiếm', none: 'Không tìm thấy lens nào cho “{q}”',
    popular: 'Tìm kiếm phổ biến', recent: 'Tìm kiếm gần đây', clearRecent: 'Xoá',
    categories: 'Danh mục gợi ý', products: 'Sản phẩm phù hợp', seeAll: 'Xem tất cả {n} kết quả cho “{q}”',
  },
  /** The quiz card (spec #365): its intro as each frame writes it, per look and width. Questions and options are the read's. */
  quiz: {
    eyebrow: 'Tư vấn nhanh',
    title: 'Chưa chọn được lens?',
    intro: {
      section: 'Chỉ cần trả lời {count} câu hỏi dưới đây, Vivimoon sẽ gợi ý mẫu lens phù hợp với bạn',
      card: 'Chỉ {count} câu hỏi để tìm lens phù hợp',
      /** A phone writes one intro for both looks. */
      mobile: 'Trả lời {count} câu hỏi ngay tại đây, danh sách lens sẽ tự động lọc để phù hợp với bạn',
    },
    close: 'Đóng quiz',
  },
  vouchers: {
    title: 'Voucher của tôi', empty: 'Hiện chưa có voucher nào khả dụng.',
    off: 'giảm', freeShipping: 'Miễn phí vận chuyển', minSpend: 'Đơn tối thiểu', expires: 'Hết hạn',
  },
  loyalty: {
    title: 'Điểm thưởng', balance: 'Số điểm hiện có', historyTitle: 'Lịch sử',
    empty: 'Chưa có hoạt động tích điểm.',
  },
  orderDetail: {
    title: 'Đơn hàng', placedOn: 'Ngày đặt', status: 'Trạng thái đơn hàng',
    steps: { placed: 'Đã đặt hàng', confirmed: 'Đã xác nhận', packed: 'Đang đóng gói', shipping: 'Đang giao', delivered: 'Đã nhận' },
    paid: 'Đã thanh toán', payOnDelivery: 'Thanh toán khi nhận',
    lineItems: 'Sản phẩm', totalLabel: 'Tổng số tiền', items: 'sản phẩm',
    delivery: 'Thông tin giao hàng', recipient: 'Người nhận', phone: 'Số điện thoại', address: 'Địa chỉ',
    shippingMethod: 'Phương thức vận chuyển', shippingMethods: { standard: 'Giao hàng tiêu chuẩn', express: 'Giao hàng nhanh' }, carrierTrackingCode: 'Mã vận đơn của bên giao hàng',
    backToOrders: 'Về lịch sử đơn hàng',
  },
  writeReview: {
    title: 'Viết đánh giá', subtitle: 'Chia sẻ cảm nhận để người mua sau chọn lens dễ hơn.',
    variant: 'Phân loại: {v}',
    overall: 'Đánh giá chung', star: '{n} trên 5 sao',
    starWords: { 1: 'Rất tệ', 2: 'Tệ', 3: 'Bình thường', 4: 'Tốt', 5: 'Tuyệt vời' },
    details: 'Chi tiết', optional: '(không bắt buộc)',
    tags: 'Bạn là người đeo thế nào?', tagsHint: 'Chọn tối đa 3',
    titleLabel: 'Tiêu đề', titlePlaceholder: 'Tóm tắt trong một dòng',
    body: 'Nhận xét', bodyPlaceholder: 'Độ êm, màu lên mắt, đeo được bao lâu…',
    counter: '{n}/1000 ký tự',
    media: {
      label: 'Ảnh và video', hint: 'Tối đa 5 ảnh (JPG, PNG, WEBP, mỗi ảnh 5 MB) và 1 video (MP4, 30 giây, 50 MB).',
      count: '{images}/5 ảnh · {videos}/1 video', add: 'Thêm ảnh/video',
      uploading: 'Đang tải lên {name}', uploaded: 'Đã tải lên {name}', removed: 'Đã xóa {name}', failed: 'Không tải lên được {name}',
      retry: 'Thử lại {name}', retryShort: 'Thử lại', remove: 'Xóa {name}',
      waiting: 'Đợi ảnh và video tải lên xong', fixFailed: 'Thử lại hoặc xóa tệp tải lên lỗi để gửi',
      errors: {
        type: '{name}: chỉ nhận ảnh JPG, PNG, WEBP hoặc video MP4', imageSize: '{name}: mỗi ảnh tối đa 5 MB',
        videoSize: '{name}: video tối đa 50 MB', imageCount: 'Tối đa 5 ảnh', videoCount: 'Chỉ được thêm 1 video',
      },
      reasons: {
        type: 'Sai định dạng', imageSize: 'Ảnh quá 5 MB', videoSize: 'Video quá 50 MB', duration: 'Video dài quá 30 giây', other: 'Tải lên lỗi',
      },
    },
    submit: 'Gửi đánh giá', sending: 'Đang gửi…',
    errors: { rating: 'Hãy chọn số sao', bodyShort: 'Viết tối thiểu 20 ký tự (còn {n})', bodyLong: 'Tối đa 1000 ký tự' },
    sentTitle: 'Đã gửi đánh giá', sentBody: 'Cảm ơn bạn! Đánh giá sẽ được đăng sau khi được duyệt.',
    backToOrder: 'Về đơn hàng', viewProduct: 'Xem sản phẩm',
    line: {
      write: 'Viết đánh giá', pending: 'Đang duyệt', approved: 'Đã đăng', rejected: 'Không được duyệt', rewrite: 'Viết lại',
      reason: 'Lý do: {reason}', delete: 'Xóa đánh giá', confirmDelete: 'Xóa đánh giá này?', confirm: 'Xóa', cancel: 'Hủy',
    },
  },
  tracking: {
    title: 'Tra cứu đơn hàng', subtitle: 'Nhập mã đơn hàng của bạn để xem trạng thái giao hàng và thông tin chi tiết.',
    code: 'Mã đơn hàng', placeholder: 'Nhập mã đơn hàng, ví dụ: #VVM-7K2Q9XM4P8RT3ZB6', submit: 'Tra cứu',
    idle: 'Nhập mã đơn hàng để xem kết quả tra cứu.',
    notFoundTitle: 'Không tìm thấy đơn hàng', notFoundBefore: 'Mã đơn hàng ',
    notFoundAfter: ' không tồn tại. Vui lòng kiểm tra lại hoặc liên hệ Vivimoon để được hỗ trợ.',
    contactSupport: 'Liên hệ hỗ trợ →', backToAccount: '← Quay lại tài khoản',
  },
  addresses: {
    title: 'Địa chỉ đã lưu', empty: 'Bạn chưa lưu địa chỉ nào.',
    addNew: 'Thêm địa chỉ mới', edit: 'Sửa', delete: 'Xóa',
    setDefault: 'Đặt làm mặc định', default: 'Mặc định',
    recipient: 'Tên người nhận', phone: 'Số điện thoại', line1: 'Địa chỉ',
    ward: 'Phường/Xã', district: 'Quận/Huyện', province: 'Tỉnh/Thành phố', label: 'Loại địa chỉ',
    labels: { home: 'Nhà riêng', office: 'Văn phòng', other: 'Khác' },
    save: 'Lưu địa chỉ', cancel: 'Hủy',
    errors: { required: 'Bắt buộc' },
  },
  footer: {
    support: 'Hỗ trợ', returnsPolicy: 'Chính sách đổi trả', shippingPolicy: 'Chính sách giao hàng',
    allPolicies: 'Xem tất cả chính sách', allStores: 'Xem tất cả cửa hàng',
    contact: 'Liên hệ', socialTitle: 'Mạng xã hội',
    social: { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok' },
    licence: 'Nơi cấp giấy phép: {issuer}',
    badge: 'Đã thông báo Bộ Công Thương',
  },
  support: {
    hub: {
      heroTitle: 'Vivimoon giúp gì được cho bạn nè?',
      heroSubtitle: 'Gõ câu hỏi của bạn, hoặc xem những điều người mới hay băn khoăn nhất.',
      searchLabel: 'Tìm câu hỏi',
      searchPlaceholder: 'Bạn đang thắc mắc điều gì?',
      commonSearches: 'Hay được hỏi',
      featuredTitle: 'Người mới hay hỏi',
      seeDetail: 'Xem chi tiết',
      seeAllFaq: 'XEM TẤT CẢ CÁC CÂU HỎI THƯỜNG GẶP',
      chips: ['đeo lens', 'độ cận', 'giao hàng', 'đổi trả'],
    },
    /* PROVISIONAL — owner: Vivimoon. The policy windows below (15 days, 30 days,
       300.000₫) are plausible rather than confirmed. */
    service: {
      topicsTitle: 'Chọn chủ đề bạn cần',
      policiesTitle: 'Chính sách nhanh',
      trackingTitle: 'Theo dõi đơn hàng của bạn',
      contactTitle: 'Vẫn cần người thật?',
      contactSubtitle: 'Vivimoon trả lời trong giờ hành chính, thứ Hai đến thứ Bảy.',
      channels: {
        hotline: 'Hotline',
        email: 'Email',
        facebook: 'Facebook',
        instagram: 'Instagram',
      },
      policies: {
        shipping: { title: 'Giao hàng & phí vận chuyển', body: 'Nội thành 1–2 ngày làm việc, tỉnh xa 3–5 ngày. Miễn phí vận chuyển cho đơn từ 300.000₫.' },
        returns: { title: 'Đổi trả', body: 'Đổi 1–1 miễn phí trong 15 ngày kể từ khi nhận hàng, áp dụng lens khoá ẩm & lens cho mắt thở.' },
        warranty: { title: 'Bảo hành', body: 'Lens lỗi do nhà sản xuất được đổi mới trong 30 ngày, kèm ảnh chụp tem và vỉ.' },
        payment: { title: 'Thanh toán', body: 'Chuyển khoản, ví điện tử, thẻ nội địa và quốc tế, hoặc thanh toán khi nhận hàng.' },
      },
    },
    topics: {
      'nguoi-moi-deo-lens': 'Người mới đeo lens',
      'chon-lens-va-do-can': 'Chọn lens & độ cận',
      'don-hang-va-thanh-toan': 'Đơn hàng & thanh toán',
      'giao-hang': 'Giao hàng',
      'doi-tra-va-bao-hanh': 'Đổi trả & bảo hành',
      'tai-khoan-va-uu-dai': 'Tài khoản & ưu đãi',
    },
    guide: {
      updatedOn: 'Cập nhật',
      stepsLabel: 'Các bước',
      beforeYouStart: 'Trước khi bắt đầu',
      safety: 'Khi nào nên dừng lại',
      suggested: 'Lens gợi ý',
      viewCollection: 'Xem tất cả',
      related: 'Đọc thêm',
      feedbackQuestion: 'Hướng dẫn này có giúp được bạn không?',
      feedbackYes: 'CÓ',
      feedbackNo: 'CHƯA',
      feedbackThanks: 'Cảm ơn bạn đã phản hồi nha!',
      feedbackError: 'Chưa ghi nhận được. Bạn thử lại giúp mình nhé.',
    },
    faq: {
      title: 'Câu hỏi thường gặp',
      allTopics: 'Tất cả',
      topicNav: 'Chủ đề hỗ trợ',
      answerLinks: 'Xem thêm',
      searchLabel: 'Tìm câu hỏi',
      searchPlaceholder: 'Bạn đang thắc mắc điều gì?',
      noResults: 'Chưa có câu hỏi nào khớp với tìm kiếm này',
      noneInTopic: 'Chủ đề này chưa có câu hỏi nào',
      clearSearch: 'Xem tất cả câu hỏi',
      resultsFor: 'Kết quả cho',
    },
  },
  /* Home, the splash (ADR-0033): its text as the frames write it. `home` above is Products Home's. */
  homeSplash: {
    heading: 'Vivimoon',
    brandStory: { title: 'Câu chuyện thương hiệu', body: 'Hành trình Vivimoon tôn vinh vẻ đẹp riêng biệt trong từng ánh nhìn' },
    products: { title: 'Sản phẩm', body: 'Bộ sưu tập lens đa phong cách, giúp bạn tự tin tỏa sáng trong mọi khoảnh khắc' },
    explore: 'Khám phá ngay',
  },
  /* The pages the header and footer link to before they are designed (spec #326). */
  emptyPages: {
    stores: 'Hệ thống cửa hàng/ showroom',
    promotions: 'Chính sách khuyến mãi',
    complaints: 'Tiếp nhận & xử lý khiếu nại',
    accessories: 'Phụ kiện',
    loyalty: 'Tra cứu tích điểm',
    terms: 'Điều khoản sử dụng',
    privacy: 'Chính sách bảo mật',
  },
  /* Keyed by the ids in `lib/products/accessory-categories.ts`. */
  accessoryCategories: {
    'lens-solution': 'Nước ngâm lens',
    'eye-drops': 'Nước nhỏ mắt',
    'case-and-tools': 'Hộp & dụng cụ',
  },
  notFound: {
    title: 'Không tìm thấy trang này',
    body: 'Có thể liên kết đã cũ, hoặc trang đã được chuyển đi. Mọi thứ khác vẫn ở đây.',
    back: 'Về trang chủ',
  },
  errorPage: {
    title: 'Đã có lỗi xảy ra',
    body: 'Lỗi từ phía chúng tôi, không phải từ bạn. Thử lại thường sẽ khắc phục được.',
    retry: 'Thử lại',
    back: 'Về trang chủ',
  },
};
