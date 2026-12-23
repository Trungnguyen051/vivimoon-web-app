import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select';

const list = (trigger: React.ReactNode) => (
  <Select items={{ a: 'Hà Nội', b: 'Đà Nẵng' }} defaultValue="a">
    {trigger}
    <SelectContent>
      <SelectItem value="a">Hà Nội</SelectItem>
      <SelectItem value="b">Đà Nẵng</SelectItem>
    </SelectContent>
  </Select>
);

describe('Select', () => {
  // The three ways a trigger is named in the app (#516): sort and cart; the power box and the sign-up step; province and ward.
  it.each([
    ['aria-label', list(<SelectTrigger aria-label="Tỉnh"><SelectValue /></SelectTrigger>)],
    ["another element's text", <><p id="name">Tỉnh</p>{list(<SelectTrigger aria-labelledby="name"><SelectValue /></SelectTrigger>)}</>],
    ['a label pointing at it', <><label htmlFor="province">Tỉnh</label>{list(<SelectTrigger id="province"><SelectValue /></SelectTrigger>)}</>],
  ])('names its open list as its trigger, named by %s', async (_, ui) => {
    render(ui);
    const trigger = screen.getByRole('combobox', { name: 'Tỉnh' });
    await userEvent.click(trigger);
    const open = await screen.findByRole('listbox', { name: 'Tỉnh' });
    // jsdom reads a list pointed at its trigger as named; Chromium reads the trigger's value instead.
    expect(open).not.toHaveAttribute('aria-labelledby', trigger.id);
  });

  it('names each of two lists as its own trigger', async () => {
    render(<>{list(<SelectTrigger aria-label="Tỉnh"><SelectValue /></SelectTrigger>)}{list(<SelectTrigger aria-label="Phường"><SelectValue /></SelectTrigger>)}</>);
    await userEvent.click(screen.getByRole('combobox', { name: 'Tỉnh' }));
    expect(await screen.findByRole('listbox')).toHaveAccessibleName('Tỉnh');
  });
});
