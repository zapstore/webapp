import { WebComponent, html, signal } from '@webjsdev/core';
import { createRef, ref } from '@webjsdev/core/directives';
import { icon } from '#lib/utils/icons.ts';
import type { RemoteSigner } from '#lib/utils/nostr/nip46.ts';
import { OVERLAY, OVERLAY_SCROLL, buttonClass, closeButton } from '#lib/utils/ui.ts';
import { leaveSignIn, signInWithBunker, signInWithExtension } from '../utils/sign-in.ts';

export const SIGN_IN_ID = 'sign-in-dialog';
const TILE = 'flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl bg-surface-2 px-5 pt-6 pb-5 text-body font-medium transition-colors duration-140 hover:bg-surface-3 disabled:cursor-wait disabled:opacity-65';

/** Opens the sign-in dialog from anywhere on the page, such as a "Sign in to comment" line. */
export function openSignIn(): void {
  (document.getElementById(SIGN_IN_ID) as (HTMLElement & { showPopover?: () => void }) | null)?.showPopover?.();
}

/**
 * The sign-in dialog the header's Sign in button opens, as on the old site: a browser extension or a Nostr Connect
 * (bunker) link. It signs one challenge and stays on the page the visitor was on, or goes to the dashboard from the home page.
 */
class SignInDialog extends WebComponent({}) {
  private step = signal<'choose' | 'bunker'>('choose');
  private busy = signal(false);
  private status = signal('');
  private error = signal('');
  private bunker = signal('');
  private remote: RemoteSigner | null = null;
  private input = createRef<HTMLInputElement>();

  private reset() {
    this.remote?.close();
    this.remote = null;
    this.step.set('choose');
    this.busy.set(false);
    this.status.set('');
    this.error.set('');
    this.bunker.set('');
  }

  private onToggle = (e: Event) => {
    if ((e as Event & { newState?: string }).newState === 'closed') this.reset();
    else if (this.step.get() === 'bunker') this.input.value?.focus();
  };

  private async attempt(run: () => Promise<void>) {
    if (this.busy.get()) return;
    this.error.set('');
    this.status.set('');
    this.busy.set(true);
    try {
      await run();
      leaveSignIn();
    } catch (err) {
      this.status.set('');
      this.error.set(err instanceof Error ? err.message : 'Sign-in failed.');
      this.busy.set(false);
    }
  }

  private toBunker() {
    this.error.set('');
    this.step.set('bunker');
    queueMicrotask(() => this.input.value?.focus());
  }

  render() {
    const step = this.step.get();
    const busy = this.busy.get();
    const status = this.status.get();
    const error = this.error.get();
    return html`
      <div id=${SIGN_IN_ID} popover aria-labelledby="sign-in-heading" @toggle=${this.onToggle} class="w-[min(100%_-_24px,520px)] ${OVERLAY}">
        ${closeButton(SIGN_IN_ID, 'absolute top-3 right-3')}
        <div class="p-5 md:p-6 ${OVERLAY_SCROLL}">
          <h2 id="sign-in-heading" class="pr-10 text-title-3">Sign in</h2>
          <p class="mt-1 text-body-sm text-text-2">Connect your Nostr profile to comment, zap and manage your apps.</p>
          ${step === 'choose' ? html`
            <div class="mt-5 grid gap-3 sm:grid-cols-2">
              <button type="button" class=${TILE} ?disabled=${busy} @click=${() => this.attempt(() => signInWithExtension((t) => this.status.set(t)))}>
                ${icon('puzzle', 'size-8 text-text-2')}Browser extension
              </button>
              <button type="button" class=${TILE} ?disabled=${busy} @click=${() => this.toBunker()}>
                ${icon('key', 'size-8 text-text-2')}Nostr Connect
              </button>
            </div>
          ` : html`
            <form class="mt-5 grid gap-3" @submit=${(e: Event) => { e.preventDefault(); void this.attempt(() => signInWithBunker(this.bunker.get(), (t) => this.status.set(t), (r) => { this.remote = r; })); }}>
              <label for="sign-in-bunker" class="text-body-sm font-medium text-text-2">Connection string</label>
              <input ${ref(this.input)} id="sign-in-bunker" type="text" inputmode="url" autocomplete="off" spellcheck="false" autocapitalize="off" placeholder="bunker://…" .value=${this.bunker.get()} @input=${(e: Event) => this.bunker.set((e.target as HTMLInputElement).value)} class="h-11 min-w-0 rounded-control border border-line-strong bg-surface-1 px-3 text-body text-text outline-none placeholder:text-text-3 focus:border-action-text">
              <div class="flex gap-3">
                <button type="button" class=${buttonClass('outline', 'md', 'shrink-0')} ?disabled=${busy} @click=${() => { this.reset(); }}>Back</button>
                <button type="submit" class=${buttonClass('primary', 'md', 'min-w-0 flex-1')} ?disabled=${busy}>${busy ? 'Connecting…' : 'Connect'}</button>
              </div>
            </form>
          `}
          ${status ? html`<p class="mt-4 text-body-sm leading-[1.5] text-text-2" aria-live="polite">${status}</p>` : ''}
          ${error ? html`<p role="alert" class="mt-4 rounded-md bg-danger-tint px-4 py-3 text-body-sm leading-[1.5] text-danger">${error}</p>` : ''}
        </div>
      </div>
    `;
  }
}
SignInDialog.register('sign-in-dialog');
