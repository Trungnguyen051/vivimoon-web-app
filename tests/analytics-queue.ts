/** Every command queued for Google in this window, first to last, as plain arrays. */
export const queued = (): unknown[][] => (window.dataLayer ?? []).map((command) => Array.from(command));
