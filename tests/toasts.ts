import { vi, type MockInstance } from 'vitest';
import { toastManager } from '@/features/toast/toast-store';

let add: MockInstance<typeof toastManager.add>;

/** Call in `beforeEach`: starts an empty record of what `showToast` raises (no host is needed). */
export function resetToasts() {
  add = vi.spyOn(toastManager, 'add');
  add.mockClear();
}

/** The newest toast raised since `resetToasts`, or `undefined`. */
export const lastToast = () => {
  const options = add.mock.calls.at(-1)?.[0];
  return options && { tone: options.type, message: options.title };
};
