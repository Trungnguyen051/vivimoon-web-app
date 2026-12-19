'use client';
import Image from 'next/image';
import { useId } from 'react';
import { XClose } from '@untitledui/icons';
import type { DefaultRx } from '@/lib/api/schemas/rx';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils/cn';

/** A power as the box draws it (spec #365): the magnitude, with no minus sign and no trailing zeros. */
const shown = (sph: number) => String(Math.abs(sph));

/**
 * "Độ cận của bạn": one kit Select per eye, listing 0 (no power for that eye) and then the powers
 * the Listing read offers. Pinned at the top of the desktop column (1095:21535) and of the mobile
 * sheet (1253:44778); given `onClose`, it is the mobile page's smaller box with an X (1253:56250).
 * It holds nothing: the power comes in through `rx` and every choice goes out through `onPick`.
 *
 * @summary The product list's power box; for a prescription in the buy box use `RxSelector`.
 */
export function PowerBox({ dict, powers, rx, onPick, onClose }: {
  dict: Dictionary;
  /** The powers the Listing read offers, below zero as the address holds them; 0 is offered first. */
  powers: number[];
  /** The power each eye shows; 0 is none. */
  rx: DefaultRx;
  /** Called with both eyes each time one is chosen. */
  onPick: (rx: DefaultRx) => void;
  /** The mobile page's box only: draws it smaller, with an X that calls this. */
  onClose?: () => void;
}) {
  const t = dict.filters.sidebar.yourRx;
  const titleId = useId();
  const onPage = onClose !== undefined;
  const steps = [0, ...powers];
  // The chosen powers are named too, so one the read does not offer (a saved -6.25) still shows as drawn.
  const items = Object.fromEntries([...steps, rx.left, rx.right].map((s) => [String(s), shown(s)]));

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'flex flex-col gap-4 bg-primary-2',
        onPage ? 'rounded-xl px-3 py-2.5' : 'rounded-lg border border-neutral-5 p-4',
      )}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 id={titleId} className={cn('flex items-center gap-2 text-neutral-1', onPage ? 'text-body-14' : 'text-body-16')}>
            <Image src="/images/listing/power-box-eyes.svg" alt="" width={51} height={24} className="h-6 w-[51px]" />
            {t.title}
          </h2>
          {onPage ? (
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="rounded-sm text-neutral-1 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <XClose className="size-5" aria-hidden />
            </button>
          ) : null}
        </div>
        <p className="text-body-12 text-neutral-2">{t.subtitle}</p>
      </div>
      {/* The pinned box draws its two fields 262px across, also in the wider sheet (1253:44793). */}
      <div className={cn('grid grid-cols-2 gap-2', !onPage && 'max-w-[262px]')}>
        {(['left', 'right'] as const).map((eye) => {
          const labelId = `${titleId}-${eye}`;
          return (
            <div key={eye} className={cn('flex min-w-0 flex-col', onPage ? 'gap-1.5' : 'gap-2')}>
              <p id={labelId} className={cn('text-neutral-1', onPage ? 'text-body-12' : 'text-body-14')}>
                {eye === 'left' ? dict.rx.leftEye : dict.rx.rightEye}
              </p>
              <Select
                value={String(rx[eye])}
                items={items}
                onValueChange={(v) => {
                  if (v !== null) onPick({ ...rx, [eye]: Number(v) });
                }}
              >
                <SelectTrigger
                  aria-labelledby={labelId}
                  // A field, not a call-to-action: the pinned box draws the kit field's desktop size at every width,
                  // the 375px sheet included (1253:44794), so the height and the type are set apart from the kit's `lg:` steps.
                  className={cn('w-full tabular-nums', !onPage && ['h-12 px-4', 'text-body-16 [&_svg]:size-6'])}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="start" alignItemWithTrigger={false} className="max-h-60">
                  {steps.map((s) => (
                    <SelectItem key={s} value={String(s)} className="tabular-nums">
                      {items[String(s)]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          );
        })}
      </div>
    </section>
  );
}
