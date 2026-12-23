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
    /** What a screen reader calls a carousel and each of its slides, after their names. */
    carousel: 'băng chuyền', slide: 'slide',
    mainNav: 'Điều hướng chính', breadcrumb: 'Đường dẫn', image: 'Ảnh', close: 'Đóng', notifications: 'Thông báo' },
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
    /** The hero carousel's name for assistive technology: the frame draws no heading over it. */
    hero: { title: 'Chương trình nổi bật' },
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
    title: 'Giỏ hàng', empty: 'Giỏ hàng của bạn đang trống',
    emptyBrowse: 'Mua sắm ngay',
    addMoreForFreeship: 'Mua thêm để được freeship', discover: 'Khám phá sản phẩm',
    remove: 'Xoá', removeLine: 'Xoá {name}', removeAll: 'Xoá tất cả',
    giftLabel: 'Quà tặng', powersFailed: 'Không tải được các độ cận của sản phẩm. Bạn vẫn có thể chọn, xoá hoặc đặt hàng.',
    accessoryOptions: { volume: 'Dung tích', type: 'Loại' },
    orderSummary: 'Tóm tắt đơn hàng', shipping: 'Phí vận chuyển', free: 'Miễn phí', total: 'Tổng thanh toán',
    discount: 'Giảm giá',
    unavailable: 'Sản phẩm không còn bán',
    unavailableNote: 'Sản phẩm không còn bán không được tính vào tổng cộng.',
    unavailableBlocksCheckout: 'Vui lòng xóa sản phẩm không còn bán để tiếp tục.',
    priceError: 'Không cập nhật được tổng tiền. Vui lòng thử lại.',
    titleCount: 'Giỏ hàng ({count})',
    selectAll: 'Chọn tất cả ({count})', selectLine: 'Chọn {name}',
    subtotalCount: 'Tạm tính ({count})',
    orderButton: 'Đặt hàng', savedBar: 'Tiết kiệm {amount}', retry: 'Thử lại',
    subtotalItems: { one: 'Tạm tính ({count} sản phẩm)', other: 'Tạm tính ({count} sản phẩm)' }, productDiscount: 'Giảm giá sản phẩm', voucherCode: 'Mã giảm giá ({code})',
    paymentDetails: 'Chi tiết thanh toán', showDetails: 'Xem chi tiết thanh toán',
    voucher: {
      title: 'Mã giảm giá', viewAll: 'Xem tất cả',
      popupList: 'Mã ưu đãi dành cho bạn', lastMissing: 'Mua thêm {amount} để sử dụng mã cuối',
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
  /** Trang đặt hàng thành công (#206, #411). */
  orderSuccess: {
    title: 'Đặt hàng thành công!', orderCode: 'Mã đơn hàng:',
    copyCode: 'Sao chép mã đơn hàng', copied: 'Đã sao chép mã đơn hàng',
    track: 'Theo dõi đơn hàng', continue: 'Tiếp tục mua sắm',
    support: {
      title: 'Vivimoon luôn bên bạn',
      body: 'An tâm sử dụng lens với sự đồng hành của đội ngũ chuyên viên Vivimoon',
      channels: { zalo: 'Zalo', facebook: 'Facebook', tiktok: 'TikTok', instagram: 'Instagram' },
    },
    loyalty: { explorePoints: 'Khám phá tích điểm', exploreTiers: 'Khám phá hạng thành viên' },
    more: 'Có thể bạn cũng thích',
  },
  qrPayment: {
    title: 'Thanh toán', qrPlaceholder: 'Mã QR', expiresIn: 'Hết hạn sau', qrLabel: 'Mã QR cho đơn {code}',
    scanTitle: 'Quét mã để thanh toán', scanHint: 'Mở app ngân hàng bất kỳ và quét mã. Đơn hàng sẽ được xác nhận tự động.',
    cancel: 'Huỷ đơn hàng', cancelTitle: 'Huỷ đơn hàng?', cancelBody: 'Đơn hàng sẽ bị huỷ và không thể khôi phục.', cancelKeep: 'Bỏ qua', cancelled: 'Đã huỷ đơn hàng', paid: 'Chuyển khoản thành công',
    expiredTitle: 'Mã QR đã hết hạn',
    expiredBody: 'Đơn hàng không còn được giữ để chuyển khoản. Bạn có thể tạo mã QR mới.',
    newQr: 'Tạo mã QR mới', failed: 'Đã có lỗi xảy ra. Vui lòng thử lại.',
    card: 'Đơn hàng', recipient: 'Người nhận', phone: 'Số điện thoại', address: 'Địa chỉ', shipping: 'Vận chuyển',
    showMore: 'Xem thêm {n} sản phẩm', showLess: 'Thu gọn',
  },
  checkout: {
    title: 'Đặt hàng', recipient: 'Họ và tên người nhận', phone: 'Số điện thoại người nhận',
    loyaltyPhone: 'Số điện thoại tích điểm', email: 'Email (không bắt buộc)', line1: 'Địa chỉ cụ thể',
    ward: 'Phường/ Xã', province: 'Tỉnh/ Thành phố',
    locations: {
      selectProvince: 'Chọn tỉnh/ thành phố', selectWard: 'Chọn phường/ xã',
      loadFailed: 'Chưa tải được danh sách địa chỉ.', retry: 'Thử lại',
    },
    pay: 'Thanh toán',
    success: 'Cảm ơn bạn! Đơn hàng đã được xác nhận.', orderId: 'Mã đơn hàng',
    contact: {
      title: 'Thông tin nhận hàng',
      recipientPlaceholder: 'Nhập tên người nhận', phonePlaceholder: 'Nhập số điện thoại người nhận',
      loyaltyPhonePlaceholder: 'Nhập số điện thoại tích điểm', emailPlaceholder: 'Nhận thông tin đơn hàng qua email',
      line1Placeholder: 'Số nhà, tên đường',
      note: 'Ghi chú đơn hàng (không bắt buộc)', notePlaceholder: 'VD: Giao giờ hành chính',
      // Read by the success page's confirmation line until the success ticket (#415) removes it.
      channels: { zalo: 'Zalo', sms: 'SMS', email: 'Email' },
    },
    shipping: { title: 'Vận chuyển' },
    payment: {
      title: 'Thanh toán',
      methods: {
        qr: { name: 'Quét QR thanh toán' },
        cod: { name: 'Thanh toán khi nhận hàng (COD)' },
        ewallet: { name: 'Ví điện tử Momo' },
      },
    },
    summary: {
      title: { one: 'Đơn hàng ({count} sản phẩm)', other: 'Đơn hàng ({count} sản phẩm)' },
      collapse: 'Thu gọn', expand: 'Xem chi tiết',
    },
    errors: {
      required: 'Vui lòng nhập thông tin', invalidEmail: 'Email không hợp lệ',
      invalidPhone: 'Vui lòng nhập số điện thoại Việt Nam hợp lệ',
      shippingRequired: 'Vui lòng chọn phương thức vận chuyển', paymentRequired: 'Vui lòng chọn phương thức thanh toán',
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
    conditions: 'Điều kiện', expiresOn: 'HSD{date}', close: 'Đóng', expiresAt: 'Hết hạn lúc {time} {date}',
    // The wallet's ticket (frames 1296:29766, 1296:30469, 1355:26643): "Dùng", the expiry with a space, the days left in red, what a used one says, and the terms pop-up.
    use: 'Dùng', walletExpiry: 'HSD {date}',
    daysLeft: { one: 'Còn {count} ngày', other: 'Còn {count} ngày' },
    usedOn: 'Đã dùng cho đơn #{code} · {date}', usedPill: 'Đã dùng', expiredPill: 'Hết hạn',
    termsTitle: 'Điều kiện voucher', useNow: 'Sử dụng ngay',
  },
  account: {
    accountInfo: 'Thông tin tài khoản',
    // The sidebar's profile card (frame 1293:27258).
    profileCard: { toNextTier: 'Chi tiêu thêm {amount} để lên hạng {tier}' },
    title: 'Tài khoản của tôi',
    phone: 'Số điện thoại', email: 'Email', name: 'Họ và tên', dob: 'Ngày sinh', gender: 'Giới tính',
    personalInfo: 'Thông tin cá nhân', edit: 'Chỉnh sửa', cancel: 'Huỷ', save: 'Lưu chỉnh sửa',
    // The edit screen (frames 1293:27490, 1352:25245); the gender words are complete profile's (auth.completeProfile.genders).
    editTitle: 'Chỉnh sửa thông tin',
    emailOptional: 'Email (không bắt buộc)',
    birthdayOnce: 'Lưu ý: ngày sinh chỉ được chỉnh sửa 1 lần duy nhất',
    birthdayLocked: 'Liên hệ CSKH nếu cần sửa ngày sinh',
    saved: 'Cập nhật thông tin thành công',
    // No frame draws a failed save: one sentence in the red toast.
    saveFailed: 'Chưa lưu được thông tin. Vui lòng thử lại.',
    errors: {
      nameRequired: 'Vui lòng nhập thông tin',
      nameLength: 'Họ và tên từ {min} đến {max} ký tự',
      email: 'Email không đúng định dạng',
      dobFuture: 'Ngày sinh không được sau hôm nay',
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
      'account-info': 'Thông tin tài khoản', orders: 'Lịch sử đơn hàng', vouchers: 'Ví Voucher', addresses: 'Sổ địa chỉ', favorites: 'Yêu thích',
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
    /** The change-password pop-up (frames 1294:27665, 1352:25462). The helper, "Quên mật khẩu?", the eye's names, the same-password line and the lock's line are `auth`'s: see `changePasswordDict`. */
    changePassword: {
      title: 'Đổi mật khẩu',
      intro: { one: 'Mật khẩu tối thiểu {count} ký tự, gồm chữ và số.', other: 'Mật khẩu tối thiểu {count} ký tự, gồm chữ và số.' },
      current: 'Mật khẩu hiện tại', next: 'Mật khẩu mới', repeat: 'Nhập lại mật khẩu mới',
      mismatch: 'Mật khẩu nhập lại không khớp',
      wrong: 'Sai mật khẩu. Vui lòng thử lại',
      // No frame draws a failed change: one sentence in the red line.
      failed: 'Chưa đổi được mật khẩu. Vui lòng thử lại.',
      submit: 'Cập nhật mật khẩu',
      done: 'Đổi mật khẩu thành công',
    },
    tierUp: 'Chúc mừng bạn đã lên hạng {tier}',
  },
  orders: {
    title: 'Lịch sử đơn hàng', buyAgain: 'Mua lại',
    /** The five display statuses of the pills and tabs (ADR 0039), and the label a returned order keeps (1295:28284, 1355:25320). */
    display: { pending: 'Chờ xác nhận', packing: 'Đang đóng gói', shipping: 'Đang giao', delivered: 'Đã giao', cancelled: 'Đã huỷ', returned: 'Đã hoàn hàng' },
    tabsLabel: 'Lọc theo trạng thái', allTab: 'Tất cả', tabLabel: '{label} ({count})',
    empty: { title: 'Bạn chưa có đơn hàng nào', text: 'Khám phá các mẫu lens Hàn Quốc chính hãng và đặt đơn đầu tiên của bạn.', shop: 'Mua sắm ngay' },
    card: {
      code: 'Đơn hàng #{code}', placedOn: 'Đặt ngày {date}', items: { one: '{count} sản phẩm', other: '{count} sản phẩm' },
      showMore: { one: 'Xem thêm {count} sản phẩm', other: 'Xem thêm {count} sản phẩm' },
      total: 'Thành tiền:', details: 'Xem chi tiết', detailsShort: 'Chi tiết',
    },
    /** The cancel pop-up (frames `1295:28995`, `1355:25985`) and the toast of a cancel (`1295:29051`). The note's label and the refusals are not drawn. */
    cancel: {
      action: 'Huỷ đơn hàng', actionShort: 'Huỷ đơn',
      title: 'Huỷ đơn hàng #{code}?', intro: 'Vui lòng cho Vivimoon biết lý do bạn muốn huỷ đơn:',
      reasons: { 'change-product': 'Muốn đổi sản phẩm / độ cận', 'change-address': 'Muốn đổi địa chỉ hoặc số điện thoại nhận hàng', duplicate: 'Đặt nhầm / đặt trùng đơn', 'better-price': 'Tìm được nơi bán giá tốt hơn', other: 'Lý do khác' },
      noteLabel: 'Nhập lý do khác', notePlaceholder: 'Nhập lý do (tối đa 200 ký tự)', noteCount: '{count}/{max}', noteRequired: 'Vui lòng nhập thông tin',
      refund: 'Đơn đã thanh toán qua QR/MoMo sẽ được hoàn tiền về tài khoản trong 3–5 ngày làm việc.',
      keep: 'Bỏ qua', confirm: 'Huỷ đơn hàng', done: 'Đã huỷ đơn hàng #{code}',
      errors: { conflict: 'Đơn hàng này không huỷ được nữa. Vui lòng tải lại trang.', not_found: 'Không tìm thấy đơn hàng này.', failed: 'Chưa huỷ được đơn hàng. Vui lòng thử lại.' },
    },
    /** "Đã nhận được hàng" (a phone card: "Đã nhận"). No toast on success (none drawn); a refusal is a red toast. */
    received: {
      action: 'Đã nhận được hàng', actionShort: 'Đã nhận',
      errors: { conflict: 'Đơn hàng này không xác nhận được nữa. Vui lòng tải lại trang.', not_found: 'Không tìm thấy đơn hàng này.', failed: 'Chưa xác nhận được. Vui lòng thử lại.' },
    },
    /** The toast of "Mua lại" when lines were left out. */
    buyAgainLeftOut: { one: '{count} sản phẩm đã hết hàng, chưa được thêm', other: '{count} sản phẩm đã hết hàng, chưa được thêm' },
  },
  favorites: {
    title: 'Yêu thích', empty: 'Bạn chưa có sản phẩm yêu thích nào.',
    add: 'Thêm vào yêu thích', addNamed: 'Thêm {name} vào yêu thích', saveFailed: 'Chưa lưu được yêu thích. Vui lòng thử lại.',
  },
  /** Quick-add (spec #384, 1095:20870, 1127:1444): its title on both widths and the desktop "Xem chi tiết" button. */
  quickAdd: { title: 'Thêm nhanh vào giỏ', details: 'Xem chi tiết' },
  /** Chính sách đổi trả. `terms` là chuỗi duy nhất nêu thời hạn và dòng lens áp dụng — mọi nơi nhắc tới chính sách đều dùng lại nó. */
  returnPolicy: {
    terms: 'Đổi 1–1 miễn phí trong 15 ngày kể từ khi nhận hàng, áp dụng lens khoá ẩm & lens cho mắt thở',
  },
  search: {
    /** The results page's title as each width writes it (`1336:33286`, `1351:23951`); the browser tab carries the desktop one. */
    title: 'Kết quả tìm kiếm cho “{q}”',
    field: { label: 'Từ khoá tìm kiếm', placeholder: 'Tìm mẫu lens, bài viết…', clear: 'Xoá từ khoá' },
    tabsLabel: 'Lọc kết quả theo loại', tabLabel: '{label} ({count})',
    tabs: { all: 'Tất cả', lens: 'Lens', blog: 'Bài viết' },
    /** The empty blocks and "nothing found" (`1408:90351`, `1408:90404`, `1336:33747`, `1351:24343`); the button reads as each width writes it. */
    empty: {
      title: { all: 'Không tìm thấy kết quả phù hợp', lens: 'Không tìm thấy mẫu lens phù hợp', blog: 'Không tìm thấy bài viết phù hợp' },
      text: 'Kiểm tra lại chính tả hoặc thử từ khoá ngắn hơn – ví dụ tên mẫu lens (Sandkiss, Olive Air) hay chủ đề bài viết (bảo quản, cách đeo).',
      shop: { desktop: 'XEM TẤT CẢ MẪU LENS', mobile: 'Mua sắm ngay' },
    },
    popularKeywords: 'Từ khoá phổ biến', suggested: 'Có thể bạn sẽ thích',
    resultsFor: 'Kết quả cho “{q}”',
    /** The header's panel (`1334:33240`, `1350:23624`); its popular keywords carry `popularKeywords`. */
    panel: {
      back: 'Quay lại', recent: 'Tìm kiếm gần đây', clearRecent: 'Xoá tất cả', removeRecent: 'Xoá “{q}” khỏi tìm kiếm gần đây', bestSellers: 'Bán chạy',
      /** While typing (`1334:33654`, `1350:23703`); the lens and Article headings carry `tabs`. */
      suggestedKeywords: 'Gợi ý từ khoá', count: { one: '{count} kết quả', other: '{count} kết quả' }, fill: 'Điền “{q}” vào ô tìm kiếm', article: 'Bài viết',
      /** Read out to a screen reader only: the frames draw nothing (`1334:34060`, `1350:23775`). */
      nothing: 'Không có gợi ý',
      failed: 'Không tải được gợi ý. Nhấn Enter để tìm.',
    },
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
  /** The Voucher Wallet page (frames 1296:29425, 1296:29622, 1296:30325, 1296:30483 and the mobile 1355:26393, 1355:26494, 1355:27022, 1355:27125). */
  vouchers: {
    title: 'Ví Voucher',
    tabsLabel: 'Lọc voucher theo trạng thái', tabLabel: '{label} ({count})',
    tabs: { available: 'Có thể dùng', used: 'Đã dùng', expired: 'Hết hạn' },
    /** The code box's words per width: the desktop frames and the later mobile frames differ. */
    code: {
      label: 'Mã voucher',
      desktop: { placeholder: 'Nhập mã giảm giá', button: 'Lưu voucher' },
      mobile: { placeholder: 'Nhập mã voucher', button: 'Lưu' },
      errors: { not_found: 'Mã không tồn tại hoặc đã hết hạn', conflict: 'Mã này đã có trong ví' },
    },
    /** The green toast of a saved code, and the red one for any other failure of the save. */
    saved: 'Đã lưu mã {code} vào Ví Voucher', saveFailed: 'Chưa lưu được mã. Vui lòng thử lại.',
    empty: {
      title: 'Ví Voucher đang trống', desktopText: 'Bạn chưa có voucher nào',
      mobileText: 'Voucher chào mừng, ưu đãi hạng thẻ và quà sinh nhật sẽ tự động vào ví.', shop: 'Mua sắm ngay',
    },
    /** "Dùng" with an empty cart: the toast on the product list. */
    pickedLater: 'Voucher sẽ được chọn sẵn khi thanh toán',
  },
  orderDetail: {
    title: 'Đơn hàng', placedOn: 'Ngày đặt', status: 'Trạng thái đơn hàng',
    /**
     * The timeline's steps that are not display statuses. `receivedStep` is the last one of the detail on desktop (1295:28902) and of the
     * tracking result on a phone (2301:66696), which also draws `placedStep` and `paidStep`; `paidStepOpen` is what a screen reader hears
     * after `paidStep` while the order is not paid.
     */
    receivedStep: 'Đã nhận', placedStep: 'Đã đặt hàng', paidStep: 'Đã thanh toán', paidStepOpen: 'chưa hoàn tất',
    lineItems: 'Sản phẩm',
    delivery: 'Thông tin giao hàng', recipient: 'Người nhận', phone: 'Số điện thoại', address: 'Địa chỉ',
    shippingMethod: 'Phương thức vận chuyển', shippingMethods: { standard: 'Giao hàng tiêu chuẩn', express: 'Giao hàng nhanh' }, carrierTrackingCode: 'Mã vận đơn của bên giao hàng',
    salesChannel: 'Nền tảng',
    /** `return`: "Hoàn hàng" opens the contact-support pop-up (spec #425, designer answer 7); no frame draws it, so its wording is the spec's. */
    return: {
      action: 'Hoàn hàng', title: 'Hoàn hàng', text: 'Vui lòng liên hệ CSKH của Vivimoon để được hỗ trợ hoàn hàng.',
      hotline: 'Hotline', zalo: 'Chat Zalo',
    },
  },
  tracking: {
    eyebrow: 'Đơn hàng', title: 'Tra cứu đơn hàng',
    subtitle: 'Nhập số điện thoại để xem tổng chi tiêu tích lũy, hạng thẻ hiện tại và những đặc quyền đang chờ bạn',
    code: 'Mã đơn hàng/ Mã vận đơn', placeholder: 'Nhập mã đơn hàng, ví dụ: #VV001234',
    helper: 'Mã đơn hàng được gửi qua email hoặc SMS khi bạn đặt hàng, ví dụ: #VV001234',
    submit: 'Tra cứu', submitDesktop: 'Tra cứu đơn hàng',
    idle: 'Nhập mã đơn hàng để xem kết quả tra cứu.',
    notFoundTitle: 'Không tìm thấy đơn hàng',
    notFoundBody: 'Mã đơn hàng không tồn tại. Vui lòng kiểm tra lại mã hoặc liên hệ bộ phận hỗ trợ của Vivimoon để được giúp đỡ.',
    contactSupport: 'Liên hệ hỗ trợ',
    openOrder: 'Xem chi tiết đơn hàng', openOrderDesktop: 'Chi tiết đơn hàng',
  },
  /** The Loyalty Lookup (frames 972:5076, 1007:3305; phone 1139:11805, 1140:12757). The phone field and the code step are `auth`'s words. */
  loyaltyLookup: {
    eyebrow: 'Thành viên vivimoon', title: 'Tra cứu hạng thành viên',
    subtitle: 'Nhập số điện thoại để xem tổng chi tiêu tích lũy, hạng thẻ hiện tại và những đặc quyền đang chờ bạn',
    submit: 'Tra cứu', helper: 'Mã OTP sẽ được gửi tới số điện thoại để xác thực',
    // No frame draws a failed lookup: one sentence in the red line.
    failed: 'Chưa tra cứu được. Vui lòng thử lại.',
    result: 'Kết quả tra cứu', greeting: 'Xin chào', greetingNamed: 'Xin chào, {name}',
    card: { name: 'Tên', phone: 'Số điện thoại', memberSince: 'Thành viên từ' },
    totalSpend: 'Tổng chi tiêu', toNext: 'Còn {amount} nữa để lên {tier} — {benefit}',
    updatedAt: 'Cập nhật lúc {time} · {date}', reload: 'Tải lại',
    // No frame draws a failed reload: the old figures stay and one red line says so.
    reloadFailed: 'Chưa tải lại được. Vui lòng thử lại.',
  },
  /** The Loyalty Lookup page's member club, in the frames' words: "tích điểm" and "Cộng dồn điểm" stay until the designer renames them (#422). */
  loyaltyClub: {
    reasons: {
      title: 'Tại sao nên tham gia Vivimoon Club?',
      points: { title: 'Tự động tích điểm', body: 'Tự động trở thành hội viên ngay khi có đơn giao thành công — không cần đăng ký' },
      discount: { title: 'Giảm giá mỗi đơn hàng', body: 'Giảm 5% – 15% trên mọi đơn theo hạng thẻ, tự động trừ khi thanh toán' },
      birthday: { title: 'Quà sinh nhật hàng năm', body: 'Đặc quyền cho 01 đôi lens 6 tháng: giảm 20%, 50% hoặc tặng miễn phí' },
      lifetime: { title: 'Tích lũy trọn đời', body: 'Cộng dồn điểm theo số điện thoại đến trọn đời' },
    },
    tiers: {
      title: 'Tất cả hạng thẻ', subtitle: 'Thăng hạng và tận hưởng hàng loạt đặc quyền hấp dẫn ngay khi mua sắm tại Vivimoon',
      minSpend: 'Mức chi tiêu tối thiểu (*)', footnote: '(*) Tổng chi tiêu tích luỹ theo số điện thoại',
      discount: 'Giảm giá mọi đơn hàng', discountNote: 'Tự động trừ tại giỏ hàng',
      birthday: 'Ưu đãi sinh nhật', birthdayNote: 'Áp dụng cho 01 đôi lens 6 tháng',
      birthdayPercent: 'Giảm {percent}%', birthdayOffers: { general: 'Theo chương trình chung', free: 'Miễn phí' },
    },
    banner: {
      title: 'Trở thành hội viên Vivimoon',
      body: 'Chỉ cần đơn hàng đầu tiên giao thành công — số điện thoại của bạn sẽ tự động trở thành thẻ hội viên, tích lũy trọn đời.',
      shop: 'Mua đơn đầu tiên', lookUp: 'Tra cứu hạng',
    },
    moments: { title: 'Vivimoon moments', subtitle: 'Khoảnh khắc lung linh của các Vilenser cùng Vivimoon' },
    testimonials: { title: 'Chia sẻ của hội viên' },
    faq: { title: 'FAQ – Câu hỏi thường gặp' },
  },
  addressBook: {
    title: 'Sổ địa chỉ', open: 'Chọn từ địa chỉ đã lưu', openShort: 'Chọn địa chỉ đã lưu', close: 'Đóng',
    recipient: 'Người nhận', phone: 'Số điện thoại', address: 'Địa chỉ',
    defaultBadge: 'Địa chỉ mặc định', defaultBadgeShort: 'Mặc định',
    edit: 'Sửa', use: 'Sử dụng', add: 'Thêm địa chỉ', addNow: 'Thêm địa chỉ ngay', empty: 'Bạn chưa lưu địa chỉ nào',
    editTitle: 'Sửa địa chỉ', setDefault: 'Đặt làm địa chỉ mặc định', remove: 'Xoá địa chỉ',
    saveEdit: 'Lưu chỉnh sửa', saveNew: 'Lưu địa chỉ', loadFailed: 'Chưa tải được sổ địa chỉ.', retry: 'Thử lại',
    applied: 'Đã áp dụng địa chỉ của {name}', added: 'Đã thêm địa chỉ mới', saved: 'Đã lưu chỉnh sửa',
    refused: 'Không thực hiện được: sổ địa chỉ đã đủ hoặc đây là địa chỉ mặc định.', removed: 'Đã xoá 1 địa chỉ trong danh sách', failed: 'Đã có lỗi xảy ra. Vui lòng thử lại.',
  },
  /** The account's address page (frames 1297:30498 to 1297:31367, 1357:26991 to 1357:27518). The pop-ups' own words are `addressBook`'s (the form view built for checkout). */
  addresses: {
    title: 'Sổ địa chỉ', listLabel: 'Địa chỉ đã lưu',
    add: 'Thêm địa chỉ', addMobile: 'Thêm địa chỉ mới', addTitle: 'Thêm địa chỉ mới',
    cancel: 'Huỷ', addSubmit: 'Thêm địa chỉ', selectProvinceShort: 'Chọn tỉnh/ thành',
    deleteConfirm: { title: 'Xoá địa chỉ này?', body: 'Địa chỉ của {name} sẽ bị xoá khỏi Sổ địa chỉ. Thao tác này không thể hoàn tác.', cancel: 'Bỏ qua' },
    limitReached: 'Đã đạt tối đa {limit} địa chỉ',
    empty: {
      title: 'Bạn chưa lưu địa chỉ nào',
      desktopText: 'Lưu địa chỉ để đặt hàng nhanh hơn',
      mobileText: 'Lưu địa chỉ để đặt hàng nhanh hơn – chọn lại chỉ với 1 chạm khi thanh toán.',
    },
    edit: 'Sửa', setDefault: 'Đặt làm mặc định',
    defaultBadge: 'Địa chỉ mặc định', defaultBadgeShort: 'Mặc định',
    toasts: { added: 'Thêm địa chỉ thành công', saved: 'Chỉnh sửa địa chỉ thành công', defaultSet: 'Đã đặt làm địa chỉ mặc định' },
    failed: 'Chưa đặt được địa chỉ mặc định. Vui lòng thử lại.',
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
