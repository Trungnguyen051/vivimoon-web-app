import type { ReactNode } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Check, Copy04 } from '@untitledui/icons';
import { CopyButton } from './copy-button';

/** What a kit icon draws, to tell which one is on screen. */
const drawing = (icon: ReactNode) => render(icon).container.querySelector('path')!.getAttribute('d');

describe('CopyButton', () => {
  it("draws the kit's copy icon, and the kit's tick while copied", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    render(<CopyButton value="VV-1" label="Copy" copiedLabel="Copied" />);
    const button = screen.getByRole('button', { name: 'Copy' });
    expect(button.querySelector('path')).toHaveAttribute('d', drawing(<Copy04 />));
    await user.click(button);
    expect(await screen.findByText('Copied')).toBeInTheDocument();
    expect(button.querySelector('path')).toHaveAttribute('d', drawing(<Check />));
  });

  it('shows the icon override, and swaps it for the check icon while copied', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    render(<CopyButton value="VV-1" label="Copy" copiedLabel="Copied" icon={<i data-testid="mine" />} />);
    expect(screen.getByTestId('mine')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(screen.queryByTestId('mine')).not.toBeInTheDocument();
    expect(await screen.findByText('Copied')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy' }).querySelector('path')).toHaveAttribute('d', drawing(<Check />));
  });
});
