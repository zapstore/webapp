import { WebComponent, html, signal } from '@webjsdev/core';
import { buttonClass } from '#lib/utils/ui.ts';
import type { RemoteSigner } from '#lib/utils/nostr/nip46.ts';
import { leaveSignIn, signInWithBunker, signInWithExtension } from '../utils/sign-in.ts';

/**
 * The sign-in page's form: a NIP-07 browser extension, or a bunker:// link. Either way the browser signs one
 * challenge. The header's sign-in dialog does the same thing in a dialog, without leaving the page.
 */
class AdminSignIn extends WebComponent({}) {
  private error = signal('');
  private status = signal('');
  private bunker = signal('');
  private busy = signal(false);
  private remote: RemoteSigner | null = null;

  disconnectedCallback() {
    super.disconnectedCallback();
    this.remote?.close();
  }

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
    } finally {
      this.busy.set(false);
    }
  }

  render() {
    const error = this.error.get();
    const status = this.status.get();
    const bunker = this.bunker.get();
    return html`
      <button type="button" class=${buttonClass('primary', 'lg', 'w-full')} ?disabled=${this.busy.get()} @click=${() => this.attempt(() => signInWithExtension((t) => this.status.set(t)))}>Sign in with browser extension</button>
      <p class="mt-1.5 text-caption leading-[1.45] text-text-3">Works with any NIP-07 extension, such as nos2x or Alby.</p>
      <div class="my-6 flex items-center gap-3 text-caption text-text-3" aria-hidden="true"><span class="h-px flex-1 bg-line"></span>or<span class="h-px flex-1 bg-line"></span></div>
      <form class="grid gap-3" @submit=${(e: Event) => { e.preventDefault(); void this.attempt(() => signInWithBunker(bunker, (t) => this.status.set(t), (r) => { this.remote = r; })); }}>
        <label for="bunker-url" class="text-body-sm font-medium text-text-2">Bunker link</label>
        <input id="bunker-url" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="bunker://…" .value=${bunker} @input=${(e: Event) => this.bunker.set((e.target as HTMLInputElement).value)} class="h-10 min-w-0 rounded-control border border-line-strong bg-surface-1 px-3 text-body text-text outline-none placeholder:text-text-3 focus:border-action-text">
        <button type="submit" class=${buttonClass('outline', 'lg', 'w-full')} ?disabled=${this.busy.get()}>${this.busy.get() ? 'Working…' : 'Connect with bunker'}</button>
      </form>
      ${status ? html`<p class="mt-4 text-body-sm leading-[1.5] text-text-2" aria-live="polite">${status}</p>` : ''}
      ${error ? html`<p role="alert" class="mt-4 rounded-md bg-danger-tint px-4 py-3 text-body-sm leading-[1.5] text-danger">${error}</p>` : ''}
    `;
  }
}
AdminSignIn.register('admin-sign-in');
