import { WebComponent, html, signal } from '@webjsdev/core';
import { icon } from '#lib/utils/icons.ts';
import { LINK, OVERLAY, OVERLAY_SCROLL, buttonClass, closeButton } from '#lib/utils/ui.ts';
import { SignInNeeded, pairedSigner, sendToCatalog } from '#modules/apps/utils/compose.ts';
import { accountHint } from '../utils/account.ts';
import { readDev, type Dev } from '../utils/app-dev.ts';
import { openSignIn } from './sign-in-dialog.ts';
import { PROOF_SECONDS, ProofError, parsePasted, proofMessage, proofTags, signCommand, verifyPasted } from '../utils/proof.ts';

type Route = 'zsp' | 'hand';
type Step = 'ready' | 'working' | 'done';

/** The command was made for one moment; a reload keeps it for this long, so the page can be reloaded without losing the work. */
const KEEP_SECONDS = 6 * 60 * 60;

/** Commands align in a real monospace face; the design's `font-mono` is the UI face. */
const CODE = '[font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace]';
const FIELD = 'block w-full rounded-control border border-line-strong bg-surface-1 px-3 text-body text-text outline-none placeholder:text-text-3 focus:border-action-text';

function stamp(cert: string, user: string): number {
  const key = `zapstore-c1:${cert}:${user}`;
  const now = Math.floor(Date.now() / 1000);
  try {
    const saved = Number(sessionStorage.getItem(key));
    if (saved && now - saved < KEEP_SECONDS) return saved;
    sessionStorage.setItem(key, String(now));
  } catch {
    // No storage: the command lasts until the page reloads.
  }
  return now;
}

function forget(cert: string, user: string): void {
  try {
    sessionStorage.removeItem(`zapstore-c1:${cert}:${user}`);
  } catch {
    // Nothing stored.
  }
}

/**
 * A NIP-C1 claim, made on the app's own page. The developer proves the app's signing certificate is theirs: with `zsp`, or by two
 * commands (keytool and openssl) that sign one message on their machine. They paste back the two public lines it prints; the browser
 * checks them the way the relay will, and the signed-in Nostr key signs the proof. No private key or keystore reaches this page.
 * It sits at the right of the app's head and shows only to a signed-in key: on an unclaimed app as Claim this app, on any app as
 * Renew proof to the key that owns the proof. A delegate sees nothing, and a claimed app shows it to its owner only (`claimed`).
 * With `inline` it is the same button inside the Unclaimed dialog: it opens the dialog of the one at the head of the page, and a
 * guest sees a button that opens sign-in instead.
 */
class ProofClaim extends WebComponent({ ident: String, name: String, claimed: Boolean, inline: Boolean }) {
  private dev = signal<Dev | null>(null);
  private route = signal<Route>('zsp');
  private step = signal<Step>('ready');
  private error = signal('');
  private paste = signal('');
  private made = signal(0);
  private user = signal('');
  private signedIn = signal(false);

  constructor() {
    super();
    this.ident = '';
    this.name = '';
    this.claimed = false;
    this.inline = false;
  }

  async connectedCallback() {
    super.connectedCallback();
    this.signedIn.set(accountHint() !== '');
    if (!this.ident || !accountHint()) return;
    const { data } = await readDev(this.ident);
    this.dev.set(data);
  }

  private dialogId() {
    return `claim-${this.ident.replace(/[^A-Za-z0-9_-]/g, '-')}`;
  }

  /** The command is made for the key that will sign, so the key is read before it is shown. */
  private onToggle = async (e: Event) => {
    if ((e as Event & { newState?: string }).newState === 'closed') {
      if (this.step.get() === 'done') location.reload();
      this.error.set('');
      return;
    }
    const dev = this.dev.get();
    if (!dev?.cert) return;
    const paired = await pairedSigner();
    if (!paired) {
      this.error.set(new SignInNeeded().message);
      return;
    }
    this.user.set(paired.user);
    this.made.set(stamp(dev.cert, paired.user));
  };

