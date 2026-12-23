import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { queued } from '@/tests/analytics-queue';
import { toGa4Items, type AnalyticsEvent } from './events';
import type { Product } from '@/lib/types';

const product = {
  id: 'p1', slug: 'p1', name: 'Aqua', brandId: 'v', brandName: 'Vivimoon',
  productLine: 'trongSuot', replacement: 'daily', description: '', images: [], badges: [],
  specs: { material: '', waterContent: '', baseCurve: '', diameter: '', origin: '' },
  requiresRx: true, powers: [],
  variants: [{ id: 'v1', sku: 'SKU1', price: 125_000, currency: 'VND', stock: 10 }],
  rating: 5, reviewCount: 1,
} as Product;

describe('toGa4Items', () => {
  it('maps product+variant to GA4 item shape', () => {
    const [item] = toGa4Items([{ product, variant: product.variants[0], quantity: 2 }]);
    expect(item).toEqual({
      item_id: 'SKU1', item_name: 'Aqua', item_brand: 'Vivimoon',
      item_category: 'trongSuot', price: 125_000, quantity: 2,
    });
  });
});

describe('what Google is told', () => {
  const CODE = 'VVM-ABC123';
  const EVENT: AnalyticsEvent = { name: 'view_item', params: { items: [] } };
  const { origin } = window.location;
  let analytics: typeof import('./analytics');

  /** The browser at an address, as after a full load or a move: Next changes the address before any effect runs. */
  const at = (path: string, title = 'Aqua | Vivimoon') => {
    window.history.pushState(null, '', path);
    document.title = title;
  };
  const cameFrom = (referrer: string) => vi.spyOn(document, 'referrer', 'get').mockReturnValue(referrer);
  const names = () => queued().map(([command, name]) => (command === 'event' ? name : command));
  const events = () => queued().filter(([command]) => command === 'event');
  const context = (path: string, referrer: string, title = 'Aqua | Vivimoon') =>
    ({ page_location: origin + path, page_referrer: referrer && (referrer.startsWith('/') ? origin + referrer : referrer), page_title: title });

  beforeEach(async () => {
    vi.stubEnv('NEXT_PUBLIC_GA_ID', 'G-TEST');
    vi.resetModules(); // each test is a full load
    analytics = await import('./analytics');
    at('/vi/product/aqua');
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    delete window.dataLayer;
  });

  it('is nothing without a measurement ID', () => {
    vi.stubEnv('NEXT_PUBLIC_GA_ID', '');
    analytics.track(EVENT);
    analytics.trackPageView();
    expect(window.dataLayer).toBeUndefined();
  });

  it.each([
    ['an event', ['view_item', 'page_view'], () => { analytics.track(EVENT); analytics.trackPageView(); }],
    ['a page view', ['page_view', 'view_item'], () => { analytics.trackPageView(); analytics.track(EVENT); }],
  ])('starts up once, before %s sent first, with no script of Google there', (_name, order, send) => {
    send();
    expect(names()).toEqual(['js', 'consent', 'set', 'config', ...order]);
  });

  // Google's script skips a queued array: it reads commands from the `arguments` object only.
  it('queues each command as an arguments object', () => {
    analytics.track(EVENT);
    for (const command of window.dataLayer!) expect(Object.prototype.toString.call(command)).toBe('[object Arguments]');
  });

  it('starts with every consent denied, no first page view and no advertising signals', () => {
    analytics.track(EVENT);
    const [js, consent, set, config] = queued();
    expect(js).toEqual(['js', expect.any(Date)]);
    expect(consent).toEqual(['consent', 'default', {
      analytics_storage: analytics.ANALYTICS_CONSENT, ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    }]);
    expect(analytics.ANALYTICS_CONSENT).toBe('denied');
    expect(set).toEqual(['set', context('/vi/product/aqua', '')]);
    expect(config).toEqual(['config', 'G-TEST', { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false }]);
  });

  it('is an event with its own params and the page it happened on', () => {
    analytics.track({ name: 'purchase', params: { transaction_id: 'order-1', currency: 'VND', value: 100_000, items: [] } });
    expect(events()).toEqual([['event', 'purchase', { transaction_id: 'order-1', currency: 'VND', value: 100_000, items: [], ...context('/vi/product/aqua', '') }]]);
  });

  it('is one page view for each address, however often the page asks', () => {
    analytics.trackPageView();
    analytics.trackPageView();
    at('/vi/collection/all-lenses');
    analytics.trackPageView();
    analytics.trackPageView();
    at('/vi/product/aqua');
    analytics.trackPageView();
    expect(events().map(([, name, params]) => [name, (params as { page_location: string }).page_location])).toEqual([
      ['page_view', `${origin}/vi/product/aqua`],
      ['page_view', `${origin}/vi/collection/all-lenses`],
      ['page_view', `${origin}/vi/product/aqua`],
    ]);
  });

  it('is a page view for a move that changes only what is not sent', () => {
    at('/vi/collection/all-lenses');
    analytics.trackPageView();
    at('/vi/collection/all-lenses?rx=-2.5,-3');
    analytics.trackPageView();
    expect(events()).toEqual([
      ['event', 'page_view', context('/vi/collection/all-lenses', '')],
      ['event', 'page_view', context('/vi/collection/all-lenses', '/vi/collection/all-lenses')],
    ]);
  });

  // Effects run child first: a page's own event comes before the page view of the move that opened it.
  it('is the new page’s clean address, and the last one as the referrer, whichever is sent first after a move', () => {
    at(`/vi/checkout/qr/${CODE}`);
    analytics.trackPageView();
    at(`/vi/checkout/success?code=${CODE}`);
    analytics.track(EVENT);
    analytics.trackPageView();
    const moved = context('/vi/checkout/success', '/vi/checkout/qr/order');
    expect(queued().slice(-3)).toEqual([['set', moved], ['event', 'view_item', { items: [], ...moved }], ['event', 'page_view', moved]]);
  });

  it.each([
    ['another site, as the browser gives it', 'https://www.example.com/a?b=c', 'https://www.example.com/a?b=c'],
    ['nowhere', '', ''],
    ['a site whose name starts like ours', `${origin}.example.com/?code=1`, `${origin}.example.com/?code=1`],
    ['our own page on a full load, cleaned', `${origin}/vi/orders/track?code=${CODE}`, `${origin}/vi/orders/track`],
  ])('names the referrer: %s', (_name, referrer, sent) => {
    cameFrom(referrer);
    analytics.trackPageView();
    expect(events()).toEqual([['event', 'page_view', context('/vi/product/aqua', sent)]]);
  });

  it('holds no typed words: on the search page, and on the next page while the tab still shows them', () => {
    const typed = 'Kết quả tìm kiếm cho “0912345678” | Vivimoon';
    at('/vi/search?q=0912345678', 'Aqua | Vivimoon'); // its own title comes later
    analytics.track(EVENT);
    document.title = typed;
    analytics.trackPageView();
    at('/vi/stores', typed);
    analytics.track(EVENT);
    expect(events().map((event) => event[2])).toEqual([
      { items: [], ...context('/vi/search', '', 'Tìm kiếm | Vivimoon') },
      context('/vi/search', '', 'Tìm kiếm | Vivimoon'),
      { items: [], ...context('/vi/stores', '/vi/search', 'Vivimoon') },
    ]);
    expect(JSON.stringify(queued())).not.toContain('0912345678');
  });

  // Buy Now, removing a cart line and the product list call `track` with no guard of their own.
  describe('never throws at the page that sends', () => {
    const logged = () => vi.spyOn(console, 'error').mockImplementation(() => {});
    const breaks: [string, () => void][] = [
      ['the queue is frozen', () => { window.dataLayer = Object.freeze([]) as unknown as IArguments[]; }],
      ['the queue is replaced by something else', () => { window.dataLayer = {} as unknown as IArguments[]; }],
      ['another script’s push throws', () => { window.dataLayer = Object.assign([], { push: () => { throw new Error('theirs'); } }); }],
      ['the referrer cannot be read as an address', () => { cameFrom(`${origin}/`); vi.stubGlobal('URL', class { constructor() { throw new TypeError('Invalid URL'); } }); }],
    ];
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.useRealTimers();
    });

    it.each(breaks)('when %s, and says so in the console', (_when, breakIt) => {
      const log = logged();
      breakIt();
      expect(() => analytics.track(EVENT)).not.toThrow();
      expect(() => analytics.trackPageView()).not.toThrow();
      expect(log).toHaveBeenCalledTimes(2);
    });

    it('when a page view that waited for its title is sent', () => {
      logged();
      vi.useFakeTimers();
      at('/vi/stores', '');
      analytics.trackPageView();
      breaks[0][1]();
      expect(() => vi.advanceTimersByTime(2_000)).not.toThrow();
    });

    // Without the start-up's consent and configuration, an event would be sent under Google's own defaults.
    it('and starts up again, before the next event, when the start-up failed half way', () => {
      logged();
      const queue: IArguments[] = [];
      window.dataLayer = Object.assign(queue, {
        push: (command: IArguments) => { if (queue.length === 1) throw new Error('theirs'); return Array.prototype.push.call(queue, command); },
      });
      analytics.track(EVENT);
      window.dataLayer = [];
      analytics.track(EVENT);
      expect(names()).toEqual(['js', 'consent', 'set', 'config', 'view_item']);
    });
  });

  // Next empties the tab for a moment after a move, then puts the new page's title there.
  describe.each([['an empty tab', ''], ['the search page’s title', 'Kết quả tìm kiếm cho “0912345678” | Vivimoon']])('a page view after a move, with %s', (_name, left) => {
    const views = () => events().filter(([, name]) => name === 'page_view').slice(1);

    beforeEach(() => {
      vi.useFakeTimers();
      analytics.trackPageView();
      at('/vi/stores', left);
      analytics.trackPageView();
      expect(views()).toEqual([]);
    });
    afterEach(() => vi.useRealTimers());

    it('waits for the page’s title, and is sent once', async () => {
      document.title = 'Cửa hàng | Vivimoon';
      await Promise.resolve(); // the observer's turn
      const told = context('/vi/stores', '/vi/product/aqua', 'Cửa hàng | Vivimoon');
      expect(queued().slice(-2)).toEqual([['set', told], ['event', 'page_view', told]]);
      document.title = 'Another | Vivimoon';
      await vi.runAllTimersAsync();
      window.dispatchEvent(new Event('pagehide'));
      expect(views()).toHaveLength(1);
    });

    it.each([
      ['no title comes in 2 seconds', () => { vi.advanceTimersByTime(1_999); expect(views()).toEqual([]); vi.advanceTimersByTime(1); }],
      ['the page is closed', () => window.dispatchEvent(new Event('pagehide'))],
      ['the shopper has moved on', () => { at('/vi/about', 'Về chúng tôi | Vivimoon'); analytics.track(EVENT); }],
    ])('is sent with the shop’s name when %s', async (_when, happens) => {
      happens();
      const sent = [['event', 'page_view', context('/vi/stores', '/vi/product/aqua', 'Vivimoon')]];
      expect(views()).toEqual(sent);
      await vi.runAllTimersAsync();
      expect(views()).toEqual(sent);
      expect(JSON.stringify(queued())).not.toContain('0912345678');
    });

    it('comes before what the next page sends', () => {
      at('/vi/about', 'Về chúng tôi | Vivimoon');
      analytics.track(EVENT);
      analytics.trackPageView();
      expect(events().slice(-3).map(([, name, params]) => [name, (params as { page_location: string }).page_location])).toEqual([
        ['page_view', `${origin}/vi/stores`], ['view_item', `${origin}/vi/about`], ['page_view', `${origin}/vi/about`],
      ]);
    });
  });
});
