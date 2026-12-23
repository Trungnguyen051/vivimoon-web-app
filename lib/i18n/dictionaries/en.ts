import type { AccessoryCategoryId } from '@/lib/products/accessory-categories';
import type { Tier } from '@/components/ui/tier';

export const en = {
  nav: {
    new: 'New', men: 'Men', women: 'Women', sport: 'Sport', accessories: 'Accessories', sale: 'Sale',
    about: 'About Vivimoon', products: 'Products', knowledge: 'Knowledge', support: 'Support', orderTracking: 'Track order',
    lookup: 'Lookup', loyaltyLookup: 'Check loyalty points', seeAll: 'See all',
    // The four Lens Facets the Sản phẩm menu browses by. `expiry` says the same word
    // as `filters.replacement` on purpose — one axis, one name (ADR-0017).
    facets: {
      color: 'Color', expiry: 'Expiry', diameter: 'Diameter (GDIA)', accessories: 'Accessories',
    },
  },
  common: { shopNow: 'Shop Now', seeMore: 'See more', addToCart: 'Add to cart', buyNow: 'Buy now', search: 'Search...', decreaseQty: 'Decrease quantity', increaseQty: 'Increase quantity', menu: 'Menu', goToSlide: 'Go to slide {n}',
    previous: 'Previous', next: 'Next', previousSlide: 'Previous slide', nextSlide: 'Next slide',
    /** What a screen reader calls a carousel and each of its slides, after their names. */
    carousel: 'carousel', slide: 'slide',
    mainNav: 'Main navigation', breadcrumb: 'Breadcrumb', image: 'Image', close: 'Close', notifications: 'Notifications' },
  announcement: {
    freeShipping: 'FREE SHIPPING ON ORDERS FROM 300.000₫',
    authentic: 'AUTHENTIC KOREAN LENSES',
    licensed: 'LICENSED BY THE MINISTRY OF HEALTH',
  },
  collection: {
    pagination: { label: 'Pages', previous: 'Previous page', next: 'Next page' },
    productsLabel: 'products', noResults: 'No products match your filters.',
    card: { lines: { moisture: 'Moisture-lock', breathable: 'Breathable' }, details: 'Details' },
    removeFilter: 'Remove filter {name}',
    imageView: 'Picture', views: { closeUp: 'Close-up', eye: 'Lens', face: 'Model' },
    /** A way on to the product list, unfiltered, where the scored quiz used to be offered. */
    browseAll: 'See all lenses',
  },
  home: {
    /** The hero carousel's name for assistive technology: the frame draws no heading over it. */
    hero: { title: 'Featured campaigns' },
    viewAll: 'VIEW ALL',
    seeLenses: 'See lenses',
    moments: {
      title: 'Lens for every moment',
      body: 'Vivimoon has lenses for whatever you need them for: parties, photo shoots, weddings and more.',
    },
    makeup: {
      title: 'Lens for every makeup look',
      body: 'Find lenses that suit your makeup',
    },
    shopByFilter: {
      title: 'Looking for lenses...',
      byColor: 'by colour?',
      byDuration: 'or by how long they last',
      count: { one: '{count} product', other: '{count} products' },
    },
    tv: {
      title: 'VIVIMOON TV',
      subtitle: 'See each lens up close in makeup videos and reviews from wearers',
      /** The play control over a clip's poster; the product's name follows. */
      play: 'Play video: {name}',
    },
    /** "Sản phẩm mới", the featured lens carousel; `cta` opens the lens's product page. */
    featured: {
      /** The section's name for assistive technology: the frame draws no heading over it. */
      title: 'New in',
      cta: 'SEE LENS DETAILS',
    },
  },
  newsletter: {
    title: 'The weekly digest from Vivimoon',
    subtitle: 'Wearing tips, new colours and subscriber-only offers — one email a week.',
    emailLabel: 'Your email',
    emailPlaceholder: 'you@email.com',
    submit: 'Subscribe',
    pending: 'Sending…',
    success: "You're in. This week's digest will land in your inbox.",
    error: 'That did not send. Please try again.',
    invalid: 'That does not look like an email address.',
  },
  articles: {
    title: 'Knowledge', backToIndex: 'All articles',
    subtitle: 'From your very first lens to the day you graduate — Vivimoon tells you everything.',
    /* The chip row. `allThemes` is the absence of a filter, not a seventh Reading Theme. */
    allThemes: 'All',
    readingThemes: {
      beginner: 'New to lenses',
      comfort: 'Comfort & wear',
      natural: 'Natural lenses',
      makeup: 'Makeup look',
      occasion: 'Lenses by occasion',
      care: 'Lens care',
    },
    filterLabel: 'Filter articles by subject',
    searchLabel: 'Search articles',
    searchPlaceholder: 'What are you wondering about?',
    sortLabel: 'Sort',
    sorts: { newest: 'Newest', oldest: 'Oldest' },
    /* Positional, not a judgement: this is whichever article the current query puts
       first, so the design's "NỔI BẬT" would claim an editorial choice nobody made. */
    leadEyebrow: 'Leading the list',
    gridTitle: 'More articles',
    showMore: 'Show more articles',
    readingTime: '{count} min read',
    makeupLooksTitle: 'How these lenses look on a face',
    inThisArticle: 'Lenses for this subject',
    collectionBannerTitle: 'See the whole collection',
    collectionBannerCount: { one: '{count} product available', other: '{count} products available' },
    collectionBannerCta: 'Browse the collection',
    noResults: 'No articles here yet',
    showAll: 'Show all articles',
  },
  brandStory: {
    headingLine1: 'Born in Korea',
    headingLine2: 'Loved in Vietnam',
    body: 'Vivimoon believes a lens is not just a medical device — it is a fashion accessory, a way to express who you are. We bring Korean Silicone Hydrogel technology to Vietnamese women, pairing beauty with eye health',
  },
  filters: {
    productLine: 'Lens type', replacement: 'Expiry', color: 'Color', sort: 'Sort', clear: 'Clear filters',
    colors: { brown: 'Brown', black: 'Black', gray: 'Gray', violet: 'Violet' },
    productLines: { trongSuot: 'Clear', coMau: 'Colored', vanNhu: 'Glitter' },
    replacements: { daily: '1 day', monthly: '1 month', threeMonth: '3 months', sixMonth: '6 months' },
    sorts: { default: 'Default', bestselling: 'Best selling', newest: 'Newest', 'price-asc': 'Price low to high', 'price-desc': 'Price high to low', discount: '% Biggest discount' },
    hide: 'Hide filters', show: 'Show filters', clearFilters: 'Clear filters', apply: 'Apply',
    sidebar: {
      title: 'Filters', lensLine: 'Lens line', diameter: 'Diameter (DIA)', makeupStyle: 'Makeup style',
      series: 'Collection', occasion: 'Occasion', price: 'Price range',
      makeupStyles: { natural: 'Fresh natural', pink: 'Pink tones', orange: 'Orange tones', smoky: 'Western / Smoky eye' },
      occasions: { daily: 'Every day', graduation: 'Yearbook', party: 'Party', wedding: 'Bride' },
      // The power box "Độ cận của bạn" (#373).
      yourRx: {
        title: 'Your power', subtitle: 'Lenses in your power are shown first', close: 'Hide your power',
        saveFailed: 'We couldn’t save your power. Please try again.',
      },
    },
  },
  pdp: {
    related: 'You might also like',
    quantity: 'Quantity', quantityOf: { single: 'Quantity (lenses)', pair: 'Quantity (pairs)' },
    badges: { new: 'New', bestseller: 'Bestseller', sale: 'Sale' },
    /** The product page's last section (spec #384, Recently Viewed). */
    recentlyViewed: 'Recently viewed',
    buyAs: 'Buy as',
    unitOptions: { single: 'Buy single lenses', pair: 'Buy in pairs' },
    perUnit: { single: '/ lens' },
    // The phone's "Chọn độ cận" sheet and the toast after an add on the product page (#390); powers as the chips write them.
    chooseRx: 'Choose your power',
    added: { pair: 'Added {name} (L {left} · R {right}) to your cart', single: 'Added {name} ({power}) to your cart' },
    sold: '{n} sold', allLenses: 'All lenses',
    faq: { title: 'Is this lens comfortable?' },
    description: {
      title: 'Product description',
      figures: { waterContent: 'water content', wearHours: 'hours / day', graphicDiameter: 'GDIA', diameter: 'DIA' },
      rows: {
        name: 'Product name', powerRange: 'Power', material: 'Material', expiry: 'Expiry',
        color: 'Colour', productLine: 'Product line', origin: 'Origin',
      },
      texts: { features: 'Features & benefits', choosingPower: 'Choosing your power', useAndCare: 'Use & care' },
    },
    tones: { title: 'Suggested makeup tones', note: 'Pictures are for illustration only' },
    photos: {
      title: 'From our buyers', subtitle: 'See this lens in photos from shoppers who bought it before',
      photo: 'Buyer photo {n}',
    },
    videos: {
      title: 'Close-up videos', subtitle: 'Makeup looks and detailed video reviews of the lens',
      lensUsed: 'Lens used: {name}', play: 'Play video: {title}',
    },
  },
  rx: {
    power: 'Power',
    leftEye: 'Left eye (L)', rightEye: 'Right eye (R)',
    leftGrid: 'Left eye power (L)', rightGrid: 'Right eye power (R)',
    noPower: 'No power',
    hint: {
      title: 'Choosing your power',
      // Design fidelity: the frame draws these three lines word for word, thresholds in the text (Figma 1096:28776 in 1095:28257); kept as drawn, not split into {count} values.
      lines: {
        under2: 'Under 2 dioptres: wear your own power',
        twoToFive: '2 to 5 dioptres: take 0.25 dioptre less',
        over5: 'Over 5 dioptres: take 0.5 dioptre less',
      },
    },
    // The shared line summary (ADR-0023): "1 pair · L −2.50 · R −3.00".
    units: { single: '1 lens', pair: '1 pair' },
    left: 'L', right: 'R',
  },
  cart: {
    title: 'Your Cart', empty: 'Your cart is empty',
    emptyBrowse: 'Shop now',
    addMoreForFreeship: 'Add more for free shipping', discover: 'Discover products',
    remove: 'Remove', removeLine: 'Remove {name}', removeAll: 'Remove all',
    giftLabel: 'Gift', powersFailed: 'We couldn’t load the lens powers. You can still tick, remove or order.',
    accessoryOptions: { volume: 'Volume', type: 'Type' },
    orderSummary: 'Order summary', shipping: 'Shipping', free: 'Free', total: 'Total',
    discount: 'Discount',
    unavailable: 'No longer available',
    unavailableNote: 'Unavailable items are not included in the total.',
    unavailableBlocksCheckout: 'Remove unavailable items to continue.',
    priceError: 'We couldn’t update your total. Please try again.',
    titleCount: 'Your Cart ({count})',
    selectAll: 'Select all ({count})', selectLine: 'Select {name}',
    subtotalCount: 'Subtotal ({count})',
    orderButton: 'Place order', savedBar: 'You save {amount}', retry: 'Try again',
    subtotalItems: { one: 'Subtotal ({count} item)', other: 'Subtotal ({count} items)' }, productDiscount: 'Product discount', voucherCode: 'Voucher ({code})',
    paymentDetails: 'Payment details', showDetails: 'Show payment details',
    voucher: {
      title: 'Vouchers', viewAll: 'View all',
      popupList: 'Offers for you', lastMissing: 'Spend {amount} more to use the last code',
      label: 'Voucher', placeholder: 'Enter a voucher code', apply: 'Apply', list: 'Available vouchers',
      minSpend: 'Orders from {amount}', expires: 'Valid until {date}',
      errors: {
        unknown: 'Code {code} doesn’t exist.',
        expired: 'Code {code} has expired.',
        memberOnly: 'Code {code} is for members. Sign in to use it.',
        minSpend: 'Your order doesn’t reach the minimum for {code} yet.',
      },
    },
  },
  // {amount} is a formatted price.
  freeship: { remaining: 'Spend {amount} more for free shipping', progress: 'Free shipping progress' },
  signInBanner: {
    title: 'Don’t miss out', body: 'Sign in to earn points and use your vouchers right away', action: 'Sign in',
  },
  /** The order success page (#206, #411). */
  orderSuccess: {
    title: 'Order placed!', orderCode: 'Order code:',
    copyCode: 'Copy order code', copied: 'Order code copied',
    track: 'Track order', continue: 'Continue shopping',
    support: {
      title: 'Vivimoon is by your side',
      body: 'Wear your lenses with peace of mind, backed by the Vivimoon specialist team',
      channels: { zalo: 'Zalo', facebook: 'Facebook', tiktok: 'TikTok', instagram: 'Instagram' },
    },
    loyalty: { explorePoints: 'Explore rewards', exploreTiers: 'Explore membership tiers' },
    more: 'You may also like',
  },
  qrPayment: {
    title: 'Payment', qrPlaceholder: 'QR code', expiresIn: 'Expires in', qrLabel: 'QR code for order {code}',
    scanTitle: 'Scan to pay', scanHint: 'Open any banking app and scan the code. Your order is confirmed automatically.',
    cancel: 'Cancel order', cancelTitle: 'Cancel this order?', cancelBody: 'The order will be cancelled and cannot be restored.', cancelKeep: 'Keep order', cancelled: 'Order cancelled', paid: 'Transfer complete',
    expiredTitle: 'This QR has expired',
    expiredBody: 'Your order is no longer held for a transfer. You can get a new QR.',
    newQr: 'Get a new QR', failed: 'Something went wrong. Please try again.',
    card: 'Order', recipient: 'Recipient', phone: 'Phone number', address: 'Address', shipping: 'Shipping',
    showMore: 'Show {n} more items', showLess: 'Show less',
  },
  checkout: {
    title: 'Checkout', recipient: 'Recipient name', phone: 'Recipient phone',
    loyaltyPhone: 'Loyalty phone', email: 'Email (optional)', line1: 'Street address',
    ward: 'Ward', province: 'Province / City',
    locations: {
      selectProvince: 'Select province / city', selectWard: 'Select ward',
      loadFailed: 'We could not load the list of places.', retry: 'Try again',
    },
    pay: 'Pay',
    success: 'Thank you! Your order is confirmed.', orderId: 'Order ID',
    contact: {
      title: 'Delivery details',
      recipientPlaceholder: "Enter the recipient's name", phonePlaceholder: "Enter the recipient's phone",
      loyaltyPhonePlaceholder: 'Enter your loyalty phone', emailPlaceholder: 'Get your order details by email',
      line1Placeholder: 'House number, street',
      note: 'Order note (optional)', notePlaceholder: 'E.g. deliver during office hours',
      // Read by the success page's confirmation line until the success ticket (#415) removes it.
      channels: { zalo: 'Zalo', sms: 'SMS', email: 'Email' },
    },
    shipping: { title: 'Delivery' },
    payment: {
      title: 'Payment',
      methods: {
        qr: { name: 'Scan QR to pay' },
        cod: { name: 'Cash on delivery (COD)' },
        ewallet: { name: 'MoMo e-wallet' },
      },
    },
    summary: {
      title: { one: 'Order ({count} item)', other: 'Order ({count} items)' },
      collapse: 'Collapse', expand: 'Show details',
    },
    errors: {
      required: 'Please enter this information', invalidEmail: 'Invalid email',
      invalidPhone: 'Enter a valid Vietnamese phone number',
      shippingRequired: 'Please choose a delivery option', paymentRequired: 'Please choose a payment method',
      orderFailed: 'Something went wrong placing your order. Please try again.',
    },
  },
  auth: {
    signInTitle: 'Sign in',
    password: 'Password', name: 'Full name',
    signInSubtitle: 'Sign in to earn points, track your orders and get offers just for Vivimoon members.',
    phone: 'Phone', phonePlaceholder: 'Enter your phone number', passwordPlaceholder: 'Enter your password',
    forgotPassword: 'Forgot your password?',
    noAccount: "Don't have an account?", signUpNow: 'Sign up now',
    submitSignIn: 'Sign in',
    otpCode: 'Verification code',
    // The password field's eye (#345), named for what a press will do.
    showPassword: 'Show password', hidePassword: 'Hide password',
    // The sign-in pop-up (spec #343). The legal line's two links are the Policy pages' (ADR 0032).
    legal: { before: 'By signing in, you agree to the Vivimoon ', terms: 'Terms of use', between: ' and ', privacy: 'Privacy policy', after: '.' },
    signedIn: 'Signed in', signInFailed: 'Sign-in failed',
    signInErrors: {
      wrongDetails: { one: 'Wrong phone number or password. {count} try left.', other: 'Wrong phone number or password. {count} tries left.' },
      locked: 'Too many wrong tries. Please try again after {time}.',
      failed: "We couldn't sign you in. Please try again.",
    },
    // The pop-up's sign-up step (frames 1219:27039, 1430:29144). The footer is as each width writes it (designer gap 3).
    signUp: {
      title: 'Sign up',
      subtitle: 'Create a free account for a 50K voucher on your first order, points for life and a birthday gift every year.',
      namePlaceholder: 'Enter your full name', passwordPlaceholder: 'Create a password',
      passwordRule: { one: 'At least {count} character, with letters and digits', other: 'At least {count} characters, with letters and digits' },
      submit: 'Sign up',
      footer: { desktop: 'No account yet?', mobile: 'Already have an account?' }, signIn: 'Sign in',
      legalBefore: 'By signing up, you agree to the Vivimoon ',
      phoneRegistered: 'This phone number already has an account. Please sign in.',
      failed: "We couldn't sign you up. Please try again.",
    },
    // The shared code step (frames 1219:29094, 1430:29308). `channels` names what the API reports.
    code: {
      title: 'Verify your phone number',
      sent: 'Enter the {length}-digit OTP sent by {channel} to {phone}',
      channels: { zalo: 'Zalo', sms: 'SMS' },
      changePhone: 'Change phone number',
      resendAfter: 'Resend code in', seconds: { one: '{count} second', other: '{count} seconds' },
      notReceived: "Didn't get a code?", resend: 'Resend code', or: 'or', viaSms: 'Get it by SMS',
      submit: 'Confirm',
      devCode: 'Test mode: your code is {code}',
      wrongCode: { one: 'Wrong OTP. {count} try left.', other: 'Wrong OTP. {count} tries left.' },
      // No frame draws the send lock (designer gap 7): one sentence in the red line, with the API's time.
      locked: 'Too many codes requested. Please try again after {time}.',
      failed: "We couldn't confirm the code. Please try again or resend it.",
      sendFailed: "We couldn't send a code. Please try again.",
    },
    // Complete profile, straight after a sign-up code (frames 1196:24767, 1430:29379).
    completeProfile: {
      title: 'Welcome to Vivimoon, {name}',
      subtitle: 'Add a few details to get a birthday gift and power suggestions that fit you. You can skip this and update it later.',
      dob: 'Birthday', gender: 'Gender', genders: { female: 'Female', male: 'Male', other: 'Other' },
      rx: 'Your power', leftEye: 'Left eye (L)', rightEye: 'Right eye (R)',
      skip: 'Skip', submit: 'Done',
      // No frame draws a failed save: one sentence in the red line.
      failed: "We couldn't save your details. Please try again or skip.",
    },
    // Welcome, the end of sign-up (frames 1196:24876, 1430:29436).
    welcome: {
      title: 'Welcome to Vivimoon, {name}!',
      intro: 'Your account is ready. Your welcome gifts are in your voucher wallet:',
      tier: 'Current member tier:',
      benefits: 'See benefits', shop: 'Shop now',
      // A failed wallet or tier read; no frame draws it.
      readFailed: 'Your gifts and tier could not be loaded just now.', wallet: 'Open your voucher wallet',
    },
    // Forgot password (frames 1219:27743, 1421:27442; not registered 1421:27768), then the code step, then a new password
    // (1219:28076, 1421:28417; mismatch 1421:28744). "Same as the old password" has no frame (designer gap 7).
    forgot: {
      backToSignIn: 'Back to sign in',
      title: 'Forgot password',
      intro: 'Enter the phone number you registered with and Vivimoon will send an OTP by Zalo so you can reset your password.',
      submit: 'Send OTP',
      helper: 'The OTP will be sent by Zalo to this phone number',
      noAccount: 'This phone number has no Vivimoon account.',
    },
    reset: {
      title: 'Create a new password',
      intro: 'Your new password must differ from the old one to keep your account safe.',
      password: 'New password', passwordPlaceholder: 'Enter a new password',
      confirm: 'Re-enter the new password', confirmPlaceholder: 'Re-enter the password',
      submit: 'Update password',
      mismatch: "The passwords don't match.",
      samePassword: 'The new password is the same as the old one. Please choose another.',
      failed: "We couldn't reset your password. Please try again.",
      done: 'Password reset!',
    },
    errors: {
      password: 'Use at least 8 characters',
      passwordRequired: 'Enter your password',
    },
  },
  // The account info page's gender and Default Rx words, left from the deleted welcome dialog.
  // The shared voucher ticket (frames 1196:24876 desktop, 1430:29436 mobile).
  voucherTicket: {
    minSpend: 'Orders from {amount}', anyOrder: 'Any order', code: 'Code {code}',
    expires: { one: 'Expires {count} day from today', other: 'Expires {count} days from today' },
    conditions: 'Conditions', expiresOn: 'Valid until {date}', close: 'Close', expiresAt: 'Expires at {time} on {date}',
    use: 'Use', walletExpiry: 'Valid until {date}',
    daysLeft: { one: '{count} day left', other: '{count} days left' },
    usedOn: 'Used on order #{code} · {date}', usedPill: 'Used', expiredPill: 'Expired',
    termsTitle: 'Voucher conditions', useNow: 'Use now',
  },
  account: {
    accountInfo: 'Account info',
    // The sidebar's profile card (frame 1293:27258).
    profileCard: { toNextTier: 'Spend {amount} more to reach {tier}' },
    title: 'My account',
    phone: 'Phone', email: 'Email', name: 'Full name', dob: 'Birthday', gender: 'Gender',
    personalInfo: 'Personal info', edit: 'Edit', cancel: 'Cancel', save: 'Save changes',
    // The edit screen (frames 1293:27490, 1352:25245); the gender words are complete profile's (auth.completeProfile.genders).
    editTitle: 'Edit your info',
    emailOptional: 'Email (optional)',
    birthdayOnce: 'Note: your birthday can be edited only once',
    birthdayLocked: 'Contact support if your birthday needs changing',
    saved: 'Your info was updated',
    // No frame draws a failed save: one sentence in the red toast.
    saveFailed: 'Could not save your info. Please try again.',
    errors: {
      nameRequired: 'Please fill this in',
      nameLength: 'Full name must be {min} to {max} characters',
      email: 'The email format is not valid',
      dobFuture: 'Birthday cannot be after today',
    },
  },
  /** The member tiers' settled names (gap list #311); data carries the id. */
  tiers: {
    thuong: 'Thường', vilenser: 'Vilenser', 'vip-vilenser': 'Vip Vilenser', 'svip-vilenser': 'SVip Vilenser',
  } satisfies Record<Tier, string>,
  accountMenu: {
    greeting: 'Hello,',
    toNextTier: 'Spend {amount} more to reach {tier}',
    topTier: 'You are {tier}',
    birthdayTitle: 'Birthday treat',
    birthdayBody: 'Add your birthday to get a birthday gift for your tier – up to 50% off or a free pair of lenses.',
    addBirthday: 'Add now',
    // One name per Account Menu row (features/account-menu/rows.ts).
    rows: {
      'account-info': 'Account info', orders: 'Order history', vouchers: 'Voucher wallet', addresses: 'Address book', favorites: 'Favorites',
      'change-password': 'Change password', 'sign-out': 'Sign out',
    },
    failed: 'We could not load your tier and vouchers.',
    retry: 'Try again',
    signOut: {
      title: 'Sign out?',
      body: 'You will need to sign in again to see your orders, voucher wallet and tier benefits',
      cancel: 'Cancel',
      confirm: 'Sign out',
      done: 'Signed out',
      failed: 'We could not sign you out. Please try again.',
    },
    /** The change-password pop-up (frames 1294:27665, 1352:25462). The helper, "Forgot password?", the eye's names, the same-password line and the lock's line are `auth`'s: see `changePasswordDict`. */
    changePassword: {
      title: 'Change password',
      intro: { one: 'Password must be at least {count} character, with letters and digits.', other: 'Password must be at least {count} characters, with letters and digits.' },
      current: 'Current password', next: 'New password', repeat: 'Repeat new password',
      mismatch: 'The passwords do not match',
      wrong: 'Wrong password. Please try again',
      failed: 'We could not change your password. Please try again.',
      submit: 'Update password',
      done: 'Password changed',
    },
    tierUp: 'Congratulations, you have reached {tier}',
  },
  orders: {
    title: 'Order history', buyAgain: 'Buy again',
    display: { pending: 'Pending confirmation', packing: 'Packing', shipping: 'Shipping', delivered: 'Delivered', cancelled: 'Cancelled', returned: 'Returned' },
    tabsLabel: 'Filter by status', allTab: 'All', tabLabel: '{label} ({count})',
    empty: { title: 'You have no orders yet', text: 'Discover authentic Korean lenses and place your first order.', shop: 'Shop now' },
    card: {
      code: 'Order #{code}', placedOn: 'Placed on {date}', items: { one: '{count} item', other: '{count} items' },
      showMore: { one: 'Show {count} more item', other: 'Show {count} more items' },
      total: 'Total:', details: 'View details', detailsShort: 'Details',
    },
    cancel: {
      action: 'Cancel order', actionShort: 'Cancel',
      title: 'Cancel order #{code}?', intro: 'Please tell Vivimoon why you want to cancel the order:',
      reasons: { 'change-product': 'I want to change the product / power', 'change-address': 'I want to change the delivery address or phone number', duplicate: 'Ordered by mistake / ordered twice', 'better-price': 'I found a better price elsewhere', other: 'Other reason' },
      noteLabel: 'Enter the other reason', notePlaceholder: 'Enter your reason (up to 200 characters)', noteCount: '{count}/{max}', noteRequired: 'Please fill this in',
      refund: 'Orders paid by QR/MoMo are refunded to your account within 3–5 working days.',
      keep: 'Keep order', confirm: 'Cancel order', done: 'Order #{code} cancelled',
      errors: { conflict: 'This order can no longer be cancelled. Please reload the page.', not_found: 'We could not find this order.', failed: 'Could not cancel the order. Please try again.' },
    },
    received: {
      action: 'I received my order', actionShort: 'Received',
      errors: { conflict: 'This order can no longer be confirmed. Please reload the page.', not_found: 'We could not find this order.', failed: 'Could not confirm. Please try again.' },
    },
    buyAgainLeftOut: { one: '{count} item is sold out and was not added', other: '{count} items are sold out and were not added' },
  },
  favorites: {
    title: 'Favorites', empty: 'You have no favorites yet.',
    add: 'Add to favorites', addNamed: 'Add {name} to favorites', saveFailed: 'Could not save your favorite. Please try again.',
  },
  /** Quick-add (spec #384, 1095:20870, 1127:1444): its title on both widths and the desktop "Xem chi tiết" button. */
  quickAdd: { title: 'Quick add to cart', details: 'View details' },
  /** The return policy. `terms` is the one string that states the period and the lenses it covers — every surface that mentions the policy reuses it. */
  returnPolicy: {
    terms: 'Free 1-for-1 exchange within 15 days of delivery, for moisture-lock and breathable lenses',
  },
  search: {
    title: 'Search results for “{q}”',
    field: { label: 'Search words', placeholder: 'Search lenses and articles…', clear: 'Clear the words' },
    tabsLabel: 'Filter results by kind', tabLabel: '{label} ({count})',
    tabs: { all: 'All', lens: 'Lenses', blog: 'Articles' },
    empty: {
      title: { all: 'No results found', lens: 'No matching lenses found', blog: 'No matching articles found' },
      text: 'Check the spelling or try fewer words, such as a lens name (Sandkiss, Olive Air) or an article topic (storing lenses, putting a lens in).',
      shop: { desktop: 'SEE ALL LENSES', mobile: 'Shop now' },
    },
    popularKeywords: 'Popular keywords', suggested: 'You may like',
    resultsFor: 'Results for “{q}”',
    panel: {
      back: 'Back', recent: 'Recent searches', clearRecent: 'Clear all', removeRecent: 'Remove “{q}” from recent searches', bestSellers: 'Best sellers',
      suggestedKeywords: 'Suggested keywords', count: { one: '{count} result', other: '{count} results' }, fill: 'Put “{q}” in the search field', article: 'Article',
      nothing: 'No suggestions',
      failed: 'Could not load suggestions. Press Enter to search.',
    },
  },
  /** The quiz card (spec #365): its intro as each frame writes it, per look and width. Questions and options are the read's. */
  quiz: {
    eyebrow: 'Quick advice',
    title: 'Can’t pick a lens yet?',
    intro: {
      section: 'Just answer the {count} questions below and Vivimoon will suggest lenses that suit you',
      card: 'Just {count} questions to find your lenses',
      /** A phone writes one intro for both looks. */
      mobile: 'Answer {count} questions right here and the list filters itself to suit you',
    },
    close: 'Close the quiz',
  },
  vouchers: {
    title: 'Voucher Wallet',
    tabsLabel: 'Filter vouchers by status', tabLabel: '{label} ({count})',
    tabs: { available: 'Available', used: 'Used', expired: 'Expired' },
    code: {
      label: 'Voucher code',
      desktop: { placeholder: 'Enter a discount code', button: 'Save voucher' },
      mobile: { placeholder: 'Enter a voucher code', button: 'Save' },
      errors: { not_found: 'This code does not exist or has expired', conflict: 'This code is already in your wallet' },
    },
    /** The green toast of a saved code, and the red one for any other failure of the save. */
    saved: 'Code {code} saved to your Voucher Wallet', saveFailed: 'Could not save the code. Please try again.',
    empty: {
      title: 'Your Voucher Wallet is empty', desktopText: 'You have no vouchers yet',
      mobileText: 'Welcome vouchers, tier rewards and birthday gifts will arrive in your wallet automatically.', shop: 'Shop now',
    },
    pickedLater: 'The voucher will be picked for you at checkout',
  },
  orderDetail: {
    title: 'Order', placedOn: 'Placed on', status: 'Order status',
    receivedStep: 'Received', placedStep: 'Order placed', paidStep: 'Paid', paidStepOpen: 'not done yet',
    lineItems: 'Items',
    delivery: 'Delivery details', recipient: 'Recipient', phone: 'Phone number', address: 'Address',
    shippingMethod: 'Shipping method', shippingMethods: { standard: 'Standard delivery', express: 'Express delivery' }, carrierTrackingCode: 'Carrier tracking code',
    salesChannel: 'Platform',
    return: {
      action: 'Return', title: 'Return', text: 'Please contact Vivimoon support to arrange your return.',
      hotline: 'Hotline', zalo: 'Chat on Zalo',
    },
  },
  tracking: {
    eyebrow: 'Orders', title: 'Track your order',
    subtitle: 'Enter your phone number to see your total spend, your current member tier and the privileges waiting for you',
    code: 'Order code / Carrier tracking code', placeholder: 'Enter your order code, e.g. #VV001234',
    helper: 'Your order code is sent by email or SMS when you place the order, e.g. #VV001234',
    submit: 'Look up', submitDesktop: 'Look up order',
    idle: 'Enter an order code to see the result.',
    notFoundTitle: 'Order not found',
    notFoundBody: 'This order code does not exist. Please check the code again or contact Vivimoon support for help.',
    contactSupport: 'Contact support',
    openOrder: 'View order details', openOrderDesktop: 'Order details',
  },
  loyaltyLookup: {
    eyebrow: 'vivimoon members', title: 'Check your member tier',
    subtitle: 'Enter your phone number to see your total spend, your current member tier and the privileges waiting for you',
    submit: 'Look up', helper: 'We will send a code to this phone number to verify it',
    failed: "We couldn't look that up. Please try again.",
    result: 'Lookup result', greeting: 'Hello', greetingNamed: 'Hello, {name}',
    card: { name: 'Name', phone: 'Phone number', memberSince: 'Member since' },
    totalSpend: 'Total spend', toNext: '{amount} more to reach {tier} — {benefit}',
    updatedAt: 'Updated at {time} · {date}', reload: 'Reload',
    reloadFailed: "We couldn't reload this. Please try again.",
  },
  // "Points" as in the frames' Vietnamese, until the designer renames them (#422).
  loyaltyClub: {
    reasons: {
      title: 'Why join Vivimoon Club?',
      points: { title: 'Earn points automatically', body: 'You become a member as soon as an order is delivered — no sign-up needed' },
      discount: { title: 'A discount on every order', body: '5% – 15% off every order by member tier, taken off automatically at checkout' },
      birthday: { title: 'A birthday gift every year', body: 'A privilege on 01 pair of 6-month lenses: 20% off, 50% off or free' },
      lifetime: { title: 'Yours for life', body: 'Points add up under your phone number for life' },
    },
    tiers: {
      title: 'All member tiers', subtitle: 'Move up and enjoy a range of attractive privileges as you shop at Vivimoon',
      minSpend: 'Minimum spend (*)', footnote: '(*) Total spend counted by phone number',
      discount: 'Off every order', discountNote: 'Taken off automatically in the cart',
      birthday: 'Birthday offer', birthdayNote: 'For 01 pair of 6-month lenses',
      birthdayPercent: '{percent}% off', birthdayOffers: { general: 'The general programme', free: 'Free' },
    },
    banner: {
      title: 'Become a Vivimoon member',
      body: 'All it takes is your first delivered order — your phone number becomes your member card automatically, adding up for life.',
      shop: 'Place your first order', lookUp: 'Check your tier',
    },
    moments: { title: 'Vivimoon moments', subtitle: 'Sparkling moments of Vilensers with Vivimoon' },
    testimonials: { title: 'What members say' },
    faq: { title: 'FAQ – Frequently asked questions' },
  },
  addressBook: {
    title: 'Address book', open: 'Choose from saved addresses', openShort: 'Choose a saved address', close: 'Close',
    recipient: 'Recipient', phone: 'Phone number', address: 'Address',
    defaultBadge: 'Default address', defaultBadgeShort: 'Default',
    edit: 'Edit', use: 'Use', add: 'Add address', addNow: 'Add an address now', empty: 'You have no saved addresses',
    editTitle: 'Edit address', setDefault: 'Set as default address', remove: 'Delete address',
    saveEdit: 'Save changes', saveNew: 'Save address', loadFailed: 'Could not load your address book.', retry: 'Try again',
    applied: 'Applied the address of {name}', added: 'New address added', saved: 'Changes saved',
    refused: 'Not possible: the address book is full or this is the default address.', removed: '1 address deleted from the list', failed: 'Something went wrong. Please try again.',
  },
  addresses: {
    title: 'Address book', listLabel: 'Saved addresses',
    add: 'Add address', addMobile: 'Add a new address', addTitle: 'Add a new address',
    cancel: 'Cancel', addSubmit: 'Add address', selectProvinceShort: 'Select province',
    deleteConfirm: { title: 'Delete this address?', body: 'The address of {name} will be removed from your address book. This cannot be undone.', cancel: 'Cancel' },
    limitReached: 'You have reached the limit of {limit} addresses',
    empty: {
      title: 'You have no saved addresses',
      desktopText: 'Save an address to check out faster',
      mobileText: 'Save an address to check out faster – pick it again with one tap at checkout.',
    },
    edit: 'Edit', setDefault: 'Set as default',
    defaultBadge: 'Default address', defaultBadgeShort: 'Default',
    toasts: { added: 'Address added', saved: 'Address updated', defaultSet: 'Default address set' },
    failed: 'Could not set the default address. Please try again.',
  },
  footer: {
    support: 'Support', returnsPolicy: 'Returns policy', shippingPolicy: 'Shipping policy',
    allPolicies: 'See all policies', allStores: 'See all stores',
    contact: 'Contact', socialTitle: 'Social media',
    social: { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok' },
    licence: 'Licence issued by: {issuer}',
    badge: 'Registered with the Ministry of Industry and Trade',
  },
  support: {
    hub: {
      heroTitle: 'What can Vivimoon help you with?',
      heroSubtitle: 'Type your question, or start from what first-time wearers ask most.',
      searchLabel: 'Search questions',
      searchPlaceholder: 'What are you wondering about?',
      commonSearches: 'Commonly asked',
      featuredTitle: 'What newcomers ask',
      seeDetail: 'See details',
      seeAllFaq: 'SEE ALL FREQUENTLY ASKED QUESTIONS',
      /* Measured against the real filter, not translated from the Vietnamese list:
         these are entry points, and one that lands on "no questions match" is worse
         than one fewer. `returns` matched nothing and `prescription` matched the
         account answer — both words appear only inside full answers, which the search
         deliberately does not read. */
      chips: ['wearing lenses', 'delivery', 'return', 'payment'],
    },
    /* PROVISIONAL — owner: Vivimoon. The policy windows below (15 days, 30 days,
       300.000₫) are plausible rather than confirmed. */
    service: {
      topicsTitle: 'Pick the topic you need',
      policiesTitle: 'Policies at a glance',
      trackingTitle: 'Track your order',
      contactTitle: 'Still need a person?',
      contactSubtitle: 'Vivimoon answers during business hours, Monday to Saturday.',
      channels: {
        hotline: 'Hotline',
        email: 'Email',
        facebook: 'Facebook',
        instagram: 'Instagram',
      },
      policies: {
        shipping: { title: 'Delivery & shipping fees', body: '1–2 working days in the city, 3–5 to other provinces. Free shipping on orders from 300.000₫.' },
        returns: { title: 'Returns', body: 'Free 1-for-1 exchange within 15 days of delivery, for moisture-lock and breathable lenses.' },
        warranty: { title: 'Warranty', body: 'Manufacturing defects are replaced within 30 days, with a photo of the seal and blister.' },
        payment: { title: 'Payment', body: 'Bank transfer, e-wallet, domestic and international cards, or cash on delivery.' },
      },
    },
    /* A Topic's name is chrome, so it lives here and gets the parity the `Dictionary`
       type gives UI copy; the fixtures carry only the slug. */
    topics: {
      'nguoi-moi-deo-lens': 'New to lenses',
      'chon-lens-va-do-can': 'Choosing lenses & power',
      'don-hang-va-thanh-toan': 'Orders & payment',
      'giao-hang': 'Delivery',
      'doi-tra-va-bao-hanh': 'Returns & warranty',
      'tai-khoan-va-uu-dai': 'Account & offers',
    },
    guide: {
      updatedOn: 'Updated',
      stepsLabel: 'Steps',
      beforeYouStart: 'Before you start',
      safety: 'When to stop',
      suggested: 'Suggested lenses',
      viewCollection: 'See all',
      related: 'Read next',
      feedbackQuestion: 'Did this guide help?',
      feedbackYes: 'YES',
      feedbackNo: 'NOT YET',
      feedbackThanks: 'Thanks for telling us.',
      feedbackError: 'That did not register. Please try again.',
    },
    faq: {
      title: 'Frequently asked questions',
      allTopics: 'All',
      topicNav: 'Help topics',
      answerLinks: 'Read more',
      searchLabel: 'Search questions',
      searchPlaceholder: 'What are you wondering about?',
      noResults: 'No questions match that search',
      noneInTopic: 'No questions under this topic yet',
      clearSearch: 'See all questions',
      resultsFor: 'Results for',
    },
  },
  /* Home, the splash (ADR-0033): its text as the frames write it. `home` above is Products Home's. */
  homeSplash: {
    heading: 'Vivimoon',
    brandStory: { title: 'Our story', body: 'Vivimoon’s journey to celebrate the beauty in every gaze' },
    products: { title: 'Products', body: 'A lens collection in every style, so you shine with confidence in every moment' },
    explore: 'Explore now',
  },
  /* The pages the header and footer link to before they are designed (spec #326). */
  emptyPages: {
    stores: 'Stores / showroom',
    promotions: 'Promotions policy',
    complaints: 'Complaints & resolution',
    accessories: 'Accessories',
    terms: 'Terms of use',
    privacy: 'Privacy policy',
  },
  /* Keyed by the ids in `lib/products/accessory-categories.ts`. */
  accessoryCategories: {
    'lens-solution': 'Lens solution',
    'eye-drops': 'Eye drops',
    'case-and-tools': 'Cases & tools',
  } satisfies Record<AccessoryCategoryId, string>,
  notFound: {
    title: 'We cannot find that page',
    body: 'The link may be out of date, or the page may have moved. Everything else is still here.',
    back: 'Back to the storefront',
  },
  errorPage: {
    title: 'Something went wrong',
    body: 'That is on us, not you. Trying again often clears it.',
    retry: 'Try again',
    back: 'Back to the storefront',
  },
};

export type Dictionary = typeof en;
