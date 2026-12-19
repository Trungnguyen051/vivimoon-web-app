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
      materials: { moisture: 'Moisture-lock lenses', breathable: 'Breathable lenses' },
    },
  },
  common: { shopNow: 'Shop Now', seeMore: 'See more', addToCart: 'Add to cart', buyNow: 'Buy now', search: 'Search...', decreaseQty: 'Decrease quantity', increaseQty: 'Increase quantity', menu: 'Menu', goToSlide: 'Go to slide',
    previous: 'Previous', next: 'Next', previousSlide: 'Previous slide', nextSlide: 'Next slide',
    mainNav: 'Main navigation', breadcrumb: 'Breadcrumb', rating: 'Rating', outOf: 'of', image: 'Image', close: 'Close' },
  announcement: {
    freeShipping: 'FREE SHIPPING ON ORDERS FROM 300.000₫',
    authentic: 'AUTHENTIC KOREAN LENSES',
    licensed: 'LICENSED BY THE MINISTRY OF HEALTH',
  },
  collection: {
    newArrivals: 'New Arrivals', bestsellers: 'Bestsellers', sale: 'Sale',
    colored: 'Colored Lenses', daily: 'Daily Lenses', allLenses: 'All Lenses',
    beginnerFriendly: 'Beginner-Friendly Lenses',
    productsLabel: 'products', noResults: 'No products match your filters.', showAll: 'Show all products',
    card: { lines: { moisture: 'Moisture-lock', breathable: 'Breathable' }, details: 'Details' },
    rx: {
      pair: 'L {left} / R {right}', same: 'L & R {power}', chip: 'Power: {rx}',
      count: '{n} / {total} lenses in stock in both your powers',
      noResults: 'No lens is in stock in your pair of powers ({rx}).', clear: 'Remove the power filter',
    },
    filtering: 'Filtering:', removeFilter: 'Remove filter {name}',
    imageView: 'View:',
    quizCard: {
      title: 'Not sure which one to pick?',
      body: '{count} questions · 30 seconds. Vivimoon suggests lenses that suit your eyes, style and wearing time.',
      cta: 'Take the lens quiz', revisit: 'See your picks again',
    },
  },
  home: {
    moments: {
      title: 'Lens for every moment',
      viewAll: 'VIEW ALL PRODUCTS',
      party: 'Parties', gradPhotos: 'Grad photos', wedding: 'Wedding / Bride',
    },
    quiz: {
      eyebrow: 'FIND THE LENS THAT FITS YOU',
      title: 'Not sure which lens to pick?',
      subtitle: 'Answer a few quick questions and Vivimoon will suggest the right lens for you',
      cta: 'Take the 30-second quiz',
      socialProof: '{count} people have found lenses that fit',
      steps: [
        { id: 'experience', prompt: 'Have you worn lenses before?', options: ['Never', 'A few times', 'Often'] },
        { id: 'look', prompt: 'What look are you going for?', options: ['Natural', 'Bigger eyes', 'Striking'] },
        { id: 'duration', prompt: 'How long do you wear them each time?', options: ['All day', '4–6 hours', 'Special occasions'] },
      ],
    },
    makeup: {
      title: 'Lens for every makeup look',
      viewAll: 'VIEW ALL PRODUCTS',
      natural: 'Fresh & natural', pink: 'Pink-tone makeup', orange: 'Orange-tone makeup', smoky: 'Western tone / Smoky eyes',
    },
    shopByFilter: {
      title: 'What lens are you looking for?',
      viewAll: 'VIEW ALL PRODUCTS',
      colors: { brown: 'Brown', black: 'Black', gray: 'Gray', vivid: 'Standout colors', clear: 'Clear' },
      durations: { daily: '1-day lenses', threeMonth: '3-month lenses', sixMonth: '6-month lenses' },
    },
    knowledge: {
      title: 'Knowledge',
      viewAll: 'View all',
    },
    /* Mock copy, like the catalog fixtures: the design's bodies were truncated in the
       wireframe metadata, so these say what each badge promises without inventing a
       policy specific. Vivimoon's final strings replace them here (#53). */
    trust: {
      authentic: { title: 'Guaranteed 100% authentic', body: 'Imported through official channels, with documentation of origin.' },
      consult: { title: 'Free consultation', body: 'Our team helps you pick the right power and colour.' },
      returns: { title: '30-day returns', body: 'Not quite right? Returns are quick and simple.' },
      express: { title: 'Express delivery', body: 'Orders are packed and dispatched the same day.' },
    },
    tv: {
      title: 'VIVIMOON TV',
      more: 'EXPLORE MORE',
      items: [
        { id: 'hazel', title: 'Moisture-lock prescription lens, honey brown, 1 month', tags: ['1 month', 'Prescription'], href: '/product/hazel-monthly-colored' },
        { id: 'mystic', title: 'Mystic Violet daily lens, smoky purple', tags: ['1 day', 'Prescription'], href: '/product/mystic-daily-colored' },
        { id: 'aqua', title: 'Aqua Daily clear lens, all-day moisture', tags: ['1 day', 'Prescription'], href: '/product/aqua-daily-clear' },
        { id: 'torica', title: 'Torica 6-month prescription lens for dry eyes', tags: ['6 months', 'Prescription'], href: '/product/torica-6month-clear' },
      ],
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
    cta: 'About Vivimoon',
  },
  filters: {
    productLine: 'Lens type', replacement: 'Expiry', color: 'Color', sort: 'Sort', clear: 'Clear filters',
    colors: { brown: 'Brown', black: 'Black', gray: 'Gray', violet: 'Violet' },
    productLines: { trongSuot: 'Clear', coMau: 'Colored', vanNhu: 'Glitter' },
    replacements: { daily: '1 day', monthly: '1 month', threeMonth: '3 months', sixMonth: '6 months' },
    sorts: { newest: 'Newest', 'price-asc': 'Price: low to high', 'price-desc': 'Price: high to low', bestselling: 'Best selling', match: 'Best match' },
    sidebar: {
      title: 'Filters', clearAll: 'Clear all', lensLine: 'Lens line', diameter: 'Diameter (DIA)', makeupStyle: 'Makeup style',
      series: 'Collection', occasion: 'Occasion', price: 'Price range', priceFrom: 'From ₫', priceTo: 'To ₫',
      compareLines: 'Compare the 2 lens lines',
      materialNotes: {
        moisture: 'Water Grip moisture lock · suits sensitive, dry eyes · 1 day / 1 month / 6 months',
        breathable: '100% Silicone Hydrogel · 5× the oxygen · suits long wear · 3 / 6 months',
      },
      makeupStyles: { natural: 'Fresh natural', pink: 'Pink tones', orange: 'Orange tones', smoky: 'Western / Smoky eye' },
      seriesNames: { lenspresso: 'Lenspresso - breathable tinted', eyeconic: 'Eyeconic - big baby eyes', clear: 'Clear lenses' },
      occasions: { graduation: 'Yearbook', wedding: 'Wedding', party: 'Party', date: 'Date', travel: 'Travel', photoshoot: 'Photoshoot' },
      pricePresets: { 'under-200k': 'Under 200K', '200k-300k': '200K – 300K', 'over-300k': 'Over 300K' },
      sortBy: 'Sort: {sort}', showing: 'Showing {shown} / {total} products', loadMore: 'See more products',
      // The pinned Default Rx block (#196).
      yourRx: {
        title: 'Your power', subtitle: 'Show only lenses stocked in each eye’s power', enter: 'Enter power', choose: 'Choose power',
        listTitles: { left: 'Left eye (L) power', right: 'Right eye (R) power' },
        step: 'Steps of {fine}', stepCoarse: 'Steps of {fine} · {coarse} below {below}',
        autoNote: 'Updates once both eyes are chosen', guide: 'Not sure of your power? How to read a prescription',
      },
    },
  },
  reviews: {
    title: 'Customer reviews', summary: '{n} reviews · {p}% with real photos', outOf5: 'out of 5',
    subRatings: { comfort: 'Comfort', colorMatch: 'Color true to photos', easeOfWear: 'Easy to wear' },
    write: 'Write a review', filters: 'Filter reviews', all: 'All', withMedia: 'Photos/videos ({n})',
    tags: { sensitiveEyes: 'Sensitive eyes', allDay: 'All-day wear', beginner: 'First-time wearers', myopic: 'Short-sighted' },
    bought: 'Bought {variant}', helpful: 'Helpful ({n})', seeAll: 'See all {n} reviews',
    noMatch: 'No reviews here yet.', photo: 'Review photo {n}', video: 'Review video',
    helpfulFailed: 'Couldn’t save your vote. Please try again.',
  },
  // "Write a review" on the product page: which order to review, or why there's none.
  reviewPicker: {
    title: 'Which order are you reviewing?',
    subtitle: 'You’ve received this lens more than once. Pick the order this review is about.',
    order: 'Order {code}',
    notYet: 'You need to buy and receive this product to review it.',
    myOrders: 'View my orders',
    failed: 'Couldn’t check your orders. Please try again.',
  },
  pdp: {
    specs: 'Specifications', related: 'You might also like', reviews: 'Reviews',
    material: 'Material', waterContent: 'Water content', baseCurve: 'Base curve',
    diameter: 'Diameter', graphicDiameter: 'Graphic diameter', origin: 'Origin',
    color: 'Color', quantity: 'Quantity',
    noReviews: 'No reviews yet.',
    reviewSource: { shopee: 'Shopee', tiktok: 'TikTok', vivimoon: 'Vivimoon' },
    badges: { new: 'New', bestseller: 'Bestseller', sale: 'Sale' },
    buyAs: 'Buy as',
    unitOptions: { single: '1 lens (one eye)', pair: '1 pair (both eyes)' },
    perUnit: { single: '/ lens', pair: '/ pair' },
    replacementOnly: 'Only available as {r}',
    stockLeft: { single: 'lens · {count} left', pair: 'pair · {count} left' },
    sold: '{n} sold', allLenses: 'Lenses', lensesOf: '{r} lenses',
    promos: { firstOrder: '30K off your first order', gift: 'Free Kits Yêu Mắt with any 6-month lens', freeship: 'Free shipping from 300K' },
    comfort: {
      title: 'Comfort when worn', why: 'Why does it feel soft?',
      waterContent: 'Water content', wearHours: 'Wear up to', wearHoursValue: '{n} hrs/day',
      sensitiveEyes: 'Sensitive eyes', suitable: 'Suitable', notSuitable: 'Not ideal',
    },
    trust: { authentic: 'Genuine Korean lenses', license: 'Licensed by the Ministry of Health', refund: 'Refund if it is not comfortable' },
    faq: { title: 'Quick answers for first-timers', guide: 'See the put-in, take-out and care guide' },
    videos: {
      title: 'Lenses on real eyes', subtitle: 'Makeup and review videos from customers', more: 'See Vivimoon TV',
      views: '@vivimoon.official · {n} views', play: 'Play video: {title}',
    },
    bundle: {
      title: 'Buy together and save', subtitle: 'Shoppers who buy this lens often add',
      total: 'Bundle total', totalSome: 'Total', add: 'Add the whole bundle to cart', addSome: 'Add to cart',
    },
  },
  rx: {
    power: 'Power', guide: 'How to choose your power',
    leftEye: 'Left eye (L)', rightEye: 'Right eye (R)', sameAsLeft: 'Same as left eye',
    noPower: 'No power',
    zeroHint: "You've picked lenses with no power. If you're short-sighted, choose your own power.",
    unsureHint: 'Not sure of your power? Choose "No power" or chat with Vivimoon for advice.',
    singleNote: 'Lenses are sold one at a time — buy 2 to make a pair.',
    pairHint: 'Pick a power for each eye. Same power in both? Choose "Same as left eye" in the Right eye box.',
    // The shared line summary (ADR-0023): "1 pair · L −2.50 · R −3.00".
    units: { single: '1 lens', pair: '1 pair' },
    left: 'L', right: 'R',
  },
  cart: {
    title: 'Your Cart', empty: 'Your cart is empty', subtotal: 'Subtotal',
    emptyBody: 'Explore soft, natural Korean lenses - or let Vivimoon suggest some for you.', emptyBrowse: 'Explore lenses',
    checkout: 'Checkout', remove: 'Remove',
    accessoryOptions: { volume: 'Volume', type: 'Type' },
    orderSummary: 'Order summary', shipping: 'Shipping', free: 'Free', total: 'Total',
    discount: 'Discount', bundleSaving: 'Bundle saving',
    unavailable: 'No longer available',
    unavailableNote: 'Unavailable items are not included in the total.',
    unavailableBlocksCheckout: 'Remove unavailable items to continue.',
    priceError: 'We couldn’t update your total. Please try again.',
    eyes: { left: 'Left eye', right: 'Right eye' },
    tierDiscount: 'Orders from {threshold}',
    pointsRow: 'Reward points', pointsPrompt: 'Sign in to use {points} points & earn {earn} more',
    titleCount: 'Your Cart ({count})', continueShopping: 'Continue shopping', continueShort: 'Shop more',
    selectAll: 'Select all ({count})', selectLine: 'Select {name}', nothingSelected: 'Select at least one item to check out.',
    gift: 'Gift: {name}', giftWith: 'Gift: {name} (with {product})',
    giftRows: { product: '6-month lens gift', spendTier: 'Gift on orders from {threshold}' },
    moveToFavorites: 'Move unselected items to Favorites', movedToFavorites: 'Moved {count} item(s) to Favorites',
    subtotalCount: 'Subtotal ({count})', voucherRow: 'Voucher {code}',
    saved: 'You save {amount} · VAT included', vatIncluded: 'VAT included',
    proceed: 'Proceed to checkout', paymentMethods: 'Accepted payment methods',
    payments: { cod: 'Cash on delivery', transfer: 'Bank transfer / QR', ewallet: 'E-wallet' },
    voucher: {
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
  // Spend Tiers (GLOSSARY.md): {amount}, {threshold} and {value} are formatted prices.
  spendTier: {
    remaining: {
      freeShipping: 'Spend {amount} more for free shipping',
      gift: 'Spend {amount} more for a free lens case',
      discount: 'Spend {amount} more to get {value} off',
    },
    caption: {
      freeShipping: 'Free shipping on orders from {threshold}',
      gift: 'A free lens case on orders from {threshold}',
      discount: '{value} off orders from {threshold}',
    },
    allReached: 'You have every reward: free shipping, a free lens case and money off',
    // "You've got free shipping & a free lens case!" before what is left to the next tier.
    reached: 'You’ve got {rewards}!', and: ' & ',
    rewards: { freeShipping: 'free shipping', gift: 'a free lens case', discount: '{value} off' },
    // Under the bar: each tier's threshold and reward, "300K · Freeship".
    marks: { freeShipping: 'Free shipping', gift: 'Free case', discount: '{value} off' },
    upsell: { freeShipping: 'Add more for free shipping', gift: 'Add more for a free lens case', discount: 'Add more to get {value} off' },
    upsellDone: 'You may also need',
  },
  miniCart: {
    title: 'Cart ({count})', close: 'Close cart',
    added: 'Added {item} to your cart', addedMany: 'Added {count} items to your cart',
    upsell: 'Add these for free shipping', addItem: 'Add {name} to cart',
    note: 'Shipping and vouchers are applied at checkout', viewCart: 'View cart',
  },
  /** The order success page (#206). */
  orderSuccess: {
    title: 'Order placed!', orderCode: 'Order code:',
    copyCode: 'Copy order code', copied: 'Order code copied',
    sentVia: 'Your confirmation was sent via {channel} to {contact}.', sentViaChannel: 'Your confirmation was sent via {channel}.', lookupHint: 'Use the order code to look your order up any time.',
    track: 'Track order', continue: 'Continue shopping',
    guest: {
      title: 'You just earned {points} points',
      body: 'Your points are held against {phone}. Create an account to use them, get a 30K voucher for next time and see your order history.',
      zalo: 'Continue with Zalo', google: 'Google', otp: 'Use phone (OTP)',
    },
    member: { earned: 'You earned +{points} points', total: 'You earned +{points} points, {total} in total', link: 'See your points' },
    info: {
      title: 'Order details', recipient: 'Recipient', address: 'Deliver to', shipping: 'Delivery',
      eta: 'arrives {date}', payment: 'Payment', total: 'Total paid', gifts: 'Gifts',
    },
    methods: { qr: 'Bank transfer', cod: 'Cash on delivery', ewallet: 'E-wallet' },
    paymentStatus: { paid: 'Received', pending: 'Awaiting payment', expired: 'Payment expired' },
    reads: {
      title: 'Get ready for your first wear', subtitle: 'Read while your lenses are on the way – 3 minutes is enough',
      video: 'Video {duration}', article: 'Article · {minutes} min',
    },
  },
  qrPayment: {
    title: 'Scan to pay', subtitle: 'Open any banking app and scan the code. Your order is confirmed automatically.',
    expiresIn: 'QR expires in', qrLabel: 'VietQR code for order {code}', saveQr: 'Save QR image',
    bank: 'Bank', accountNumber: 'Account number', accountHolder: 'Account holder', amount: 'Amount',
    reference: 'Transfer reference', copy: 'Copy {label}', copied: '{label} copied',
    note: 'Please keep the transfer reference unchanged so we can confirm it automatically in 1–2 minutes. Your order is held for {n} minutes.',
    switchToCod: 'Switch to COD', paid: "I've made the transfer",
    expiredTitle: 'This QR has expired',
    expiredBody: 'Your order is no longer held for a transfer. Pay on delivery instead, or get a new QR.',
    newQr: 'Get a new QR', failed: 'Something went wrong. Please try again.',
    order: 'Order #{code}', awaiting: 'Awaiting payment', expired: 'Payment expired',
    total: 'Total', deliverTo: 'Deliver to: {address}', help: 'Having trouble? Chat with Vivimoon',
  },
  checkout: {
    shipping: {
      title: 'Delivery', pending: 'Enter your address to see the delivery option.',
      day: '{n} day', days: '{n} days', arrivesBy: 'Estimated arrival {date}', free: 'Free',
      failed: 'We could not quote delivery just now. Try again to place your order.',
    },
    title: 'Checkout', recipient: 'Full name', email: 'Email (optional)', line1: 'Street address',
    ward: 'Ward', district: 'District', province: 'Province / City',
    phone: 'Phone', placeOrder: 'Place order', placeOrderTotal: 'Place order · {total}',
    success: 'Thank you! Your order is confirmed.', orderId: 'Order ID',
    signInPrompt: {
      title: 'Have an account? Sign in to fill in your address & use your points',
      optional: 'Optional - you can still order right away',
      google: 'Google', zalo: 'Zalo', signIn: 'Sign in',
    },
    member: {
      greeting: 'Hi, {name}', points: '{points} points', prefilled: 'Filled in from your last order',
      notYou: 'Not you?',
    },
    loyalty: {
      use: 'Use {points} points', balance: 'You have {balance} points · 1 point = {value}',
      earn: 'This order earns {points} points', earnHeld: 'This order earns {points} points · held against your phone',
      createAccount: 'Create an account with this phone to earn {points} points & get a 30K voucher next time',
      createAccountHint: 'No password needed – sign in with OTP',
    },
    contact: {
      title: 'Delivery details', phoneHint: 'For delivery, order lookup and earning points',
      emailPlaceholder: 'Get your invoice & order code by email', line1Placeholder: 'House number, street',
      note: 'Order note', notePlaceholder: 'E.g. deliver during office hours',
      channel: 'Send order updates via', channels: { zalo: 'Zalo', sms: 'SMS', email: 'Email' },
    },
    address: {
      title: 'Delivery address', default: 'Default', edit: 'Edit', add: '+ Add a new address',
      save: 'Save address', cancel: 'Cancel', saveFailed: 'We could not save the address. Please try again.',
    },
    payment: {
      title: 'Payment', remembered: 'Preselected from your last order',
      methods: {
        qr: { name: 'Bank transfer / Scan QR', hint: 'Confirmed automatically in 1–2 minutes' },
        cod: { name: 'Cash on delivery (COD)', hint: 'Check your order before you pay' },
        ewallet: { name: 'E-wallet (MoMo, ZaloPay, VNPay)', hint: '' },
      },
    },
    summary: {
      title: 'Order ({count})', editCart: 'Edit cart', changeVoucher: 'Change code', closeVoucher: 'Close',
      bestVoucher: 'Best code applied for you', addVoucher: 'Add a promo code',
    },
    errors: {
      required: 'Required', invalidEmail: 'Invalid email', emailForChannel: 'Enter an email to get updates by email',
      invalidPhone: 'Enter a valid Vietnamese phone number',
      summary: 'Please fix the following before placing your order.',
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
    otpDigit: 'Digit {n}',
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
    conditions: 'Conditions',
  },
  account: {
    accountInfo: 'Account info', backToAccount: 'Account',
    title: 'My account',
    phone: 'Phone', email: 'Email', name: 'Full name', dob: 'Birthday', gender: 'Gender',
    personalInfo: 'Personal info', edit: 'Edit', cancel: 'Cancel',
    currentPassword: 'Current password', newPassword: 'New password',
    changePassword: 'Change password', signOut: 'Sign out', deleteAccount: 'Delete account',
    deleteTitle: 'Delete your account?', deleteBody: 'This permanently removes your account, addresses and favorites. This cannot be undone.',
    save: 'Save changes',
    // The Default Rx steppers; the gender words are complete profile's (auth.completeProfile.genders).
    defaultRx: { title: 'Default Rx', leftEye: 'Left eye', rightEye: 'Right eye', increase: 'Increase', decrease: 'Decrease' },
    errors: {
      email: 'Enter a valid email address',
      name: 'Enter your name',
      password: 'Use at least 8 characters',
      currentPassword: 'Enter your current password',
      summary: 'Please fix the following before saving.',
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
      'account-info': 'Account info', orders: 'Order history', vouchers: 'Voucher wallet', addresses: 'Address book',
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
    tierUp: 'Congratulations, you have reached {tier}',
  },
  orders: {
    title: 'Order history', empty: 'You have no orders yet.',
    code: 'Order', date: 'Date', status: 'Status', total: 'Total',
    cancelOrder: 'Cancel order', cancelTitle: 'Cancel this order?',
    cancelBody: 'The order will be cancelled and cannot be restored.', cancelConfirm: 'Yes, cancel order',
    cancelKeep: 'Keep order', cancelFailed: 'This order can no longer be cancelled.',
    returnItems: 'Return', review: 'Review', buyAgain: 'Buy again',
    showMore: 'Show {n} more items', showLess: 'Show less', totalItems: 'Total ({n} items)',
    unavailable: '{n} item(s) are no longer available and were not added to your cart.', viewCart: 'View cart',
    statuses: {
      placed: 'Placed', confirmed: 'Confirmed', packed: 'Packed', shipped: 'Shipped',
      out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled', returned: 'Returned',
    },
  },
  favorites: {
    title: 'Favorites', empty: 'You have no favorites yet.',
    add: 'Add to favorites', remove: 'Remove from favorites', addNamed: 'Add {name} to favorites',
  },
  compare: {
    add: 'Add to compare', remove: 'Remove from compare', full: 'Compare list is full (max 4)',
    tray: 'Compare', clearAll: 'Clear all',
    title: 'Compare products', empty: 'No products selected',
    eyeEnlargement: 'Eye enlargement', expiry: 'Expiry', price: 'Price',
    bands: { natural: 'Natural', subtle: 'Subtle', noticeable: 'Noticeable', dramatic: 'Dramatic' },
    error: 'Could not load the comparison. Please try again.',
  },
  viewer: {
    tabs: { eye: 'Lens pattern', face: 'On a model', closeUp: 'Close-up', sunlight: 'In sunlight', video: 'Video' },
    captions: {
      eye: 'Lens pattern', face: 'Model photo', closeUp: 'Real close-up · no filter',
      sunlight: 'In natural sunlight', video: 'Customer video',
    },
    views: 'Photo views', tones: 'See the lens with suggested makeup tones',
    toneLabels: { peach: 'Peach', terracotta: 'Terracotta', warmNude: 'Warm nude', sunlight: 'In sunlight', indoor: 'Indoors' },
  },
  quickAdd: {
    details: 'View product details',
    wearUpTo: 'Wear up to {n}h', sensitiveOk: 'Suits sensitive eyes',
  },
  /** The return policy. `terms` is the one string that states the period and the lenses it covers — every surface that mentions the policy reuses it. */
  returnPolicy: {
    title: 'Exchange if you don’t love it · Refund if it isn’t comfortable',
    terms: 'Free 1-for-1 exchange within 15 days of delivery, for moisture-lock and breathable lenses',
    refund: 'Gritty, itchy or uncomfortable → 100% refund',
    swap: 'Not happy with the colour or style → swap for another',
    // The checkout's one-line note; keep its period in step with `terms`.
    refundWindow: 'Uncomfortable? Refund within 15 days',
    details: 'See the full policy', howTo: 'How to request a return', link: 'Return policy',
  },
  search: {
    resultsFor: 'Results for “{q}”', breadcrumb: 'Search results', none: 'No lenses found for “{q}”',
    popular: 'Popular searches', recent: 'Recent searches', clearRecent: 'Clear',
    categories: 'Suggested categories', products: 'Matching lenses', seeAll: 'See all {n} results for “{q}”',
  },
  quiz: {
    title: 'Lens-Matching Quiz', next: 'Continue', back: 'Previous question', submit: 'See my results',
    submitCount: 'See {n} lenses that suit you', step: 'Step {n}/{total}', exit: 'Exit quiz',
    skip: 'Skip, see all lenses', recap: 'Your answers:',
    unanswered: 'Select an answer to continue.',
    results: {
      breadcrumb: 'Recommended for you', title: 'Lenses that suit you', summary: '{n} lenses picked from your answers: {answers}',
      redo: 'Retake the quiz', edit: 'Change my answers',
    },
    topPick: {
      badge: 'Best match · {percent}%', eyebrow: 'Your no. 1 pick', quickAdd: 'Quick add', details: 'See details',
    },
    // One sentence per Quiz option; {line} {material} {dia} {water} {replacement} come from the lens's specs.
    reasons: {
      'experience-never': '{line} line – soft and easy for a first-time wearer',
      'experience-few': '{line} line – easy to get used to',
      'experience-often': '{material} – suits regular wear',
      'look-natural': '{dia} – a slight, natural enlargement',
      'look-bigEyes': '{dia} – big, sparkling eyes',
      'look-sharp': '{dia} – a defined, sharp edge',
      'look-western': '{dia} – a bold Western look',
      'duration-allDay': '{water} water – comfortable all day',
      'duration-hours': 'A {replacement} lens – good for 4–6 hours at a time',
      'duration-special': 'A {replacement} lens – handy for special occasions',
    },
    beginner: {
      title: 'First time wearing lenses?', guide: 'See how to put them in and take them out in 1 minute before you buy',
      all: 'See all guides for beginners',
    },
  },
  vouchers: {
    title: 'My vouchers', empty: 'You have no vouchers available right now.',
    off: 'off', freeShipping: 'Free shipping', minSpend: 'Min. spend', expires: 'Expires',
  },
  loyalty: {
    title: 'Loyalty', balance: 'Points balance', historyTitle: 'History',
    empty: 'No loyalty activity yet.',
  },
  orderDetail: {
    title: 'Order', placedOn: 'Placed on', status: 'Order status',
    steps: { placed: 'Ordered', confirmed: 'Confirmed', packed: 'Packing', shipping: 'On the way', delivered: 'Received' },
    paid: 'Paid', payOnDelivery: 'Pay on delivery',
    lineItems: 'Items', totalLabel: 'Order total', items: 'items',
    delivery: 'Delivery details', recipient: 'Recipient', phone: 'Phone number', address: 'Address',
    shippingMethod: 'Shipping method', shippingMethods: { standard: 'Standard delivery', express: 'Express delivery' }, carrierTrackingCode: 'Carrier tracking code',
    backToOrders: 'Back to order history',
  },
  writeReview: {
    title: 'Write a review', subtitle: 'Tell the next shopper how these wore for you.',
    variant: 'Variant: {v}',
    overall: 'Overall rating', star: '{n} of 5 stars',
    starWords: { 1: 'Terrible', 2: 'Poor', 3: 'Okay', 4: 'Good', 5: 'Excellent' },
    details: 'Details', optional: '(optional)',
    tags: 'Which describes you?', tagsHint: 'Pick up to 3',
    titleLabel: 'Title', titlePlaceholder: 'Sum it up in a line',
    body: 'Your review', bodyPlaceholder: 'Comfort, how the colour looks on your eyes, how long you wore them…',
    counter: '{n}/1000 characters',
    media: {
      label: 'Photos and video', hint: 'Up to 5 photos (JPG, PNG, WEBP, 5 MB each) and 1 video (MP4, 30 seconds, 50 MB).',
      count: '{images}/5 photos · {videos}/1 video', add: 'Add photo/video',
      uploading: 'Uploading {name}', uploaded: 'Uploaded {name}', removed: 'Removed {name}', failed: 'Couldn’t upload {name}',
      retry: 'Retry {name}', retryShort: 'Retry', remove: 'Remove {name}',
      waiting: 'Wait for photos and video to finish uploading', fixFailed: 'Retry or remove the failed upload to send',
      errors: {
        type: '{name}: only JPG, PNG, WEBP photos or an MP4 video', imageSize: '{name}: each photo can be up to 5 MB',
        videoSize: '{name}: the video can be up to 50 MB', imageCount: 'Up to 5 photos', videoCount: 'Only 1 video',
      },
      reasons: {
        type: 'Wrong file type', imageSize: 'Photo over 5 MB', videoSize: 'Video over 50 MB', duration: 'Video over 30 seconds', other: 'Upload failed',
      },
    },
    submit: 'Send review', sending: 'Sending…',
    errors: { rating: 'Choose a star rating', bodyShort: 'Write at least 20 characters ({n} more)', bodyLong: 'Keep it to 1000 characters' },
    sentTitle: 'Review sent', sentBody: 'Thank you! We check every review first; it shows on the product page once approved.',
    backToOrder: 'Back to the order', viewProduct: 'View product',
    line: {
      write: 'Write a review', pending: 'Under review', approved: 'Published', rejected: 'Not approved', rewrite: 'Write again',
      reason: 'Reason: {reason}', delete: 'Delete review', confirmDelete: 'Delete this review?', confirm: 'Delete', cancel: 'Cancel',
    },
    verifiedPurchase: 'Verified purchase',
  },
  tracking: {
    title: 'Track your order', subtitle: 'Enter your order code to see its delivery status and details.',
    code: 'Order code', placeholder: 'Enter your order code, e.g. #VVM-7K2Q9XM4P8RT3ZB6', submit: 'Look up',
    idle: 'Enter an order code to see the result.',
    notFoundTitle: 'Order not found', notFoundBefore: 'Order code ',
    notFoundAfter: ' does not exist. Please check it again or contact Vivimoon for help.',
    contactSupport: 'Contact support →', backToAccount: '← Back to account',
  },
  addresses: {
    title: 'Saved addresses', empty: 'You have no saved addresses yet.',
    addNew: 'Add a new address', edit: 'Edit', delete: 'Delete',
    setDefault: 'Set as default', default: 'Default',
    recipient: 'Recipient name', phone: 'Phone', line1: 'Address',
    ward: 'Ward', district: 'District', province: 'Province', label: 'Label',
    labels: { home: 'Home', office: 'Office', other: 'Other' },
    save: 'Save address', cancel: 'Cancel',
    errors: { required: 'Required' },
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
    loyalty: 'Loyalty lookup',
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
