import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { SignUpForm } from './sign-up-form';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const dict = getDictionary('en').auth;

// Sign-up → code is the pop-up's now, and its tests moved with it
// (`features/auth/auth-popup.test.tsx`, spec #343). What stays is what only this old page has,
// until #354 deletes it.
describe('SignUpForm', () => {
  it('offers Google and Apple beside the form', () => {
    render(<SignUpForm locale="en" dict={dict} />);
    expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual([
      dict.submitSignUp, dict.continueWithGoogle, dict.continueWithApple,
    ]);
  });
});
