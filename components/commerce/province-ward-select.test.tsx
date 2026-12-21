import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locations } from '@/content/mock';
import { ProvinceWardSelect, type ProvinceWardSelectProps } from './province-ward-select';

const dict = getDictionary('en');
const t = dict.checkout;

function Harness(props: Partial<ProvinceWardSelectProps>) {
  const [province, setProvince] = useState('');
  const [ward, setWard] = useState('');
  return (
    <ProvinceWardSelect
      dict={dict} province={province} ward={ward} onProvinceChange={setProvince} onWardChange={setWard}
      provinces={Object.keys(locations)} wards={locations[province] ?? []} {...props}
    />
  );
}

async function pick(label: string, name: string) {
  await userEvent.click(screen.getByLabelText(label));
  await userEvent.click(await screen.findByRole('option', { name }));
}

describe('ProvinceWardSelect', () => {
  it('keeps the ward disabled until a province is picked, then offers that province\'s wards', async () => {
    render(<Harness />);
    expect(screen.getByLabelText(t.ward)).toBeDisabled();
    await pick(t.province, 'Hà Nội');
    expect(screen.getByLabelText(t.ward)).toBeEnabled();
    await userEvent.click(screen.getByLabelText(t.ward));
    for (const ward of locations['Hà Nội']) expect(await screen.findByRole('option', { name: ward })).toBeInTheDocument();
  });

  it('clears the ward when another province is picked', async () => {
    render(<Harness />);
    await pick(t.province, 'Hà Nội');
    await pick(t.ward, 'Đại Mỗ');
    expect(screen.getByLabelText(t.ward)).toHaveTextContent('Đại Mỗ');
    await pick(t.province, 'Đà Nẵng');
    expect(screen.getByLabelText(t.ward)).toHaveTextContent(t.locations.selectWard);
  });

  it('disables both selects while the lists load', () => {
    render(<Harness provincesLoading wardsLoading />);
    expect(screen.getByLabelText(t.province)).toBeDisabled();
    expect(screen.getByLabelText(t.ward)).toBeDisabled();
  });

  it('shows one notice with a retry when the read fails', async () => {
    const onRetry = vi.fn();
    render(<Harness failed onRetry={onRetry} />);
    expect(screen.getAllByText(t.locations.loadFailed)).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: t.locations.retry }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
