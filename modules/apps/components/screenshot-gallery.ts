import { WebComponent, html, signal } from '@webjsdev/core';
import { createRef, ref } from '@webjsdev/core/directives';
import { icon } from '#lib/utils/icons.ts';

/** A swipe or drag past this many pixels moves to the next picture. */
const SWIPE = 50;
const ROUND = 'grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-black/50 text-white transition-colors duration-140 hover:bg-black/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

/**
 * An app's screenshots as a strip of small thumbnails. A click opens the picture at full size over the page,
 * in a native modal dialog: Esc closes it, the arrow keys, the buttons and a swipe move between pictures, and
 * focus returns to the thumbnail it came from. The strip is server-rendered; the viewer's picture is only
 * drawn once it is open.
 */
class ScreenshotGallery extends WebComponent({ images: String, label: String }) {
  private at = signal(0);
  private open = signal(false);
  private dialog = createRef<HTMLDialogElement>();
  private startX = 0;

  constructor() {
    super();
    this.images = '[]';
    this.label = '';
  }

  private list(): string[] {
    try {
      const parsed: unknown = JSON.parse(this.images || '[]');
      return Array.isArray(parsed) ? parsed.filter((src): src is string => typeof src === 'string') : [];
    } catch {
      return [];
    }
  }

  private show(index: number) {
    this.at.set(index);
    this.open.set(true);
    this.dialog.value?.showModal();
    this.warm(index);
  }

  private step(by: number) {
    const total = this.list().length;
    if (total < 2) return;
    const next = (this.at.get() + by + total) % total;
    this.at.set(next);
    this.warm(next);
  }

  /** Fetch the pictures either side, so a step does not wait. */
  private warm(index: number) {
    const list = this.list();
    for (const near of [index - 1, index + 1]) {
      const src = list[(near + list.length) % list.length];
      if (src) new Image().src = src;
    }
  }

  private keydown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') this.step(-1);
    else if (e.key === 'ArrowRight') this.step(1);
    else return;
    e.preventDefault();
  };

  /** A click on the dark area closes it. A click on the picture or a button does not. */
  private press = (e: MouseEvent) => {
    if (!(e.target instanceof Element) || e.target.closest('button, img')) return;
    this.dialog.value?.close();
  };

  render() {
    const list = this.list();
    if (list.length === 0) return html``;
    const total = list.length;
    const at = this.at.get();
    const label = this.label || 'App';
    return html`
      <ul class="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        ${list.map((src, i) => html`
          <li class="w-[108px] shrink-0 snap-start md:w-[132px]">
            <button type="button" @click=${() => this.show(i)} aria-label=${`View ${label} screenshot ${i + 1} of ${total} full size`}
              class="block w-full cursor-zoom-in rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action-text">
              <img src=${src} alt=${`${label} screenshot ${i + 1}`} width="220" height="464" loading=${i < 4 ? 'eager' : 'lazy'} decoding="async" class="aspect-[9/19] w-full rounded-lg bg-surface-1 object-cover object-top ring-1 ring-line">
            </button>
          </li>
        `)}
      </ul>
      <dialog ${ref(this.dialog)} aria-label=${`${label} screenshots`} @keydown=${this.keydown} @click=${this.press} @close=${() => this.open.set(false)}
        class="m-0 size-full max-h-none max-w-none bg-transparent p-0 text-white backdrop:bg-black/90 open:grid">
        ${this.open.get() ? html`
          <div class="relative grid size-full place-items-center p-4 pb-14 md:px-24 md:py-16"
            @touchstart=${(e: TouchEvent) => { this.startX = e.touches[0]?.clientX ?? 0; }}
            @touchend=${(e: TouchEvent) => {
              const dx = (e.changedTouches[0]?.clientX ?? 0) - this.startX;
              if (Math.abs(dx) > SWIPE) this.step(dx < 0 ? 1 : -1);
            }}>
            <img src=${list[at] ?? ''} alt=${`${label} screenshot ${at + 1} of ${total}`} class="max-h-[calc(100dvh_-_84px)] max-w-full rounded-lg object-contain shadow-float md:max-h-[calc(100dvh_-_150px)]">
            <button type="button" @click=${() => this.dialog.value?.close()} aria-label="Close" class="${ROUND} absolute top-3 right-3 md:top-5 md:right-5">${icon('plus', 'size-6 rotate-45')}</button>
            ${total > 1 ? html`
              <button type="button" @click=${() => this.step(-1)} aria-label="Previous screenshot" class="${ROUND} absolute left-3 top-1/2 -translate-y-1/2 md:left-8">${icon('chevron-left', 'size-6')}</button>
              <button type="button" @click=${() => this.step(1)} aria-label="Next screenshot" class="${ROUND} absolute right-3 top-1/2 -translate-y-1/2 md:right-8">${icon('chevron-right', 'size-6')}</button>
              <p class="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-body-sm tabular-nums" aria-live="polite">${at + 1} / ${total}</p>
            ` : ''}
          </div>
        ` : ''}
      </dialog>
    `;
  }
}
ScreenshotGallery.register('screenshot-gallery');
