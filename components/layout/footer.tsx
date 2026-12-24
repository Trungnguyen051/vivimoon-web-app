import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight, Mail01, PhoneCall01 } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { cn } from '@/lib/utils/cn';
import boCongThuong from '@/assets/footer/bo-cong-thuong.png';
import facebook from '@/assets/footer/facebook.svg';
import instagram from '@/assets/footer/instagram.svg';
import tiktok from '@/assets/footer/tiktok.svg';
import { Separator } from '@/components/ui/separator';
import { ConsentLink } from './consent-bar';
import { Logo } from './logo';
import { COMPANY, STORES, contactEmail, contactHotline } from '@/lib/support/contact-channels';
import { policyPath } from '@/lib/support/policy-path';

/**
 * Every page link the footer draws, for the footer and for the link guard
 * (`tests/nav-destinations.test.ts`).
 */
export function footerLinks(dict: Dictionary, locale: Locale) {
  return {
    policies: [
      { id: 'returns', label: dict.footer.returnsPolicy, href: policyPath(locale, 'returns-warranty') },
      { id: 'promotions', label: dict.footer.promotionsPolicy, href: policyPath(locale, 'promotions') },
      { id: 'shipping', label: dict.footer.shippingPolicy, href: policyPath(locale, 'shipping') },
      { id: 'complaints', label: dict.footer.complaintsPolicy, href: policyPath(locale, 'complaints') },
    ],
    allPolicies: { label: dict.footer.allPolicies, href: `/${locale}/support` },
    allStores: { label: dict.footer.allStores, href: `/${locale}/stores` },
  };
}

/** Pictures, not links, until their addresses arrive (spec #326). TikTok's export carries its own frame. */
const SOCIAL = [
  { id: 'instagram', src: instagram, size: 16, framed: false },
  { id: 'facebook', src: facebook, size: 16, framed: false },
  { id: 'tiktok', src: tiktok, size: 36, framed: true },
] as const;

/** The frames' off-white (#FAFAF8) for the contact lines and the icon rings; the theme has no token for it. */
const OFF_WHITE = 'text-[#FAFAF8] border-[#FAFAF8]/20';

// `font-sans`: the global h2 rule sets the display face; the frames draw these in UTM Avo.
const HEADING = 'font-sans text-base text-white';
const MUTED = 'flex flex-col gap-2 text-sm text-neutral-3';
const CONTACT = cn('flex items-start gap-3 text-sm lg:text-base', OFF_WHITE);

function MoreLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 text-base text-blue">
      {label}
      <ChevronRight aria-hidden className="size-6" />
    </Link>
  );
}

/**
 * One DOM for both widths. Desktop (`lg`) lays the four columns in a row; mobile stacks
 * contact, social icons, Hỗ trợ and the stores in that order through `order-*`, with the
 * Liên hệ and Mạng xã hội headings hidden, as the 375 frame draws it.
 * Rendered by `SiteShell`; mount it directly only when a page needs the footer without the bar and header.
 *
 * @summary The site footer: contact, social icons, support links and stores, one DOM for both widths.
 */
export function Footer({ locale, dict }: { locale: Locale; dict: Dictionary }) {
  const links = footerLinks(dict, locale);
  const hotline = contactHotline();
  const email = contactEmail();

  return (
    <footer className="bg-[#141414]">
      <div className="flex flex-col items-center gap-5 px-4 pt-8 pb-6 lg:gap-10 lg:p-10">
        <Logo className="h-[45px] lg:h-14" surface="dark" />
        <Separator className="hidden bg-neutral-2 lg:block" />

        <div className="flex w-full flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <section className="order-4 flex flex-col items-start gap-4 lg:order-1">
            <h2 className={HEADING}>{dict.footer.support}</h2>
            <ul className={MUTED}>
              {links.policies.map((l) => (
                <li key={l.id}>
                  <Link href={l.href}>{l.label}</Link>
                </li>
              ))}
              {process.env.NEXT_PUBLIC_GA_ID ? <li><ConsentLink>{dict.consent.change}</ConsentLink></li> : null}
            </ul>
            <MoreLink {...links.allPolicies} />
          </section>

          <section className="order-5 flex flex-col items-start gap-4 lg:order-2">
            <h2 className={HEADING}>{dict.emptyPages.stores}</h2>
            <ul className={MUTED}>
              {STORES.map((store) => (
                <li key={store.id}>{store.address}</li>
              ))}
            </ul>
            <MoreLink {...links.allStores} />
          </section>

          <section className="order-1 flex flex-col gap-4 lg:order-3">
            <h2 className={cn(HEADING, 'hidden lg:block')}>{dict.footer.contact}</h2>
            <ul className="flex flex-col gap-3 lg:gap-2">
              <li>
                <a href={hotline.href} className={CONTACT}>
                  <PhoneCall01 aria-hidden className="size-5 shrink-0 lg:size-6" />
                  {hotline.value}
                </a>
              </li>
              <li>
                <a href={email.href} className={CONTACT}>
                  <Mail01 aria-hidden className="size-5 shrink-0 lg:size-6" />
                  {email.value}
                </a>
              </li>
            </ul>
          </section>

          <section className="order-2 flex flex-col gap-4 lg:order-4">
            <h2 className={cn(HEADING, 'hidden lg:block')}>{dict.footer.socialTitle}</h2>
            <ul className="flex gap-3">
              {SOCIAL.map((s) => (
                <li
                  key={s.id}
                  className={cn('flex size-9 items-center justify-center', !s.framed && cn('rounded-2xl border', OFF_WHITE))}
                >
                  <Image src={s.src} alt={dict.footer.social[s.id]} width={s.size} height={s.size} />
                </li>
              ))}
            </ul>
          </section>

          <Separator className="order-3 bg-neutral-2 lg:hidden" />
        </div>

        <Separator className="bg-neutral-2" />

        <div className="flex w-full flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className={MUTED}>
            <p>{COMPANY.name}</p>
            <p>{fill(dict.footer.licence, { issuer: COMPANY.licenceIssuer })}</p>
          </div>
          {/* 600x227 export; drawn 48 high on mobile, 80 on desktop. */}
          <Image src={boCongThuong} alt={dict.footer.badge} width={600} height={227} className="h-12 w-auto lg:h-20" />
        </div>
      </div>
    </footer>
  );
}
