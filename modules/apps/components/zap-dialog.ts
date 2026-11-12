import { WebComponent, html, signal } from '@webjsdev/core';
import { renderSVG } from 'uqr';
import { accountHint } from '#modules/admin/utils/account.ts';
import { icon } from '#lib/utils/icons.ts';
import { npubEncode, shortNpub } from '#lib/utils/npub.ts';
import { OVERLAY, OVERLAY_SCROLL, buttonClass, chipClass, closeButton } from '#lib/utils/ui.ts';
import { openSignIn } from '#modules/admin/components/sign-in-dialog.ts';
import { parseAnchor } from '#modules/apps/social-tags.ts';
import { compactSats, satsLabel } from '#modules/apps/utils/format.ts';
import type { PayParams } from '#modules/apps/utils/lnurl.ts';

export const ZAP_ID = 'zap-dialog';
/** The Android app's quick amounts, with its emoji, so a returning user finds the same sheet. */
const PRESETS: [string, number][] = [['🤙', 2100], ['💜', 10000], ['🤩', 21000], ['🏃', 42000], ['💯', 100000]];
/** A field as the app draws it: surface-1 on the sheet's surface-2, no edge. */
const FIELD = 'block w-full min-h-11 rounded-control bg-surface-1 px-3.5 py-2.5 text-body text-text outline-none placeholder:text-text-3 focus-visible:ring-2 focus-visible:ring-action-text/60';

type Step = 'form' | 'working' | 'invoice' | 'done';

/** Opens the zap dialog from the zap row. */
export function openZap(): void {
  (document.getElementById(ZAP_ID) as (HTMLElement & { showPopover?: () => void }) | null)?.showPopover?.();
}

/**
 * The zap dialog: an amount from presets or typed, an optional note, then Zap. The browser asks the publisher's Lightning
 * server for an invoice for a zap request signed by the signed-in key, or by a throwaway key for a guest, as Android and the old
 * site do. A WebLN wallet in the browser pays it at once. Otherwise the invoice shows as a QR code to copy or open in a
 * wallet, and the dialog notices the receipt by itself.
 */
class ZapDialog extends WebComponent({ anchor: String, payee: String, catalog: Boolean, name: String }) {
  private step = signal<Step>('form');
  private sats = signal(PRESETS[0]![1]);
  private customOn = signal(false);
  private custom = signal('');
  private who = signal('');
  private note = signal('');
  private error = signal('');
  private invoice = signal('');
  private guest = signal(true);
  private webln = signal(false);
  private limits = signal<{ min: number; max: number } | null>(null);
  private params: PayParams | null = null;
  private stopWatching: (() => void) | undefined;

  constructor() {
    super();
    this.anchor = '';
    this.payee = '';
    this.catalog = false;
    this.name = '';
  }

  private reset() {
    this.stopWatching?.();
    this.stopWatching = undefined;
    this.step.set('form');
    this.error.set('');
    this.invoice.set('');
  }

  private onToggle = (e: Event) => {
    if ((e as Event & { newState?: string }).newState === 'closed') {
      this.reset();
      return;
    }
    this.guest.set(accountHint() === '');
    // The dialog's code loads when the visitor first opens it, so the zap row costs nothing before.
    void this.limit();
  };

  /** The publisher's Lightning server, asked once for what it takes. */
  private async limit() {
    if (this.params || this.limits.get()) return;
    try {
      const zap = await import('../utils/zap.ts');
      this.webln.set(zap.hasWebLN());
      this.params = await zap.payRequest(await zap.lightningAddress(this.payee));
      this.limits.set(zap.satsRange(this.params));
      this.who.set(zap.payeeName(this.payee));
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Could not reach the Lightning server.');
    }
  }

  private amount(): number {
    return this.customOn.get() ? Math.floor(Number(this.custom.get().trim())) || 0 : this.sats.get();
  }

  /** Who the sats go to, named from their profile as the app names them. */
  private recipient(): string {
    if (this.who.get()) return this.who.get();
    try {
      return shortNpub(npubEncode(this.payee));
    } catch {
      return 'the publisher';
    }
  }

  private async send(e: Event) {
    e.preventDefault();
    const anchor = parseAnchor(this.anchor);
    const sats = this.amount();
    if (!anchor || this.step.get() !== 'form') return;
    this.error.set('');
    if (!Number.isFinite(sats) || sats < 1) return this.error.set('Choose an amount of at least 1 sat.');
    this.step.set('working');
    try {
      const zap = await import('../utils/zap.ts');
      if (!this.params) await this.limit();
      const params = this.params;
      if (!params) throw new zap.ZapError(this.error.get() || 'Could not reach the Lightning server.');
      const { min, max } = zap.satsRange(params);
      if (sats < min || sats > max) throw new zap.ZapError(`This Lightning server takes ${satsLabel(min)} to ${satsLabel(max)}.`);
      const made = await zap.zapInvoice(anchor, this.payee, params, sats, this.note.get());
      this.guest.set(made.guest);
      this.invoice.set(made.invoice);
      if (zap.hasWebLN()) {
        try {
          await zap.payWithWebLN(made.invoice);
          this.step.set('done');
          return;
        } catch (err) {
          // The wallet said no, or the visitor cancelled it. The invoice is still good, so offer it.
          this.error.set(err instanceof Error ? err.message : '');
        }
      }
      this.step.set('invoice');
      this.stopWatching = zap.watchReceipt(anchor, this.payee, made.invoice, () => {
        this.stopWatching?.();
        this.stopWatching = undefined;
        this.step.set('done');
      });
    } catch (err) {
      this.step.set('form');
      this.error.set(err instanceof Error ? err.message : 'The zap did not go through.');
    }
  }

