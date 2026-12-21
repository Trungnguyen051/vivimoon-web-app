'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Ticket01 } from '@untitledui/icons';
import { AccountEmptyState, AccountTitle } from '@/components/layout/account-frame';
import { useDesktop } from '@/components/commerce/use-desktop';
import { VoucherCodeBox } from '@/components/commerce/voucher-code-box';
import { VoucherTicket } from '@/components/commerce/voucher-ticket';
import { buttonVariants } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCart } from '@/features/cart/use-cart';
import { useOnce } from '@/features/auth/use-once';
import { showToast } from '@/features/toast/toast-store';
import { apiRequest } from '@/lib/api/client';
import type { Voucher, Wallet } from '@/lib/api/schemas/cart';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { productListPath } from '@/lib/products/listing-url';
import { cn } from '@/lib/utils/cn';
import { WALLET_TABS, walletHref, type WalletTab } from '@/lib/vouchers/wallet';

/** What the voucher wallet shows: the read for the tab asked for, and that tab. */
export type VouchersViewProps = { wallet: Wallet; tab: WalletTab; locale: Locale; dict: Dictionary };

/**
 * "Dùng" and "Sử dụng ngay": hands the cart the voucher's code (ADR 0038), then opens the cart when it has lines, so the pricing
 * response says whether the code applies; with an empty cart it opens the product list with a neutral toast, and the code waits
 * in the cart store for the first line.
 */
function useUseVoucher(locale: Locale, pickedLater: string) {
  const router = useRouter();
  const { lines, hydrated, setVoucherCode } = useCart();
  // Until the stored cart has loaded `lines` is empty: no pick, and no choice of where to go, before that (ADR-0008).
  if (!hydrated) return undefined;
  return (voucher: Voucher) => {
    setVoucherCode(voucher.code);
    router.push(lines.length > 0 ? `/${locale}/cart` : productListPath(locale));
    if (lines.length === 0) showToast('neutral', pickedLater);
  };
}

/**
 * "Lưu voucher": sends the typed code once at a time (a second press while one is in flight sends nothing). A saved code toasts and shows
 * on "Có thể dùng", where the saved voucher leads (from another tab the page moves there); a code the wallet refuses writes its reason under
 * the box until the member types again; any other failure is a red toast. Answers `true` when the code was kept, so the box empties.
 */
function useSaveCode(locale: Locale, tab: WalletTab, t: Dictionary['vouchers']) {
  const router = useRouter();
  const { once } = useOnce();
  const [refusal, setRefusal] = useState<string>();
  async function save(code: string) {
    const result = await once(() => apiRequest<Voucher>('/api/vouchers', { method: 'POST', body: { code } }));
    if (!result) return false;
    if (!result.ok) {
      const reason = result.error.code;
      if (reason === 'not_found' || reason === 'conflict') setRefusal(t.code.errors[reason]);
      else showToast('error', t.saveFailed);
      return false;
    }
    showToast('success', fill(t.saved, { code: result.data.code }));
    if (tab === 'available') router.refresh();
    else router.push(walletHref(locale));
    return true;
  }
  return { save, refusal, clearRefusal: () => setRefusal(undefined) };
}

/**
 * The voucher wallet page below the frame (desktop `1296:29622`, `1296:30325`, empty `1296:29425`; mobile `1355:26494`, `1355:27022`,
 * `1355:26393`): the title, the code box, the three tabs with their counts (each tab an address) and the tab's vouchers as wallet
 * tickets, two a row on desktop and one on a phone, in the order the API sent them. With no voucher at all the tabs go; a tab with
 * none shows the same empty state. The code box saves a code (`1296:29847`, `1296:30085`; mobile `1355:26667`, `1355:26833`).
 * It takes the server page's read as props, so a story renders it with mock data. Use `OrdersView` for the order history.
 *
 * @summary The Voucher Wallet: code box, tabs as links, wallet tickets and the empty state.
 */
export function VouchersView({ wallet, tab, locale, dict }: VouchersViewProps) {
  const t = dict.vouchers;
  const desktop = useDesktop();
  const use = useUseVoucher(locale, t.pickedLater);
  const { save, refusal, clearRefusal } = useSaveCode(locale, tab, t);
  const { vouchers, counts } = wallet;
  const total = WALLET_TABS.reduce((sum, id) => sum + counts[id], 0);
  const words = desktop ? t.code.desktop : t.code.mobile;

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <AccountTitle>{t.title}</AccountTitle>

      <VoucherCodeBox
        variant="wallet" dict={{ label: t.code.label, placeholder: words.placeholder, apply: words.button }}
        error={undefined} errorText={refusal} onApply={save} onType={clearRefusal}
      />

      {total > 0 ? (
        <Tabs value={tab}>
          <TabsList aria-label={t.tabsLabel} className="w-full gap-2 overflow-x-auto border-b border-neutral-5 lg:gap-8">
            {WALLET_TABS.map((id) => (
              <TabsTrigger key={id} value={id} render={<Link href={walletHref(locale, id)} />} className="-mb-px shrink-0">
                {fill(t.tabLabel, { label: t.tabs[id], count: counts[id] })}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ) : null}

      {vouchers.length > 0 ? (
        <ul className="grid gap-4 lg:grid-cols-2 lg:gap-5">
          {vouchers.map((voucher) => (
            <li key={voucher.code} className="flex">
              <VoucherTicket
                voucher={voucher} locale={locale} dict={dict.voucherTicket} placement="wallet" onUse={use}
                usedHref={voucher.usedOn ? `/${locale}/account/orders/${voucher.usedOn.orderId}` : undefined}
              />
            </li>
          ))}
        </ul>
      ) : (
        <AccountEmptyState
          icon={<Ticket01 />} title={t.empty.title} text={desktop ? t.empty.desktopText : t.empty.mobileText}
          action={<Link href={productListPath(locale)} className={cn(buttonVariants({ size: 'lg' }), 'max-lg:h-12')}>{t.empty.shop}</Link>}
        />
      )}
    </div>
  );
}
