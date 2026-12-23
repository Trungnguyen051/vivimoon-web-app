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
    analytics.trackPageView();
    expect(events().map((event) => event[2])).toEqual([
      { items: [], ...context('/vi/search', '', 'Tìm kiếm | Vivimoon') },
      context('/vi/search', '', 'Tìm kiếm | Vivimoon'),
      context('/vi/stores', '/vi/search', 'Vivimoon'),
    ]);
    expect(JSON.stringify(queued())).not.toContain('0912345678');
  });
});