  private amounts() {
    const on = this.customOn.get();
    const chip = (selected: boolean) => `cursor-pointer ${chipClass(selected)} ${selected ? '' : 'bg-surface-3! hover:bg-surface-4!'}`;
    return html`
      <fieldset class="grid gap-3">
        <legend class="sr-only">Amount in sats</legend>
        <div class="flex flex-wrap gap-2">
          ${PRESETS.map(([emoji, n]) => html`
            <button type="button" aria-pressed=${!on && this.sats.get() === n ? 'true' : 'false'} class=${chip(!on && this.sats.get() === n)}
              @click=${() => { this.customOn.set(false); this.sats.set(n); }}><span aria-hidden="true">${emoji}</span>${compactSats(n)}</button>`)}
          <button type="button" aria-pressed=${on ? 'true' : 'false'} class=${chip(on)}
            @click=${() => this.customOn.set(true)}><span aria-hidden="true">💎</span>${on && this.amount() > 0 ? compactSats(this.amount()) : 'Custom'}</button>
        </div>
        ${on ? html`<input type="text" inputmode="numeric" autocomplete="off" aria-label="Amount in sats" placeholder="Amount in sats" class=${FIELD} .value=${this.custom.get()}
          @input=${(e: Event) => { const el = e.target as HTMLInputElement; const digits = el.value.replace(/\D/g, ''); if (digits !== el.value) el.value = digits; this.custom.set(digits); }}>` : ''}
      </fieldset>`;
  }

  private body(step: Step) {
    const error = this.error.get();
    const limits = this.limits.get();
    const fail = error ? html`<p role="alert" class="rounded-control bg-danger-tint px-3.5 py-2.5 text-body-sm leading-[1.5] text-danger">${error}</p>` : '';
    if (step === 'done') {
      return html`
        <div class="grid gap-3">
          <p class="text-body leading-[1.5] text-text-2">Sent ${satsLabel(this.amount())} to ${this.recipient()}. Thank you!</p>
          <button type="button" class=${buttonClass('tonal', 'lg', 'w-full')} popovertarget=${ZAP_ID} popovertargetaction="hide">Close</button>
        </div>`;
    }
    if (step === 'invoice') {
      const invoice = this.invoice.get();
      const svg = renderSVG(`lightning:${invoice.toUpperCase()}`, { whiteColor: '#ffffff', blackColor: '#000000' });
      return html`
        <div class="grid gap-3">
          <p class="text-body leading-[1.5] text-text-2">Pay this invoice with a Lightning wallet. This sheet notices the zap by itself.</p>
          <img src=${`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} alt="Lightning invoice QR code" width="224" height="224" class="mx-auto size-56 rounded-lg bg-white [image-rendering:pixelated]">
          <p class="truncate rounded-control bg-surface-1 px-3.5 py-[11px] text-body-sm text-text-2" title=${invoice}>${invoice}</p>
          <copy-button value=${invoice} label="Copy invoice" class="block [&>button]:w-full"></copy-button>
          <a href=${`lightning:${invoice}`} class=${buttonClass('primary', 'lg', 'w-full')}>${icon('wallet', 'size-4')}Open in wallet</a>
          <p class="flex items-center gap-2 text-body-sm text-text-3" role="status"><span class="size-3.5 animate-spin rounded-full border-2 border-text-3 border-t-transparent"></span>Waiting for the payment…</p>
          ${fail}
        </div>`;
    }
    const working = step === 'working';
    return html`
      <form class="grid gap-3" @submit=${(e: Event) => this.send(e)}>
        ${this.guest.get() ? html`
          <div class="flex items-center gap-2">
            <p class="min-w-0 flex-1 text-body-sm leading-[1.5] text-text-3">Zapping anonymously. Sign in to zap with your identity.</p>
            <button type="button" class="shrink-0 cursor-pointer rounded-sm py-1 text-body-sm font-medium text-action-text hover:underline" @click=${() => openSignIn()}>Sign in</button>
          </div>` : ''}
        <p class="text-body leading-[1.5] text-text-2">${this.catalog
          ? `No developer has verified this app yet, so sats go to ${this.recipient()}, the catalog that brought it to you.`
          : `Sats go to ${this.recipient()}, the developer who signed the app’s certificate proof.`}</p>
        ${this.amounts()}
        <input type="text" maxlength="280" autocomplete="off" aria-label="Note (optional)" placeholder="Add a note (optional)" class=${FIELD} .value=${this.note.get()} @input=${(e: Event) => this.note.set((e.target as HTMLInputElement).value)}>
        ${limits ? html`<p class="text-caption leading-[1.5] text-text-3">This Lightning server takes ${satsLabel(limits.min)} to ${satsLabel(limits.max)}.</p>` : ''}
        ${fail}
        <button type="submit" class=${buttonClass('primary', 'lg', 'w-full')} ?disabled=${working || this.amount() < 1}>
          ${working ? 'Getting an invoice…' : html`${icon('zap', 'size-4 text-warning')}Zap ${compactSats(Math.max(this.amount(), 0))} sats`}
        </button>
      </form>`;
  }

  render() {
    if (!parseAnchor(this.anchor) || !this.payee) return html``;
    return html`
      <div id=${ZAP_ID} popover aria-labelledby="zap-heading" @toggle=${this.onToggle} class="w-[min(100%_-_24px,440px)] ${OVERLAY} rounded-[28px]! bg-surface-2!">
        ${closeButton(ZAP_ID, 'absolute top-3 right-3')}
        <div class="px-5 pt-5 pb-5 ${OVERLAY_SCROLL}">
          <h2 id="zap-heading" class="mb-3 pr-10 text-title-3">Zap ${this.name || 'this app'}</h2>
          ${this.body(this.step.get())}
        </div>
      </div>`;
  }
}
ZapDialog.register('zap-dialog');
