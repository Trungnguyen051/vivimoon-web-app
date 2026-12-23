'use client';
import { MAX_LINE_QUANTITY } from '@/lib/api/schemas/cart';
import { useEffect, useRef, useState } from 'react';
import type { DefaultRx, LensPower, LineRx, PurchaseUnit } from '@/lib/api/schemas/rx';
import { useDefaultRx } from '@/features/session/default-rx';

/** The powers a buy box starts on (spec #384), stored below zero as the read gives them. */
export type StartingPowers = { left: number; right: number };

/**
 * Each eye starts on its saved power when that is an available chip, else on the first available
 * power; with no Default Rx both start on the first available one. With none available both sit on
 * the first chip, which is disabled, and so are the buttons.
 */
export function startingPowers(powers: LensPower[], defaultRx: DefaultRx | null): StartingPowers {
  const first = (powers.find((p) => p.available) ?? powers[0])?.sph ?? 0;
  const offered = (sph: number | undefined) =>
    sph !== undefined && powers.some((p) => p.available && p.sph === sph) ? sph : first;
  return { left: offered(defaultRx?.left), right: offered(defaultRx?.right) };
}

/** The line's prescription, fed to `lineKey()` in the same form as before the chips (spec #384). */
export function lineRx(unit: PurchaseUnit, left: number, right: number): LineRx {
  return unit === 'single' ? { sph: left } : { sameBothEyes: false, left: { sph: left }, right: { sph: right } };
}

/**
 * The buy box's state: unit, a power per eye and quantity (spec #384). A host that shares it (the
 * product page with its bar and sheet) calls this once and hands it to each `AddToCart`; otherwise
 * the buy box calls it itself. A Default Rx that loads later replaces the start unless the shopper
 * has already picked.
 */
export function useBuyBox(powers: LensPower[]) {
  const { defaultRx } = useDefaultRx();
  const [unit, setUnit] = useState<PurchaseUnit>('pair');
  const [eyes, setEyes] = useState(() => startingPowers(powers, defaultRx));
  const [quantity, setQuantityState] = useState(1);
  const picked = useRef(false);

  useEffect(() => {
    if (defaultRx && !picked.current) setEyes(startingPowers(powers, defaultRx));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultRx?.left, defaultRx?.right]);

  const pick = (eye: 'left' | 'right', sph: number) => {
    picked.current = true;
    // One lens is bought at the left eye's power, so its grid moves both: switching unit keeps it.
    setEyes((e) => (unit === 'single' ? { left: sph, right: sph } : { ...e, [eye]: sph }));
  };

  return {
    unit, left: eyes.left, right: eyes.right, quantity,
    canBuy: powers.some((p) => p.available),
    setUnit,
    pick,
    setQuantity: (next: number) => setQuantityState(Math.min(MAX_LINE_QUANTITY, Math.max(1, next))),
  };
}

export type BuyBoxState = ReturnType<typeof useBuyBox>;
