import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ViewTransition } from 'react';

/**
 * Next bundles its own React for app code, but tests, types and Storybook use the installed
 * one, which must be 19.3 or later to export `<ViewTransition>` (#309). On 19.2 this import is
 * `undefined` and the render throws.
 */
describe('ViewTransition on the installed React', () => {
  it('renders its children', () => {
    render(
      <ViewTransition>
        <p>Trang mới</p>
      </ViewTransition>,
    );
    expect(screen.getByText('Trang mới')).toBeInTheDocument();
  });
});
