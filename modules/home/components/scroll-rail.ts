import { WebComponent, html } from '@webjsdev/core';
import { createRef, ref } from '@webjsdev/core/directives';

/**
 * Previous/next arrows for a horizontal track. The `head` slot sits beside the
 * arrows; the default slot holds one or more tracks, and the arrows scroll
 * whichever track is visible.
 */
class ScrollRail extends WebComponent({ label: String }) {
  private trackSlot = createRef<HTMLSlotElement>();

  constructor() {
    super();
    this.label = 'items';
  }

  private step(direction: number) {
    const track = this.trackSlot.value?.assignedElements().find((el) => el instanceof HTMLElement && el.offsetParent !== null);
    if (!(track instanceof HTMLElement)) return;
    const card = track.firstElementChild;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    const width = card ? card.getBoundingClientRect().width + gap : track.clientWidth * 0.8;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({ left: width * direction, behavior: reduce ? 'auto' : 'smooth' });
  }

  render() {
    const arrow = 'grid size-10 cursor-pointer place-items-center rounded-full bg-surface-2 text-text transition-colors duration-140 hover:bg-surface-3';
    return html`
      <div class="mx-auto flex w-[min(100%_-_40px,1200px)] items-end justify-between gap-6 md:w-[min(100%_-_64px,1200px)]">
        <slot name="head"></slot>
        <div class="hidden shrink-0 gap-2 md:flex">
          <button type="button" class=${arrow} aria-label=${`Previous ${this.label}`} @click=${() => this.step(-1)}>
            <svg class="size-5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-chevron-left"></use></svg>
          </button>
          <button type="button" class=${arrow} aria-label=${`Next ${this.label}`} @click=${() => this.step(1)}>
            <svg class="size-5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-chevron-right"></use></svg>
          </button>
        </div>
      </div>
      <slot ${ref(this.trackSlot)}></slot>
    `;
  }
}
ScrollRail.register('scroll-rail');
