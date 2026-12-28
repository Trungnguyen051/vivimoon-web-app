'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronLeft } from '@untitledui/icons';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AccountStickyBar } from '@/components/layout/account-frame';
import type { Order, OrderAction } from '@/lib/api/schemas/orders';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { openedFromList } from '@/lib/orders/back-to-list';
import { isPlainClick } from '@/lib/utils/plain-click';
import { contactHotline, contactZalo } from '@/lib/support/contact-channels';
import { cn } from '@/lib/utils/cn';
import type { HistoryLine } from './history-lines';
import { CancelOrderDialog, useReceived, type CancelDict, type CancellableOrder, type ReceivedDict } from './cancel-order-dialog';
import { useBuyAgain } from './use-buy-again';

/** The order the actions are drawn in (spec #425): the page draws what the order allows, in this order, and holds no status rule. */
const ACTION_ORDER: OrderAction[] = ['cancel', 'received', 'return', 'buy-again'];

/** Only these strings cross to the client, not the whole dictionary. */
export type OrderDetailActionsDict = {
  buyAgain: string;
  leftOut: Dictionary['orders']['buyAgainLeftOut'];
  needsRx: Dictionary['orders']['buyAgainNeedsRx'];
  return: Dictionary['orderDetail']['return'];
  cancel: CancelDict;
  received: ReceivedDict;
  close: string;
};

/**
 * "Hoàn hàng" as a contact-support pop-up (spec #425, designer answer 7): no frame draws it, so it is the kit Dialog with the title, the
 * line, the hotline as a call link and a "Chat Zalo" button. Both values come from the contact config the footer reads.
 */
function ReturnDialog({ open, onOpenChange, dict }: { open: boolean; onOpenChange: (open: boolean) => void; dict: OrderDetailActionsDict }) {
  const hotline = contactHotline();
  const zalo = contactZalo();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={dict.close}>
        <DialogHeader>
          <DialogTitle>{dict.return.title}</DialogTitle>
          <DialogDescription>{dict.return.text}</DialogDescription>
        </DialogHeader>
        <p className="flex items-baseline gap-2 text-body-16 lg:text-body-18">
          <span className="text-neutral-2">{dict.return.hotline}:</span>
          <a href={hotline.href} className="text-neutral-1 underline underline-offset-4">{hotline.value}</a>
        </p>
        <a href={zalo.href} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ size: 'lg' }), 'w-full')}>
          {dict.return.zalo}
        </a>
      </DialogContent>
    </Dialog>
  );
}

/**
 * The buttons an order's detail draws for the actions the order allows (`actions`): the frame's sticky bar on a phone (`1424:103643`),
 * right-aligned under the cards from desktop (`1295:28981`); one set in the page, restyled by width. With none to draw, no bar.
 * "Huỷ đơn hàng" opens the cancel pop-up, "Đã nhận được hàng" marks the order delivered, "Hoàn hàng" opens the contact-support pop-up and
 * "Mua lại" is the order history's hook (`useBuyAgain`). Cancelling or receiving gives the order the route answered to `onOrder`.
 *
 * @summary The order detail's action buttons: a sticky bar on a phone, right-aligned on desktop, with the "Hoàn hàng" pop-up.
 */
export function OrderDetailActions({ order, actions, lines, locale, dict, onOrder }: {
  order: CancellableOrder; actions: OrderAction[]; lines: HistoryLine[]; locale: Locale; dict: OrderDetailActionsDict;
  /** Gets the order a cancel or "Đã nhận được hàng" answered, so the view shows it where it is. */
  onOrder: (order: Order) => void;
}) {
  const buyAgain = useBuyAgain(lines, locale, dict);
  const [returning, setReturning] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const { busy: receiving, received } = useReceived(order.id, onOrder, dict.received);

  const buttons: Record<OrderAction, React.ReactNode> = {
    cancel: (
      <Button key="cancel" variant="outline" tone="red" size="lg" onClick={() => setCancelling(true)} className="flex-1 max-lg:h-12 lg:flex-none">
        {dict.cancel.action}
      </Button>
    ),
    received: (
      <Button key="received" size="lg" disabled={receiving} onClick={received} className="flex-1 max-lg:h-12 lg:flex-none">
        {dict.received.action}
      </Button>
    ),
    return: (
      <Button key="return" variant="outline" size="lg" onClick={() => setReturning(true)} className="flex-1 max-lg:h-12 lg:flex-none">
        {dict.return.action}
      </Button>
    ),
    'buy-again': <Button key="buy-again" size="lg" onClick={buyAgain} className="flex-1 max-lg:h-12 lg:w-39 lg:flex-none">{dict.buyAgain}</Button>,
  };
  const drawn = ACTION_ORDER.filter((action) => actions.includes(action) && buttons[action] !== null);
  return (
    <>
      {/* The frame's sticky bar on a phone; from desktop the same buttons sit at the right under the cards, so there is one set in the page. */}
      {drawn.length > 0 ? (
        <AccountStickyBar ref={bar} className="lg:static lg:z-auto lg:flex lg:h-auto lg:justify-end lg:gap-3 lg:bg-transparent lg:p-0 lg:shadow-none">
          {drawn.map((action) => buttons[action])}
        </AccountStickyBar>
      ) : null}
      {/* Not with the bar: an order that moved on may have no button left while the pop-up still says why the cancel was refused. */}
      <ReturnDialog open={returning} onOpenChange={setReturning} dict={dict} />
      <CancelOrderDialog
        order={order} open={cancelling} onOpenChange={setCancelling} onOrder={onOrder}
        dict={dict.cancel} closeLabel={dict.close} finalFocus={() => bar.current?.querySelector('button') ?? null}
      />
    </>
  );
}

/**
 * The detail's back link, "Lịch sử đơn hàng" (blue, with its chevron; `1327:66473`, `1424:103530`). Opened from the order list it goes
 * Back, so the shopper lands on the tab, page and scroll they left; opened any other way it goes to `/account/orders` (spec #425).
 *
 * @summary The order detail's back link to the order history.
 */
export function OrderBackLink({ locale, label }: { locale: Locale; label: string }) {
  const router = useRouter();
  const pathname = usePathname();
  // Read once the detail is on screen (it spends the list's mark); nothing on screen depends on it, so a ref and not state.
  const fromList = useRef(false);
  useEffect(() => { fromList.current = openedFromList(pathname); }, [pathname]);
  return (
    <Link
      href={`/${locale}/account/orders`}
      onClick={(event) => {
        if (!fromList.current || !isPlainClick(event)) return;
        event.preventDefault();
        router.back();
      }}
      className="inline-flex w-fit items-center gap-2 text-body-16 text-blue hover:underline lg:text-body-18"
    >
      <ChevronLeft aria-hidden className="size-6" />
      {label}
    </Link>
  );
}
