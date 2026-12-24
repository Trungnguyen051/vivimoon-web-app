'use client';
/**
 * PROTOTYPE, never merged (#579): how pages, lists and pictures arrive. One switch on the page picks the setting;
 * "today" keeps the live behaviour. The answers are in the evidence folder's REPORT.md.
 */
import { createContext, use, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import Image, { type ImageProps } from 'next/image';
import { LayoutRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import type { CacheNode } from 'next/dist/shared/lib/app-router-types';
import { isPlainClick } from '@/lib/utils/plain-click';
import { COOKIE, SETTINGS, modeOf, type Mode } from './settings';

const EASE = 'cubic-bezier(.22,1,.36,1)';
const mode = (): Mode => modeOf(document.cookie.match(new RegExp(`${COOKIE}=(\\w+)`))?.[1]);
const setting = () => SETTINGS[mode()];
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const inView = (el: Element) => {
  const b = el.getBoundingClientRect();
  return b.width > 0 && b.height > 0 && b.top < window.innerHeight && b.bottom > 0 && b.left < window.innerWidth && b.right > 0;
};

/** The page on screen came from a tap: false on the first page of a visit and after Back or Forward, where nothing arrives. */
let tapped = false;

// ---------- The lenses answer the tap ----------
/** The list on screen was asked to change: it dims until the new lenses are there. */
export function listAsked() {
  tapped = true;
  if (setting()) document.documentElement.dataset.listAsked = '';
}

// ---------- Content arrives ----------
const ListKey = ({ children }: { children: (key: string) => ReactNode }) => {
  const params = new URLSearchParams(useSearchParams().toString());
  params.delete('view'); // the same lenses with other pictures: only the pictures fade
  return children(params.toString());
};

/** Its `data-arrive` parts and the cards of its grid that are in view rise in, one after the other; on a change of list the cards alone. */
function Rise({ when, children }: { when: string; children: ReactNode }) {
  const mounted = useRef(false);
  useLayoutEffect(() => {
    const change = mounted.current;
    mounted.current = true;
    delete document.documentElement.dataset.listAsked;
    const s = setting();
    if (!s || !tapped) return;
    const root = document.body;
    // After Next has scrolled to the new page's top, which it does in this same commit, and before the first paint.
    queueMicrotask(() => {
      const still = reduced();
      const rise = (els: Iterable<Element>) => [...els].filter(inView).forEach((el, i) => el.animate(
        still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: `0 ${s.rise}px` }, { opacity: 1, translate: '0 0' }],
        still ? { duration: 150 } : { duration: s.time, delay: i * s.step, easing: EASE, fill: 'backwards' },
      ));
      if (!change) rise(root.querySelectorAll('[data-arrive]'));
      rise(root.querySelectorAll('[data-list-grid] > *'));
    });
  }, [when]);
  // No wrapper: Next scrolls a new page to its first element, and one without a box of its own (`contents`) is skipped.
  return children;
}
export const Arrive = ({ children }: { children: ReactNode }) => <ListKey>{(key) => <Rise when={key}>{children}</Rise>}</ListKey>;

// ---------- Pictures arrive ----------
/** Pictures this visit has shown: shown again, they are there at once. */
const shown = new Set<string>();

/** `next/image` that fades in over its grey box, unless the browser has it already or it is in the first view of a first visit. */
export function FadeImage(props: ImageProps) {
  const ref = useRef<HTMLImageElement>(null);
  const key = `${typeof props.src === 'string' ? props.src : ''}|${props.sizes ?? ''}`;
  useLayoutEffect(() => {
    const img = ref.current;
    const s = setting();
    if (!img || !s) return;
    const done = () => { shown.add(key); };
    if (img.complete && img.naturalWidth) return done();
    if (shown.has(key) || (!tapped && inView(img))) return;
    img.style.opacity = '0';
    const show = () => {
      done();
      img.style.opacity = '';
      img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced() ? 150 : s.picture, easing: EASE });
    };
    const failed = () => { img.style.opacity = ''; };
    img.addEventListener('load', show, { once: true });
    img.addEventListener('error', failed, { once: true });
    return () => {
      img.removeEventListener('load', show);
      img.removeEventListener('error', failed);
      img.style.opacity = '';
    };
  }, [key]);
  return <Image ref={ref} {...props} />;
}

