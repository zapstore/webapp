import { WebComponent, html, signal } from '@webjsdev/core';
import { buttonClass } from '#lib/utils/ui.ts';
import { npubEncode } from '#lib/utils/npub.ts';
import { rememberAccount } from '../utils/account.ts';
import { RemoteSigner, parseBunkerURL } from '#lib/utils/nostr/nip46.ts';
import { connectSigner, extensionSigner, forgetSigner, rememberConnect, rememberExtension, signAs, type Signer } from '#lib/utils/nostr/signer.ts';

const SESSION_PATH = '/admin/api/session';
const CONNECT_MS = 8_000;

/**
 * Sign in with a NIP-07 browser extension, or by pasting a bunker:// link. Either way the browser signs one challenge:
 * the extension does it on the spot, a bunker over its relay.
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

  /** NIP-07: ask the extension for the key and a signature on the challenge. */
  private async withExtension() {
    if (this.busy.get()) return;
    this.error.set('');
    this.status.set('');
    const signer = extensionSigner();
    if (!signer) {
      this.error.set('No Nostr browser extension found. Install one such as nos2x or Alby, or use a bunker link.');
      return;
    }
    this.busy.set(true);
    this.status.set('Waiting for the extension to approve…');
    try {
      const user = await signer.getPublicKey();
      await this.signIn(signer, user);
      try {
        rememberExtension(user);
      } catch (err) {
        forgetSigner();
        throw err;
      }
      this.done(user);
    } catch (err) {
      this.status.set('');
      this.error.set(err instanceof Error && err.message ? err.message : 'The extension did not sign.');
    } finally {
      this.busy.set(false);
    }
  }

  private async withBunker(e: Event) {
    e.preventDefault();
    if (this.busy.get()) return;
    this.error.set('');
    this.status.set('');
    const raw = this.bunker.get().trim();
    if (!raw) {
      this.error.set('Paste a bunker:// link.');
      return;
    }
    const parsed = parseBunkerURL(raw);
    if (!parsed) {
      this.error.set('Use a bunker:// link with a ws:// or wss:// relay.');
      return;
    }
    const relay = parsed.relays[0];
    const label = relayLabel(relay);
    const remote = new RemoteSigner({ remote: parsed.remote, relays: parsed.relays });
    this.remote = remote;
    this.busy.set(true);
    this.status.set(`Connecting to ${label}…`);
    try {
      await within(remote.open(), CONNECT_MS, `No answer from ${label}.`);
      this.status.set(`Connected to ${label}. Waiting for the signer to approve…`);
      await remote.connectBunker(parsed.secret);
      const user = await remote.getPublicKey();
      this.status.set('Signing the sign-in challenge…');
      rememberConnect(remote.session(user));
      try {
        await this.signIn(connectSigner(remote), user);
      } catch (err) {
        forgetSigner();
        throw err;
      }
      this.done(user);
    } catch (err) {
      remote.close();
      if (this.remote === remote) this.remote = null;
      this.status.set('');
      this.error.set(failMessage(relay, err));
    } finally {
      this.busy.set(false);
    }
  }

  private async signIn(signer: Signer, user: string) {
    const res = await fetch('/admin/api/challenge', { cache: 'no-store' });
    if (!res.ok) throw new Error('Sign-in is not available right now.');
    const { challenge } = await res.json();
    const event = await signAs(signer, user, {
      kind: 27235,
      created_at: Math.floor(Date.now() / 1000),
      tags: [['u', `${location.origin}${SESSION_PATH}`], ['method', 'POST'], ['challenge', challenge]],
      content: '',
    });
    const reply = await fetch(SESSION_PATH, { method: 'POST', body: JSON.stringify(event), headers: { 'content-type': 'application/json' } });
    if (!reply.ok) {
      const body = await reply.json().catch(() => ({}));
      throw new Error(body.error || 'Sign-in failed.');
    }
  }

  private done(user: string) {
    const npub = npubEncode(user);
    rememberAccount(npub);
    location.assign('/apps');
  }

  render() {
    const error = this.error.get();
    const status = this.status.get();
    const bunker = this.bunker.get();
    return html`
      <button type="button" class=${buttonClass('primary', 'lg', 'w-full')} ?disabled=${this.busy.get()} @click=${() => this.withExtension()}>Sign in with browser extension</button>
      <p class="mt-1.5 text-caption leading-[1.45] text-text-3">Works with any NIP-07 extension, such as nos2x or Alby.</p>
      <div class="my-6 flex items-center gap-3 text-caption text-text-3" aria-hidden="true"><span class="h-px flex-1 bg-line"></span>or<span class="h-px flex-1 bg-line"></span></div>
      <form class="grid gap-3" @submit=${(e: Event) => this.withBunker(e)}>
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

function relayLabel(relay: string): string {
  try {
    const url = new URL(relay);
    return `${url.protocol}//${url.host}`;
  } catch {
    return relay;
  }
}

function failMessage(relay: string, err: unknown): string {
  const message = err instanceof Error ? err.message : String(err);
  if (message === 'cancelled' || message === 'closed') return '';
  if (message === 'Could not reach the signer relays') return `Could not reach ${relayLabel(relay)}.`;
  return message || `Could not reach ${relayLabel(relay)}.`;
}

function within(task: Promise<void>, ms: number, message: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    task.then(
      () => {
        clearTimeout(timer);
        resolve();
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}
