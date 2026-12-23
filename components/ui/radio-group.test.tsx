import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from './radio-group';

function Group({ value = null, off = [], onPick = () => {} }: { value?: string | null; off?: string[]; onPick?: (value: string) => void }) {
  return (
    <>
      <RadioGroup aria-label="Voucher" value={value} onValueChange={(v) => v && onPick(v)}>
        {['a', 'b', 'c'].map((id) => <label key={id}><RadioGroupItem value={id} disabled={off.includes(id)} />{id}</label>)}
        <Dialog>
          <DialogTrigger>terms</DialogTrigger>
          <DialogContent closeLabel="close"><DialogTitle>Terms</DialogTitle></DialogContent>
        </Dialog>
      </RadioGroup>
    </>
  );
}
const radio = (name: string) => screen.getByRole('radio', { name });

// What the cart's vouchers do to a group while the shopper is elsewhere: another pick comes from a typed code, a voucher
// goes grey when a line is removed. Base UI chooses the Tab stop once, on mount.
describe('RadioGroup: the Tab stop follows the options', () => {
  it('is the picked option after the pick changes from outside', async () => {
    const { rerender } = render(<Group value="a" />);
    rerender(<Group value="c" />);
    await userEvent.tab();
    expect(radio('c')).toHaveFocus();
  });

  it('moves on when the option that held it goes off, so the group stays reachable', async () => {
    const { rerender } = render(<Group />);
    rerender(<Group off={['a']} />);
    await userEvent.tab();
    expect(radio('b')).toHaveFocus();
  });
});

describe('RadioGroup: the Tab stop after a change made while focus is in the group', () => {
  it('is right once focus has left: a refused pick, and an option that went off under the shopper', async () => {
    const { rerender } = render(<Group value="a" />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    expect(radio('b')).toHaveFocus();
    // The server kept "a", and "b" is off now.
    rerender(<Group value="a" off={['b']} />);
    await userEvent.tab({ shift: true });
    expect(document.body).toHaveFocus();
    await userEvent.tab();
    expect(radio('a')).toHaveFocus();
  });
});

describe('RadioGroup: arrow keys', () => {
  it('skip an option that is off, and it cannot be pressed', async () => {
    const onPick = vi.fn();
    render(<Group value="a" off={['b']} onPick={onPick} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    expect(radio('c')).toHaveFocus();
    expect(onPick.mock.calls).toEqual([['c']]);
    await userEvent.click(radio('b'));
    expect(onPick).toHaveBeenCalledTimes(1);
  });

  it('pick nothing from another control in the group, nor from a pop-up it opens', async () => {
    const onPick = vi.fn();
    render(<Group value="a" onPick={onPick} />);
    const terms = screen.getByRole('button', { name: 'terms' });
    terms.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(terms).toHaveFocus();
    await userEvent.click(terms);
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'close' })).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}{Escape}');
    await vi.waitFor(() => expect(terms).toHaveFocus());
    await userEvent.tab({ shift: true });
    expect(radio('a')).toHaveFocus();
    expect(onPick).not.toHaveBeenCalled();
  });
});
