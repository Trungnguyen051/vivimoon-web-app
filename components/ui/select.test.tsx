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
    await userEvent.click(screen.getByRole('combobox', { name: 'Tỉnh' }));
    expect(await screen.findByRole('listbox', { name: 'Tỉnh' })).toBeInTheDocument();
  });
});
