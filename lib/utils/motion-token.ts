/** A motion token's value, read from the theme (#310), so an animation run by script holds no timing of its own. */
export const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** A duration token in milliseconds: the built CSS may write it in seconds (`600ms` ships as `.6s`). */
export const duration = (name: string) => {
  const value = token(`--transition-duration-${name}`);
  return parseFloat(value) * (value.endsWith('ms') ? 1 : 1000);
};
