'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldTick, Star04, Stars01 } from '@untitledui/icons';
import { apiRequest } from '@/lib/api/client';
import { isPhone, phoneKey, type OtpChallenge } from '@/lib/api/schemas/auth';
import type { LoyaltyClub, LoyaltyLookup } from '@/lib/api/schemas/loyalty';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { ClubFaq } from '@/components/commerce/club-faq';
import { ClubMoments } from '@/components/commerce/club-moments';
import { ClubReasons } from '@/components/commerce/club-reasons';
import type { CarouselLabels } from '@/components/commerce/hero-carousel';
import { JoinBanner } from '@/components/commerce/join-banner';
import { LookupHelper, LookupHero } from '@/components/commerce/lookup-hero';
import { TierTable } from '@/components/commerce/tier-table';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { CodeStep, requestCode } from '@/features/auth/code-step';
import { PhoneInput } from '@/features/auth/phone-input';
import { StepPopup } from '@/features/auth/step-popup';
import { lockedLine } from '@/features/auth/step-parts';
import { useOnce } from '@/features/auth/use-once';
import { useSessionStore } from '@/features/session/session-store';
import { LoyaltyResult, type LoyaltyResultDict } from './loyalty-result';

type LoyaltyDict = LoyaltyResultDict & Pick<Dictionary, 'loyaltyClub' | 'auth'> & {
  /** The code pop-up's X. */
  close: string;
  /** The red line for a phone that is not a Vietnamese mobile. */
  invalidPhone: string;
  /** The testimonials' arrows. */
  carousel: CarouselLabels;
};

const ERROR_ID = 'loyalty-phone-error';
const HELPER_ID = 'loyalty-phone-helper';

/**
 * @summary The Loyalty Lookup page: a phone, its code, and the member card and spend panel they open, or a member's own at once; and the member club.
 *
 * The hero with its phone form, the code pop-up, and the result under them (`972:5076`, `1007:622`,
 * `1007:1778`, `1007:2635`, `1007:3305`; phone `1139:11805`, `1140:11944`, `1140:12757`). The read decides whether a code is
 * needed: it refuses a phone nobody proved with `phone_unverified`, the same for every number. Under them, always, the club.
 */
