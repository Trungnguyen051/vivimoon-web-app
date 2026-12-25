import { vi } from 'vitest';

/** jsdom lays nothing out, so Embla finds one stop: this stands every slide 400 wide, side by side, in a window of 400. Call it in a test that ends with `vi.restoreAllMocks`. */
export function layOutSlides() {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(400);
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
    return this.dataset.slot === 'carousel-item' ? [...this.parentElement!.children].indexOf(this) * 400 : 0;
  });
  // Embla reads the last slide's margin, and jsdom answers '' for none.
  document.head.insertAdjacentHTML('beforeend', '<style>[data-slot="carousel-item"] { margin-right: 0px }</style>');
}
