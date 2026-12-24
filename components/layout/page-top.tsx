/**
 * For a page whose title stands above its loading screen, in the layout: first in the page and first in its loading screen. Next scrolls a
 * new page to where its own part starts, below the title; this puts that start at the top of the document. It draws nothing.
 *
 * @summary Makes a page that starts below its layout's title open at the top.
 */
export const PageTop = () => <span aria-hidden className="absolute top-0 left-0" />;