export function LoyaltyView({ own, locale, dict, club }: {
  /**
   * The signed-in member's own result, which shows until another phone's takes its place; `null` with nobody signed in. Read
   * once: the page gives the view a new `key` for each server read.
   */
  own: LoyaltyLookup | null | 'failed';
  locale: Locale;
  dict: LoyaltyDict;
  /** The server's club content. */
  club: LoyaltyClub;
}) {
  const t = dict.loyaltyLookup;
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<{ message: string; invalid?: boolean } | null>(own === 'failed' ? { message: t.failed } : null);
  /** The code last sent, and the phone it went to. It outlives the pop-up's closing, so the step fades out with it. */
  const [sent, setSent] = useState<{ phone: string; challenge: OtpChallenge } | null>(null);
  const [codeOpen, setCodeOpen] = useState(false);
  const [mine, setMine] = useState(own === 'failed' ? null : own);
  const [lookedUp, setLookedUp] = useState<LoyaltyLookup | null>(null);
  const [reloadFailed, setReloadFailed] = useState(false);
  const result = lookedUp ?? mine;
  const { once } = useOnce();
  const router = useRouter();

  // The unlock lives in this page's memory only: never in the address, a cookie or storage.
  const lookupToken = useRef<string | undefined>(undefined);
  const field = useRef<HTMLInputElement>(null);
  const submit = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  /** The result shown was just looked up, so focus belongs on its heading: not for a member's own as the page opens, nor a reload. */
  const arrived = useRef(false);
  /** Where closing the pop-up puts focus, unless its result is already there: it may arrive while the pop-up fades out. */
  const returnTo = useRef<HTMLElement | null>(null);
  /** The code the open pop-up waits for. An answer to any other came after the shopper closed its pop-up. */
  const awaitedOtp = useRef<string | null>(null);

  // A session that ends while the page is open: the new read gives the view another `key`, and no figure outlives its owner's session.
  useEffect(
    () => useSessionStore.subscribe((now, before) => {
      if (before.status === 'authenticated' && now.status === 'anonymous') router.refresh();
    }),
    [router],
  );

  useEffect(() => {
    // In a microtask, to come after the one in which a pop-up that closed just before gives focus back.
    if (arrived.current) queueMicrotask(() => heading.current?.focus());
  }, [result]);

  /**
   * Asks for a phone's result; a refusal sends a code and opens the pop-up, unless the phone's code was just typed (`after:
   * 'code'`): then it is a failure, not a reason for one more code. A looked-up phone's result goes with any answer but a result,
   * except that a failed `reload` keeps the figures; a member's own goes only when it is refused, its session being over.
   */
  async function lookUp(asked: string, after: 'form' | 'code' | 'reload') {
    setReloadFailed(false);
    const read = await once(() =>
      apiRequest<LoyaltyLookup>('/api/loyalty/lookup', { method: 'POST', body: { phone: asked, lookupToken: lookupToken.current } }),
    );
    if (!read) return;
    const isMine = mine !== null && phoneKey(asked) === phoneKey(mine.phone);
    if (read.ok) {
      arrived.current = after !== 'reload';
      setLookedUp(isMine ? null : read.data);
      if (isMine) setMine(read.data);
      if (after !== 'reload') setError(null);
      return;
    }
    const refused = read.error.code === 'phone_unverified';
    if (after === 'reload' && !refused) return setReloadFailed(true);
    arrived.current = false;
    setLookedUp(null);
    if (isMine && refused) setMine(null);
    if (after === 'code' || !refused) return setError({ message: t.failed });
    if (after === 'reload') {
      // The button pressed goes with the result; the form takes over, with the phone it was for.
      setPhone(asked);
      field.current?.focus();
    }
    const code = await once(() => requestCode(asked, 'lookup')());
    if (!code) return;
    if (!code.ok) return setError({ message: lockedLine(code.error, locale, dict.auth.code.locked) ?? dict.auth.code.sendFailed });
    setError(null);
    setSent({ phone: asked, challenge: code.data });
    returnTo.current = submit.current;
    awaitedOtp.current = code.data.otpId;
    setCodeOpen(true);
  }

  function closeCode() {
    awaitedOtp.current = null;
    setCodeOpen(false);
  }

  /** "Tra cứu hạng" in the join banner. The form goes to the middle of the screen, clear of the sticky header. */
  function backToForm() {
    field.current?.form?.scrollIntoView?.({ block: 'center' });
    field.current?.focus({ preventScroll: true });
  }

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (isPhone(phone)) return lookUp(phone, 'form');
    setError({ message: dict.invalidPhone, invalid: true });
    field.current?.focus();
  }

  return (
    <>
      <LookupHero
        eyebrowIcon={<><Star04 className="max-lg:hidden" /><Stars01 className="lg:hidden" /></>}
        eyebrow={t.eyebrow}
        title={t.title}
        text={t.subtitle}
      >
        <form onSubmit={onSubmit} noValidate className="flex w-full flex-col gap-4 lg:gap-6">
          <Field>
            {/* `leading-*`: the frames' 16px and 20px lines, over the kit label's `leading-snug`. */}
            <FieldLabel htmlFor="loyalty-phone" className="leading-4 lg:leading-5">{dict.auth.phone}</FieldLabel>
            {/* No `name`: a press before the page's JavaScript loads must not put the phone in the address. */}
            <PhoneInput
              ref={field}
              id="loyalty-phone"
              placeholder={dict.auth.phonePlaceholder}
              value={phone}
              onValueChange={(digits) => {
                setPhone(digits);
                setError(null);
              }}
              aria-invalid={error?.invalid || undefined}
              aria-describedby={error?.invalid ? `${ERROR_ID} ${HELPER_ID}` : HELPER_ID}
            />
            <FieldError live id={ERROR_ID}>{error?.message}</FieldError>
          </Field>
          <div className="flex flex-col gap-4">
            {/* The frames draw it 48px on a phone, 4px over the kit's Big button, and gold before a phone is typed. */}
            <Button ref={submit} type="submit" size="lg" className="h-12 w-full">{t.submit}</Button>
            <LookupHelper id={HELPER_ID} icon={<ShieldTick />}>{t.helper}</LookupHelper>
          </div>
        </form>
      </LookupHero>

      <StepPopup open={codeOpen} onClose={closeCode} closeLabel={dict.close} finalFocus={() => (arrived.current ? heading.current : returnTo.current)}>
        {sent ? (
          <CodeStep
            key={sent.challenge.otpId}
            locale={locale}
            dict={dict.auth}
            phone={sent.phone}
            purpose="lookup"
            challenge={sent.challenge}
            onChangePhone={() => {
              returnTo.current = field.current;
              closeCode();
            }}
            onVerified={(verified) => {
              // A lookup code answers with an unlock; anything else would be the backend's mistake.
              if (verified.kind !== 'lookup') return false;
              if (awaitedOtp.current !== sent.challenge.otpId) return;
              lookupToken.current = verified.lookupToken;
              closeCode();
              void lookUp(sent.phone, 'code');
            }}
          />
        ) : null}
      </StepPopup>

      {result ? (
        <LoyaltyResult
          result={result}
          headingRef={heading}
          reloadFailed={reloadFailed}
          onReload={() => void lookUp(result.phone, 'reload')}
          locale={locale}
          dict={dict}
        />
      ) : null}

      <ClubReasons dict={dict.loyaltyClub.reasons} />
      <TierTable tiers={club.tiers} locale={locale} dict={dict.loyaltyClub.tiers} tierNames={dict.tiers} />
      <ClubMoments
        moments={club.moments}
        testimonials={club.testimonials}
        locale={locale}
        dict={dict.loyaltyClub}
        tierNames={dict.tiers}
        labels={dict.carousel}
      />
      <JoinBanner dict={dict.loyaltyClub.banner} shopHref={`/${locale}/products`} onLookUp={backToForm} />
      <ClubFaq title={dict.loyaltyClub.faq.title} entries={club.faq} locale={locale} />
    </>
  );
}
