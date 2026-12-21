import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CopyButton } from './copy-button';

describe('CopyButton', () => {
  it('shows the icon override, and swaps it for the check icon while copied', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    render(<CopyButton value="VV-1" label="Copy" copiedLabel="Copied" icon={<i data-testid="mine" />} />);
    expect(screen.getByTestId('mine')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(screen.queryByTestId('mine')).not.toBeInTheDocument();
    expect(await screen.findByText('Copied')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy' }).querySelector('svg.lucide-check')).not.toBeNull();
  });
});
