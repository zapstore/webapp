import { WebComponent, html, signal } from '@webjsdev/core';

/** A 6px-radius copy affordance for a verifiable value. */
class CopyButton extends WebComponent({ value: String, label: String }) {
  private copied = signal(false);
  private timer = 0;

  constructor() {
    super();
    this.value = '';
    this.label = 'Copy';
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this.timer);
  }

  private async copy() {
    try {
      await navigator.clipboard.writeText(this.value);
    } catch {
      return;
    }
    this.copied.set(true);
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.copied.set(false), 1600);
  }

  render() {
    const done = this.copied.get();
    return html`
      <button type="button" @click=${() => this.copy()} aria-label=${`${this.label}: ${this.value}`} class="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-xs border border-line-strong px-2 text-label font-semibold text-text-2 transition-colors duration-140 hover:bg-surface-3 hover:text-text ${done ? 'text-text' : ''}">
        <svg class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true">
          ${done ? html`<path d="m5 12.5 4.5 4.5L19 7.5"/>` : html`<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>`}
        </svg>
        <span aria-live="polite">${done ? 'Copied' : 'Copy'}</span>
      </button>
    `;
  }
}
CopyButton.register('copy-button');
