import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FieldError } from './field';

describe('FieldError', () => {
  it('renders nothing while empty, by default', () => {
    render(<FieldError>{null}</FieldError>);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('as a live region, is in the page before its text arrives, taking no room while empty', () => {
    const { rerender } = render(<FieldError live id="line">{undefined}</FieldError>);
    const line = screen.getByRole('alert');
    expect(line).toBeEmptyDOMElement();
    expect(line).toHaveClass('empty:hidden');

    rerender(<FieldError live id="line">Sai mật khẩu</FieldError>);
    expect(screen.getByRole('alert')).toBe(line);
    expect(line).toHaveTextContent('Sai mật khẩu');
  });
});
