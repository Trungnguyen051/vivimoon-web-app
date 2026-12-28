import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CartLineItem } from './cart-line-item';
import { lineTitle } from './line-summary';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { lineKey } from '@/lib/cart/line-key';
import { MAX_LINE_QUANTITY } from '@/lib/api/schemas/cart';
import type { CartLine } from '@/features/cart/cart.types';
import type { RxInput } from '@/lib/api/schemas/rx';
import { accessories } from '@/content/mock';

const dict = getDictionary('en');
const line: CartLine = {
  lineKey: lineKey('v1'),
  productId: 'p1', variantId: 'v1', name: 'Aqua', sku: 'S1',
  unitPrice: 125_000, currency: 'VND', quantity: 2,
};
const rx: RxInput = { sameBothEyes: true, right: { sph: -2.5 }, left: { sph: -2.5 } };
const lineWithRx: CartLine = { ...line, lineKey: lineKey('v1', rx), rx: rx as CartLine['rx'] };

describe('CartLineItem', () => {
  it('renders the server-priced line total', () => {
    render(<CartLineItem line={line} locale="en" dict={dict} lineTotal={250_000} onQty={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getByText('250.000₫')).toBeInTheDocument();
  });

  it('shows a pending placeholder before the server has priced the line', () => {
    // The client never multiplies unitPrice by quantity — money is server-owned.
    render(<CartLineItem line={line} locale="en" dict={dict} onQty={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.queryByText('250.000₫')).not.toBeInTheDocument();
  });

  it('addresses the line by lineKey, not variantId', async () => {
    // Two lines can share a variantId and differ only by prescription.
    const onRemove = vi.fn();
    const onQty = vi.fn();
    render(<CartLineItem line={line} locale="en" dict={dict} onQty={onQty} onRemove={onRemove} />);
    await userEvent.click(screen.getByRole('button', { name: new RegExp('^' + dict.cart.remove) }));
    expect(onRemove).toHaveBeenCalledWith(line.lineKey);
    await userEvent.click(screen.getByRole('button', { name: dict.common.increaseQty }));
    expect(onQty).toHaveBeenCalledWith(line.lineKey, 3);
  });

  it.each([
    [1, false],
    [MAX_LINE_QUANTITY, true],
  ])('at %i keeps minus on, since it removes the line, and turns plus off only at the limit', async (quantity, atLimit) => {
    const onQty = vi.fn();
    render(<CartLineItem line={{ ...line, quantity }} locale="en" dict={dict} onQty={onQty} onRemove={vi.fn()} />);
    expect(screen.getByRole('button', { name: dict.common.decreaseQty })).not.toHaveAttribute('aria-disabled', 'true');
    const plus = screen.getByRole('button', { name: dict.common.increaseQty });
    expect(plus.getAttribute('aria-disabled')).toBe(atLimit ? 'true' : null);
    await userEvent.click(plus);
    expect(onQty).toHaveBeenCalledTimes(atLimit ? 0 : 1);
  });

  it('names the line with lineTitle', () => {
    render(<CartLineItem line={line} locale="en" dict={dict} onQty={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getByText(lineTitle(line, dict))).toBeInTheDocument();
  });

  it('renders the line summary when the line has a prescription, so two lines of the same variant are distinguishable', () => {
    render(<CartLineItem line={lineWithRx} locale="en" dict={dict} onQty={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getByText("1 pair · L −2.50 · R −2.50")).toBeInTheDocument();
  });

  it('renders no line summary for a line without a prescription', () => {
    render(<CartLineItem line={line} locale="en" dict={dict} onQty={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.queryByText(/1 (pair|lens)/)).not.toBeInTheDocument();
  });

  it('falls back to the SKU for a colorless line, so two same-named lines stay distinguishable', () => {
    render(<CartLineItem line={line} locale="en" dict={dict} onQty={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getByText(line.sku)).toBeInTheDocument();
  });

  it('shows color instead of SKU for a line that has one', () => {
    const coloredLine: CartLine = { ...line, color: 'Hazel Brown' };
    render(<CartLineItem line={coloredLine} locale="en" dict={dict} onQty={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getByText('Hazel Brown')).toBeInTheDocument();
    expect(screen.queryByText(line.sku)).not.toBeInTheDocument();
  });

  describe('an accessory line (Product Kind)', () => {
    const viDict = getDictionary('vi');
    const nuocNgam = accessories.find((a) => a.id === 'a-nuoc-ngam')!;
    const accessoryLine: CartLine = {
      lineKey: lineKey('a-nuoc-ngam-120'), productId: 'a-nuoc-ngam', variantId: 'a-nuoc-ngam-120',
      name: 'Nước ngâm lens', sku: 'NNL-120', variantLabel: '120ml', unitPrice: 20_000, currency: 'VND', quantity: 1,
    };

    it('shows its variant in the shared line-summary format, not its SKU', () => {
      render(<CartLineItem line={accessoryLine} accessory={nuocNgam} locale="vi" dict={viDict} onQty={vi.fn()} onRemove={vi.fn()} onVariant={vi.fn()} />);
      expect(screen.getByText('120ml · x1')).toBeInTheDocument();
      expect(screen.queryByText('NNL-120')).not.toBeInTheDocument();
      expect(screen.getByRole('combobox', { name: viDict.cart.accessoryOptions.volume })).toHaveTextContent('Dung tích 120ml');
    });

    it('changes the variant from its picker, addressed by lineKey', async () => {
      const onVariant = vi.fn();
      render(<CartLineItem line={accessoryLine} accessory={nuocNgam} locale="vi" dict={viDict} onQty={vi.fn()} onRemove={vi.fn()} onVariant={onVariant} />);
      await userEvent.click(screen.getByRole('combobox', { name: viDict.cart.accessoryOptions.volume }));
      await userEvent.click(await screen.findByRole('option', { name: 'Dung tích 360ml' }));
      expect(onVariant).toHaveBeenCalledWith(accessoryLine.lineKey, nuocNgam.variants[1]);
    });

    it('names a single-variant accessory without a picker', () => {
      const drops = accessories.find((a) => a.id === 'a-nuoc-nho-mat')!;
      const line = { ...accessoryLine, productId: drops.id, variantId: drops.variants[0].id, variantLabel: '15ml' };
      render(<CartLineItem line={line} accessory={drops} locale="vi" dict={viDict} onQty={vi.fn()} onRemove={vi.fn()} onVariant={vi.fn()} />);
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
      expect(screen.getByText('Dung tích 15ml')).toBeInTheDocument();
    });
  });

  describe('a lens line as the frames draw it (spec #399)', () => {
    const viDict = getDictionary('vi');
    const pairRx = { sameBothEyes: false, left: { sph: -2.5 }, right: { sph: -3 } } as CartLine['rx'];
    const pair: CartLine = { ...line, lineKey: lineKey('v1', pairRx as RxInput), purchaseUnit: 'pair', rx: pairRx };
    const powers = [{ sph: 0, available: true }, { sph: -2.5, available: true }, { sph: -3, available: true }, { sph: -3.5, available: false }];
    const gift = { productId: 'g1', variantId: 'gv1', name: 'Kits yêu mắt', quantity: 1, lineTotal: 0 as const, reason: 'product' as const, forProductId: 'p1' };
    const renderPair = (props: Partial<Parameters<typeof CartLineItem>[0]> = {}) =>
      render(<CartLineItem line={pair} locale="vi" dict={viDict} powers={powers} onEdit={vi.fn()} onQty={vi.fn()} onRemove={vi.fn()} {...props} />);

    it('names "Xoá" with its text, and has a unit select and one power select per eye, left first', () => {
      renderPair();
      expect(screen.getByRole('button', { name: /^Xoá/ })).toBeInTheDocument();
      expect(screen.getByRole('combobox', { name: viDict.pdp.buyAs })).toHaveTextContent('Mua theo đôi');
      const eyes = screen.getAllByRole('combobox').slice(1);
      expect(eyes.map((e) => e.getAttribute('aria-label'))).toEqual([viDict.rx.leftEye, viDict.rx.rightEye]);
      expect(eyes.map((e) => e.textContent)).toEqual(['2.5', '3.0']);
    });

    it('a single lens has one power select', () => {
      const single = { ...line, purchaseUnit: 'single' as const, rx: { sph: -2.5 } as CartLine['rx'] };
      renderPair({ line: single });
      expect(screen.getByRole('combobox', { name: viDict.pdp.buyAs })).toHaveTextContent('Mua theo chiếc');
      expect(screen.getAllByRole('combobox')).toHaveLength(2);
      expect(screen.getByRole('combobox', { name: viDict.rx.power })).toBeInTheDocument();
    });

    it('offers the lens powers in their order, an unavailable one disabled, and edits the line when one is picked', async () => {
      const onEdit = vi.fn();
      renderPair({ onEdit });
      await userEvent.click(screen.getByRole('combobox', { name: viDict.rx.rightEye }));
      const options = await screen.findAllByRole('option');
      expect(options.map((o) => o.textContent)).toEqual(['0', '2.5', '3.0', '3.5']);
      expect(options[3]).toHaveAttribute('aria-disabled', 'true');
      await userEvent.click(options[1]);
      expect(onEdit).toHaveBeenCalledWith(pair.lineKey, expect.objectContaining({ rx: expect.objectContaining({ right: { sph: -2.5 } }) }));
    });

    it('switches the unit through the unit select', async () => {
      const onEdit = vi.fn();
      renderPair({ onEdit });
      await userEvent.click(screen.getByRole('combobox', { name: viDict.pdp.buyAs }));
      await userEvent.click(await screen.findByRole('option', { name: 'Mua theo chiếc' }));
      expect(onEdit).toHaveBeenCalledWith(pair.lineKey, expect.objectContaining({ purchaseUnit: 'single', rx: { sph: -2.5 } }));
    });

    it('disables the power selects on the current power while the powers are not loaded, and the line still works', async () => {
      const onQty = vi.fn();
      renderPair({ powers: null, onQty });
      const [left, right] = screen.getAllByRole('combobox').slice(1);
      expect(left).toBeDisabled();
      expect(right).toBeDisabled();
      expect(left).toHaveTextContent('2.5');
      await userEvent.click(screen.getByRole('button', { name: viDict.common.increaseQty }));
      expect(onQty).toHaveBeenCalledWith(pair.lineKey, 3);
    });

    it('shows the pill and the total, and no pill without a percent', () => {
      const { rerender } = renderPair({ lineTotal: 190_000, discountPercent: 28 });
      expect(screen.getByText('-28%')).toBeInTheDocument();
      expect(screen.getByText('190.000₫')).toBeInTheDocument();
      rerender(<CartLineItem line={pair} locale="vi" dict={viDict} powers={powers} lineTotal={190_000} onQty={vi.fn()} onRemove={vi.fn()} />);
      expect(screen.queryByText(/^-\d+%$/)).not.toBeInTheDocument();
    });

    it('draws its Gift under it with "Quà tặng" and the name', () => {
      renderPair({ gifts: [gift] });
      expect(screen.getByText(viDict.cart.giftLabel)).toBeInTheDocument();
      expect(screen.getByText('Kits yêu mắt')).toBeInTheDocument();
    });

    it('a line no longer sold has no selects, no stepper and "—", and can be removed', async () => {
      const onRemove = vi.fn();
      renderPair({ unavailable: true, lineTotal: 190_000, discountPercent: 28, onRemove });
      expect(screen.getByText(viDict.cart.unavailable)).toBeInTheDocument();
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: viDict.common.increaseQty })).not.toBeInTheDocument();
      expect(screen.getByText('—')).toBeInTheDocument();
      expect(screen.queryByText('-28%')).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: /^Xoá/ }));
      expect(onRemove).toHaveBeenCalledWith(pair.lineKey);
    });

    describe('that carries no power yet (ADR-0012)', () => {
      const noPower: CartLine = { ...line, purchaseUnit: 'pair', color: 'Hazel Brown' };
      const pick = async (eye: string, option: string) => {
        await userEvent.click(screen.getByRole('combobox', { name: eye }));
        await userEvent.click(await screen.findByRole('option', { name: option }));
      };

      it('says so once, under its power boxes, keeps its unit and quantity, and shows two empty power selects', () => {
        renderPair({ line: noPower, needsRx: true });
        const words = screen.getByText('Chưa chọn độ cận');
        const [left, right] = screen.getAllByRole('combobox').slice(1);
        expect(right.compareDocumentPosition(words)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        expect(words.compareDocumentPosition(screen.getByRole('button', { name: viDict.common.increaseQty }))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        for (const box of [left, right]) expect(box).toHaveAccessibleDescription('Chưa chọn độ cận');
        expect(screen.queryByText(viDict.cart.unavailable)).not.toBeInTheDocument();
        expect(screen.getByRole('combobox', { name: viDict.pdp.buyAs })).toHaveTextContent('Mua theo đôi');
        expect(screen.getAllByRole('combobox').slice(1).map((e) => e.textContent)).toEqual(['Chọn độ cận', 'Chọn độ cận']);
        expect(screen.getByRole('button', { name: viDict.common.increaseQty })).toBeEnabled();
        expect(screen.getByText('—')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /^Xoá/ })).toBeEnabled();
      });

      it('asks with one short word in English, which its narrow box holds', () => {
        renderPair({ line: noPower, needsRx: true, locale: 'en', dict });
        expect(screen.getAllByRole('combobox').slice(1).map((e) => e.textContent)).toEqual(['Power', 'Power']);
      });

      it('is put right once both eyes are picked, and not before', async () => {
        const onEdit = vi.fn();
        renderPair({ line: noPower, needsRx: true, onEdit });
        await pick(viDict.rx.rightEye, '3.0');
        expect(onEdit).not.toHaveBeenCalled();
        expect(screen.getByRole('combobox', { name: viDict.rx.rightEye })).toHaveTextContent('3.0');
        expect(screen.getByRole('combobox', { name: viDict.rx.leftEye })).toHaveTextContent('Chọn độ cận');
        expect(screen.getByRole('combobox', { name: viDict.rx.leftEye })).toHaveAccessibleDescription('Chưa chọn độ cận');
        expect(screen.getByRole('combobox', { name: viDict.rx.rightEye })).not.toHaveAccessibleDescription();
        await pick(viDict.rx.leftEye, '0');
        expect(onEdit).toHaveBeenCalledExactlyOnceWith(noPower.lineKey, expect.objectContaining({
          purchaseUnit: 'pair', quantity: 2, rx: { sameBothEyes: false, left: { sph: 0 }, right: { sph: -3 } },
        }));
      });

      it('bought singly asks for one power', async () => {
        const onEdit = vi.fn();
        renderPair({ line: { ...noPower, purchaseUnit: 'single' }, needsRx: true, onEdit });
        expect(screen.getAllByRole('combobox')).toHaveLength(2);
        await pick(viDict.rx.power, '2.5');
        expect(onEdit).toHaveBeenCalledExactlyOnceWith(noPower.lineKey, expect.objectContaining({ purchaseUnit: 'single', rx: { sph: -2.5 } }));
      });

      it('changes its unit without making up a power', async () => {
        const onEdit = vi.fn();
        renderPair({ line: noPower, needsRx: true, onEdit });
        await userEvent.click(screen.getByRole('combobox', { name: viDict.pdp.buyAs }));
        await userEvent.click(await screen.findByRole('option', { name: 'Mua theo chiếc' }));
        expect(onEdit).toHaveBeenCalledExactlyOnceWith(noPower.lineKey, expect.objectContaining({ purchaseUnit: 'single', rx: undefined }));
      });
    });
  });
});