// ---------- The picture that grows out of the card ----------
/** The tapped card's own picture, already loaded: it stands under the big one until that has arrived. */
let grown: { id: string; src: string } | undefined;
export function rememberCardPicture(id: string, card: Element) {
  const src = card.querySelector('img')?.currentSrc;
  grown = src && setting() ? { id, src } : undefined;
}
export function CardPictureUnder({ productId, children }: { productId: string; children: ReactNode }) {
  const [src] = useState(() => (grown?.id === productId ? grown.src : undefined));
  if (!src) return children;
  return (
    <div className="absolute inset-0 overflow-hidden lg:rounded-3xl">
      {/* Decoded at once, or the box grows empty while the browser decodes. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- the very file the card shows, not another size of it */}
      <img src={src} alt="" decoding="sync" className="absolute inset-0 size-full object-cover" />
      {children}
    </div>
  );
}

// ---------- Loading screens ----------
type Known = { mode: Mode; product?: { id: string; image?: string; count: number; gift: boolean } };
const KnownContext = createContext<Known>({ mode: 'today' });
/** What the layout above the loading screen has already read, so the loading screen can draw it. */
export function KnownProvider({ value, children }: { value: Known; children: ReactNode }) {
  return <KnownContext value={value}>{children}</KnownContext>;
}

/** Asks again every 50 ms: with a promise that never ends, React sometimes never came back for the page that had arrived. */
let beat: Promise<void> | undefined;
const nextBeat = () => (beat ??= new Promise((done) => setTimeout(() => { beat = undefined; done(); }, 50)));
/**
 * What the loading screen knows. Under "today" there is none: it waits too, so the old page stays until the new one is ready.
 * Never on the server: React sends a page over about 12 kB apart from its loading screen, ready or not, so a first visit
 * whose loading screen waits is never answered. There "today" draws nothing.
 */
export function useKnown() {
  const known = use(KnownContext);
  if (known.mode !== 'today') return known;
  if (typeof window === 'undefined') return null;
  throw nextBeat(); // thrown, not `use`d: `use` would remember the answered one and draw an empty page
}

// ---------- A tap while the page is still being read ahead ----------
const mended = new WeakSet<object>();
/**
 * Next 16.3 draws an empty page, not the loading screen, when a tap comes while the link's read-ahead is on its way: that read
 * ends with `null` for what is behind the loading screen, and React draws a promise of `null` as nothing. Here such a read
 * waits for the page's own answer instead, so the loading screen (under "today" the old page) stands until then.
 */
function mendReads(node: CacheNode) {
  const read = node.prefetchRsc;
  if (read instanceof Promise && !mended.has(read)) {
    const whole = read.then((part) => part ?? node.rsc);
    mended.add(whole);
    node.prefetchRsc = whole;
  }
  for (const child of Object.values(node.slots ?? {})) mendReads(child);
}
/** Above every page: drawn before the parts of a new page are, on every navigation. */
export function MendReadAhead({ children }: { children: ReactNode }) {
  const router = use(LayoutRouterContext);
  if (router) mendReads(router.parentCacheNode);
  return children;
}

// ---------- The switch ----------
export function ArrivalSwitch() {
  const [now, setNow] = useState<Mode>();
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the cookie is only readable here; the pages around it are static
    setNow(mode());
    document.documentElement.dataset.arrival = mode();
    const onClick = (e: MouseEvent) => {
      tapped = true;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('[data-list-pages] a[href]') : null;
      if (link && isPlainClick(e) && link.href !== window.location.href) listAsked();
    };
    const onBack = () => {
      tapped = false;
      delete document.documentElement.dataset.listAsked;
    };
    window.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onBack, true);
    return () => {
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onBack, true);
    };
  }, []);
  if (!now) return null;
  const s = SETTINGS[now];
  return (
    <div data-arrival-switch style={{ viewTransitionName: 'arrival-switch' }} className="fixed bottom-24 left-2 z-50 flex flex-col gap-1 rounded-xl bg-black/80 p-1.5 text-white lg:bottom-4">
      <div className="flex gap-1">
        {(Object.keys(SETTINGS) as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={m === now}
            onClick={() => {
              document.cookie = `${COOKIE}=${m}; path=/; samesite=lax`;
              window.location.reload();
            }}
            className="h-9 rounded-lg px-2.5 text-body-12 capitalize aria-pressed:bg-white aria-pressed:text-black"
          >
            {m}
          </button>
        ))}
      </div>
      <span className="px-1 text-body-12 opacity-80">{s ? `${s.time} ms · up ${s.rise}px · ${s.step} ms between cards` : 'as on the live site'}</span>
    </div>
  );
}