  private async verify(e: Event) {
    e.preventDefault();
    const dev = this.dev.get();
    const user = this.user.get();
    const made = this.made.get();
    if (!dev?.cert || !user || !made || this.step.get() !== 'ready') return;
    this.error.set('');
    this.step.set('working');
    try {
      const expiry = made + PROOF_SECONDS;
      const pasted = parsePasted(this.paste.get());
      await verifyPasted(pasted, dev.cert, proofMessage(made, expiry, user));
      const delegate = dev.proof?.role === 'Owner' ? dev.proof.other : '';
      await sendToCatalog({ kind: 30509, created_at: made, tags: proofTags(dev.cert, pasted, expiry, delegate), content: '' });
      forget(dev.cert, user);
      this.step.set('done');
    } catch (err) {
      this.step.set('ready');
      this.error.set(err instanceof ProofError || err instanceof Error ? err.message : 'The claim did not go through.');
    }
  }

  private tabs() {
    const tab = (route: Route, label: string) => html`
      <button type="button" role="tab" aria-selected=${this.route.get() === route ? 'true' : 'false'}
        class="h-9 cursor-pointer rounded-control px-3 text-body-sm font-semibold text-text-2 transition-colors duration-140 hover:text-text aria-selected:bg-surface-3 aria-selected:text-text"
        @click=${() => { this.route.set(route); this.error.set(''); }}>${label}</button>`;
    return html`<div role="tablist" class="mt-4 inline-flex gap-1 rounded-lg bg-surface-2 p-1">${tab('zsp', 'With zsp')}${tab('hand', 'Without zsp')}</div>`;
  }

  private withZsp(renew: boolean) {
    return html`
      <ol class="mt-4 grid list-decimal gap-3 pl-5 text-body-sm leading-[1.5] text-text-2 marker:text-text-3">
        <li>In your project folder, run <b class="font-semibold text-text">zsp</b>
          <span class="mt-1 block text-caption text-text-3">Needs 2.0.0 or later (<code class="${CODE}">zsp -v</code>). <a href="https://github.com/zapstore/zsp/releases" target="_blank" rel="noopener noreferrer" class=${LINK}>Get it here</a>.</span>
        </li>
        <li>Follow the wizard. It asks for your Android signing key and your Nostr key, then publishes the proof. Use the Nostr key you are signed in with here.</li>
        <li>${renew ? 'It renews the proof for two more years.' : 'When it finishes, reload this page.'}</li>
      </ol>
      <p class="mt-4 text-caption leading-[1.5] text-text-3">Run it yourself. Keep your keystore, its password, and your Nostr secret key away from agents, chats and this page.</p>`;
  }

  private byHand(cert: string) {
    const user = this.user.get();
    const made = this.made.get();
    if (!user || !made) return html`<p class="mt-4 text-body-sm text-text-2">${this.error.get() || 'Getting your key…'}</p>`;
    const message = proofMessage(made, made + PROOF_SECONDS, user);
    const command = signCommand(message);
    return html`
      <form @submit=${(e: Event) => this.verify(e)}>
        <ol class="mt-4 grid list-decimal gap-4 pl-5 text-body-sm leading-[1.5] text-text-2 marker:text-text-3">
          <li>Run this in a terminal on the machine with your keystore. Set <code class="${CODE} text-text">KEYSTORE</code> and <code class="${CODE} text-text">ALIAS</code> first. It needs Java’s <code class="${CODE} text-text">keytool</code> and <code class="${CODE} text-text">openssl</code>, and asks for your keystore password itself. Windows: use WSL or Git Bash.
            <div class="mt-2 grid gap-2">
              <pre class="max-h-60 overflow-auto rounded-md bg-surface-2 p-3 ${CODE} text-caption leading-[1.5] whitespace-pre text-text">${command}</pre>
              <div><copy-button value=${command} label="Copy commands"></copy-button></div>
            </div>
            <span class="mt-2 block text-caption text-text-3">It signs one sentence naming your Nostr key, valid for two years. The private key never leaves your machine, and the temporary copy is deleted.</span>
          </li>
          <li>Paste what it printed. It is two lines, <code class="${CODE} text-text">signature:</code> and <code class="${CODE} text-text">cert:</code>, and both are public.
            <textarea rows="4" spellcheck="false" autocomplete="off" placeholder=${'signature: …\ncert: …'} class="${FIELD} mt-2 py-2.5 ${CODE} text-caption leading-[1.5]" .value=${this.paste.get()}
              @input=${(e: Event) => this.paste.set((e.target as HTMLTextAreaElement).value)}></textarea>
          </li>
        </ol>
        <button type="submit" class=${buttonClass('primary', 'lg', 'mt-5 w-full')} ?disabled=${this.step.get() === 'working' || this.paste.get().trim() === ''}>
          ${this.step.get() === 'working' ? 'Checking and publishing…' : 'Check and publish the proof'}
        </button>
        <p class="mt-3 text-caption leading-[1.5] text-text-3">The proof is for certificate <span class="${CODE} break-all">${cert.slice(0, 16)}…</span>. Your signed-in key signs it.</p>
      </form>`;
  }

