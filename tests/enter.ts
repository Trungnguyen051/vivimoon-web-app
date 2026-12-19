import userEvent from '@testing-library/user-event';

/** Fills a field at once, as a paste or a password manager would; typing key by key is for the tests about keys. */
export async function enter(field: HTMLElement, text: string) {
  await userEvent.click(field);
  await userEvent.paste(text);
}
