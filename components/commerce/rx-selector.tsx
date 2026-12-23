'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Eye, Glasses01, InfoCircle } from '@untitledui/icons';
import type { LensPower, PurchaseUnit } from '@/lib/api/schemas/rx';
import { chipPower } from '@/lib/products/rx-ranges';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { Separator } from '@/components/ui/separator';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { PowerChip } from './power-chip';
import type { BuyBoxState } from './use-buy-box';

/**
 * Which frame the buy box follows (spec #384): desktop quick-add (1095:20870), mobile quick-add
 * (1127:1444), the product page (1095:26210, 1129:2463) or the mobile "Chọn độ cận" sheet (1129:4497).
 */
export type BuyBoxPlacement = 'quickDesktop' | 'quickMobile' | 'page' | 'sheet';

/**
 * What each placement changes, and only that (spec #384): the two grids side by side on desktop or
 * stacked on mobile, the chips per row, whether the quantity label names the unit, where the
 * buttons sit (quick-add desktop: "Xem chi tiết" and "Thêm vào giỏ"; the mobile sheets: both,
 * pinned to the bottom; the page: both, in the flow on desktop and in the sticky bar on a phone),
 * and whether the price heads the buy box (mobile quick-add and the sheet draw it beside the
 * picture instead, 1127:1444, 1129:4686).
 */
export const PLACEMENTS: Record<BuyBoxPlacement, {
  eyes: string; chips: string; quantityPerUnit: boolean; buttons: 'withDetails' | 'pinned' | 'inline'; showsPrice: boolean;
  /** Classes for the rule over the quantity: the phone's product page draws none (1129:2463); the sheets and desktop do. */
  quantityRule?: string;
}> = {
  quickDesktop: { eyes: 'grid grid-cols-2 gap-4', chips: 'grid grid-cols-[repeat(4,44px)] gap-2', quantityPerUnit: true, buttons: 'withDetails', showsPrice: true },
  // On a phone the chips wrap with the drawn gap (4px in 1127:1444, 6px in 1129:2463 and 1129:4497), so the
  // drawn seven or six fit a row at 375 and a narrower screen takes fewer, never spilling past its edge.
  quickMobile: {
    eyes: 'flex flex-col gap-4', chips: 'flex flex-wrap gap-1', quantityPerUnit: true, buttons: 'pinned', showsPrice: false,
  },
  // Desktop draws six chips a row, 304px, and the eyes side by side. The column holds both from a 1384 window; under that, not drawn, the eyes stack as on a phone (#555).
  page: {
    eyes: 'flex flex-col gap-4 lg:grid lg:grid-cols-[repeat(auto-fit,minmax(min(304px,100%),1fr))]', chips: 'flex flex-wrap gap-1.5 lg:max-w-76 lg:gap-2',
    quantityPerUnit: false, buttons: 'inline', showsPrice: true, quantityRule: 'max-lg:hidden',
  },
  sheet: { eyes: 'flex flex-col gap-4', chips: 'flex flex-wrap gap-1.5', quantityPerUnit: false, buttons: 'pinned', showsPrice: false },
};

const UNITS = [
  { unit: 'pair', Icon: Glasses01 },
  { unit: 'single', Icon: Eye },
] as const satisfies readonly { unit: PurchaseUnit; Icon: unknown }[];

function PowerGrid({ title, powers, value, onPick, chips }: {
  title: string; powers: LensPower[]; value: number; onPick: (sph: number) => void; chips: string;
}) {
  const titleId = useId();
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p id={titleId} className="text-body-14 text-neutral-1 lg:text-body-16">{title}</p>
      <ToggleGroup aria-labelledby={titleId} value={powers.filter((p) => p.available && p.sph === value).map((p) => String(p.sph))} className={chips}>
        {powers.map((p) => (
          // On the chip, not the group: a press on the chosen power is a pick too, which a Default Rx that loads later must not undo.
          <PowerChip key={p.sph} value={String(p.sph)} disabled={!p.available} onPressedChange={() => onPick(p.sph)}>
            {chipPower(p.sph)}
          </PowerChip>
        ))}
      </ToggleGroup>
    </div>
  );
}

/**
 * "Lưu ý khi chọn độ cận": the three drawn lines (1095:28257, 1253:59786), shown on hover and focus
 * with a mouse or keyboard, and toggled by a tap on a touch screen.
 */
