import type { StoryContext } from '@storybook/nextjs-vite';
import { expect, waitFor, within } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';

const name = getDictionary('vi').rx.hint.title;

/** Every place's check that the power hint never traps the keyboard or outlives the mouse. Focus ends where it began, for the shot. */
export async function hintLetsGo(user: StoryContext['userEvent'], place: HTMLElement) {
  const start = document.activeElement as HTMLElement;
  const hint = within(place).getByRole('button', { name });
  const shown = () => waitFor(() => expect(within(place).getByRole('tooltip')).toBeVisible());
  const gone = () => waitFor(() => expect(within(place).queryByRole('tooltip')).not.toBeInTheDocument());
  const controls = [...place.querySelectorAll<HTMLElement>('button:enabled, a[href], input:enabled')].filter((el) => el.tabIndex >= 0 && el.checkVisibility());
  const [previous, next] = [controls[controls.indexOf(hint) - 1], controls[controls.indexOf(hint) + 1]];

  // One Tab leaves the hint for the control beside it, either way.
  for (const [from, to, shift] of [[previous, next, false], [next, previous, true]] as const) {
    from.focus();
    await user.tab({ shift });
    await expect(hint).toHaveFocus();
    await shown();
    await user.tab({ shift });
    await expect(to).toHaveFocus();
    await gone();
  }

  // A click while it is open by hover does not pin it.
  await user.hover(hint);
  await shown();
  await user.click(hint);
  await expect(within(place).getByRole('tooltip')).toBeVisible();
  await user.unhover(hint);
  await gone();

  hint.blur();
  if (start !== document.body) start.focus();
}
