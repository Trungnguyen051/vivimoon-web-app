/**
 * For a story's `beforeEach`: holds the code step's countdown on the second it starts at, as the frames draw it, since a
 * ticking clock would move the shot. Only its one-second tick is held; `waitFor` polls on a shorter interval.
 */
export function holdCountdown() {
  const realSetInterval = window.setInterval;
  window.setInterval = ((handler: TimerHandler, ms?: number, ...rest: unknown[]) =>
    ms === 1000 ? 0 : realSetInterval(handler, ms, ...rest)) as typeof window.setInterval;
  return () => {
    window.setInterval = realSetInterval;
  };
}