  private body(renew: boolean) {
    const dev = this.dev.get()!;
    if (this.step.get() === 'done') {
      return html`
        <div class="mt-6 grid justify-items-center gap-3 py-4 text-center">
          <span class="grid size-14 place-items-center rounded-full bg-success-tint text-success">${icon('check', 'size-7')}</span>
          <p class="text-title-4">${renew ? 'Proof renewed' : 'App claimed'}</p>
          <p class="text-body-sm text-text-2">The relay took your proof. The page shows it within minutes.</p>
          <button type="button" class=${buttonClass('tonal', 'md', 'mt-2')} popovertarget=${this.dialogId()} popovertargetaction="hide">Close</button>
        </div>`;
    }
    const error = this.error.get();
    return html`
      ${this.tabs()}
      ${this.route.get() === 'zsp' ? this.withZsp(renew) : this.byHand(dev.cert)}
      ${error && this.route.get() === 'hand' && this.user.get() ? html`<p role="alert" class="mt-3 rounded-md bg-danger-tint px-3 py-2 text-caption leading-[1.5] text-danger">${error}</p>` : ''}`;
  }

  render() {
    const dev = this.dev.get();
    if (this.inline && !this.signedIn.get()) {
      return html`<button type="button" class=${buttonClass('primary', 'sm')} @click=${() => openSignIn()}>${icon('key', 'size-4')}Sign in to claim</button>`;
    }
    // Guests and the public render see nothing, so the page is the same for everyone.
    if (!this.signedIn.get() || !dev?.cert) return html``;
    const renew = dev.proof?.role === 'Owner';
    // The delegate of the certificate cannot claim it, and a claimed app lets only its owner act.
    if (dev.proof?.role === 'Delegate' || (this.claimed && !renew)) return html``;
    const id = this.dialogId();
    const label = renew ? 'Renew proof' : 'Claim this app';
    if (this.inline) return html`<button type="button" popovertarget=${id} class=${buttonClass('primary', 'sm')}>${icon('key', 'size-4')}${label}</button>`;
    return html`
      <button type="button" popovertarget=${id} class=${buttonClass(renew ? 'tonal' : 'primary', 'sm')}>${icon('key', 'size-4')}${label}</button>
      <div id=${id} popover aria-labelledby=${`${id}-heading`} @toggle=${this.onToggle} class="w-[min(100%_-_24px,640px)] ${OVERLAY}">
        ${closeButton(id, 'absolute top-3 right-3')}
        <div class="p-5 md:p-6 ${OVERLAY_SCROLL}">
          <h2 id=${`${id}-heading`} class="pr-10 text-title-3">${renew ? 'Renew your claim' : `Claim ${this.name || 'this app'}`}</h2>
          <p class="mt-1 text-body-sm leading-[1.5] text-text-2">${renew ? 'Sign a new proof, valid for two more years.' : 'Cryptographically prove that you hold the key that signs this app. Your key stays on your machine.'}</p>
          ${this.body(renew)}
        </div>
      </div>`;
  }
}
ProofClaim.register('proof-claim');