function PowerHint({ dict }: { dict: Dictionary }) {
  const [open, setOpen] = useState(false);
  const touch = useRef(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const actions = useRef<{ unmount: () => void; close: () => void }>(null);
  const id = useId();
  // Escape closes the hint and nothing around it. Taken before anyone else hears it: a Base UI popover that is not inside
  // another popover starts a floating tree of its own, however it was opened, so the pop-up or sheet around the hint does
  // not know the hint is open. With focus elsewhere (opened by hover) both would close.
  // Tab closes it before the browser moves focus: Base UI's focus guards around the open hint's button would take that
  // focus and then unmount with it. Two flushes, because the panel's own guards outlive the close by a frame.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        flushSync(() => setOpen(false));
        flushSync(() => actions.current?.unmount());
      }
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [open]);
  return (
    <div ref={wrapper} className="relative self-start">
      <Popover
        open={open}
        actionsRef={actions}
        onOpenChange={(next, details) => {
          // A press toggles on a touch screen only: with a mouse or keyboard, hover and focus have already opened it.
          // Cancelled, not just ignored, or Base UI counts the hint as opened by the press and keeps it when the mouse leaves.
          const press = details.reason === 'trigger-press';
          if (press && !touch.current) return details.cancel();
          if (press) touch.current = false;
          setOpen(next);
        }}
      >
        <PopoverTrigger
          openOnHover
          delay={0}
          aria-haspopup={false}
          aria-describedby={open ? id : undefined}
          onPointerDown={(e) => { touch.current = e.pointerType !== 'mouse'; }}
          onFocus={() => { if (!touch.current) setOpen(true); }}
          onBlur={() => setOpen(false)}
          className="flex items-center gap-1 rounded-sm text-body-12 text-blue focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none lg:gap-2 lg:text-body-16"
        >
          <InfoCircle aria-hidden className="size-4 lg:size-6" />
          {dict.rx.hint.title}
        </PopoverTrigger>
        <PopoverContent
          inline={wrapper}
          id={id}
          role="tooltip"
          initialFocus={false}
          finalFocus={false}
          className="absolute bottom-full left-0 z-10 mb-2 w-max max-w-[calc(100vw-2rem)] rounded-lg bg-neutral-1 p-2 text-body-12 text-white lg:left-3 lg:-translate-x-1/2 lg:text-body-14"
        >
          <ul className="list-disc pl-5">
            {Object.entries(dict.rx.hint.lines).map(([key, line]) => <li key={key}>{line}</li>)}
          </ul>
          <span aria-hidden className="absolute -bottom-1 left-1.5 size-2.5 rotate-45 bg-neutral-1 lg:left-1/2 lg:-translate-x-1/2" />
        </PopoverContent>
      </Popover>
    </div>
  );
}

/**
 * The buy box's "Mua theo đôi" / "Mua theo chiếc" switch, its power chips from the read (two grids
 * for a pair, one "Độ cận" grid for one lens) and the "Lưu ý khi chọn độ cận" hint. Takes props and
 * never fetches; the choice lives in the buy box's state.
 *
 * @summary The buy box's unit switch and power chips; for the product list's power filter use `PowerBox`.
 */
export function RxSelector({ box, powers, placement, dict }: {
  /** The buy box's state, from `useBuyBox`. */
  box: BuyBoxState;
  /** The read's powers, one list for both eyes. */
  powers: LensPower[];
  placement: BuyBoxPlacement;
  dict: Dictionary;
}) {
  const { eyes, chips } = PLACEMENTS[placement];
  return (
    <div className="flex flex-col gap-4">
      {/* A phone draws the two halves flush, 14px text by a 20px icon (1129:2504); desktop keeps its 16px and 24px. Below 360, and on desktop in a column under 368 (neither drawn), the text steps down so both labels still fit. */}
      <ToggleGroup aria-label={dict.pdp.buyAs} value={[box.unit]} onValueChange={([unit]) => box.setUnit(unit)} className="@container rounded-xl bg-neutral-6 p-1 lg:gap-1.5">
        {UNITS.map(({ unit, Icon }) => (
          <ToggleGroupItem
            key={unit}
            value={unit}
            className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-2.5 py-2 text-body-14 whitespace-nowrap text-neutral-2 max-[359px]:gap-1 max-[359px]:px-1.5 max-[359px]:text-body-12 aria-pressed:bg-neutral-1 aria-pressed:text-white lg:text-body-16 lg:@max-[360px]:gap-1 lg:@max-[360px]:px-1.5 lg:@max-[360px]:text-body-12"
          >
            <Icon aria-hidden className="size-5 shrink-0 lg:size-6 lg:@max-[360px]:size-5" />
            {dict.pdp.unitOptions[unit]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {/* The phone frames draw no rule under the switch (1129:2463, 1129:4497, 1127:1444); desktop's do. */}
      <Separator className="bg-neutral-5 max-lg:hidden" />
      {box.unit === 'pair' ? (
        <div className={eyes}>
          <PowerGrid title={dict.rx.leftGrid} powers={powers} value={box.left} onPick={(sph) => box.pick('left', sph)} chips={chips} />
          <PowerGrid title={dict.rx.rightGrid} powers={powers} value={box.right} onPick={(sph) => box.pick('right', sph)} chips={chips} />
        </div>
      ) : (
        <PowerGrid title={dict.rx.power} powers={powers} value={box.left} onPick={(sph) => box.pick('left', sph)} chips={chips} />
      )}
      <PowerHint dict={dict} />
    </div>
  );
}
