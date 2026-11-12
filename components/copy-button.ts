import { WebComponent, html, signal } from '@webjsdev/core';

/** A 6px-radius copy affordance for a verifiable value. `compact` is the icon alone, small and quiet, for a table row: it turns into a check once copied. */
class CopyButton extends WebComponent({ value: String, label: String, compact: Boolean }) {
  private copied = signal(false);
  private timer = 0;

  constructor() {
    super();
    this.value = '';
    this.label = 'Copy';
    this.compact = false;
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
    if (this.compact) {
      return html`
        <button type="button" @click=${() => this.copy()} aria-label=${`${this.label}: ${this.value}`} title=${done ? 'Copied' : this.label}
          class="relative inline-grid size-4 shrink-0 cursor-pointer place-items-center rounded-full transition-colors duration-140 before:absolute before:-inset-2 before:content-[''] hover:bg-surface-3 ${done ? 'text-verified' : 'text-text-3 hover:text-text'}">
          ${done ? html`<svg class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"></path></svg>` : html`<svg class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2"></rect><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"></path></svg>`}
          <span class="sr-only" aria-live="polite">${done ? 'Copied' : ''}</span>
        </button>
      `;
    }
    return html`
      <button type="button" @click=${() => this.copy()} aria-label=${`${this.label}: ${this.value}`} class="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-xs border border-line-strong px-2 text-label font-semibold text-text-2 transition-colors duration-140 hover:bg-surface-3 hover:text-text ${done ? 'text-text' : ''}">
        ${done ? html`<svg class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"></path></svg>` : html`<svg class="size-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2"></rect><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"></path></svg>`}
        <span aria-live="polite">${done ? 'Copied' : 'Copy'}</span>
      </button>
    `;
  }
}
CopyButton.register('copy-button');
