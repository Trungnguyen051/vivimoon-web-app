import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Dialog, DialogContent, DialogTitle } from './dialog';
import { SheetContent } from './sheet';

/** Checked by `npm run typecheck`, not run: an unused `@ts-expect-error` here fails it. */
export function closeLabelIsRequired() {
  return (
    <>
      {/* @ts-expect-error the close button has only an icon, so a dialog must name it */}
      <DialogContent />
      {/* @ts-expect-error and so must a sheet */}
      <SheetContent />
      <DialogContent showCloseButton={false} />
      <SheetContent showCloseButton={false} />
    </>
  );
}

describe('DialogContent', () => {
  it('names the X with the word its caller passes', () => {
    render(
      <Dialog open>
        <DialogContent closeLabel="Đóng"><DialogTitle>Tiêu đề</DialogTitle></DialogContent>
      </Dialog>,
    );
    expect(screen.getByRole('button', { name: 'Đóng' })).toBeInTheDocument();
  });
});
