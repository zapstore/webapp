import { getProfileContent, normalizeURL, type NostrEvent } from '../../../lib/vendor/applesauce.browser.js';
import { CATALOG_RELAY_URL } from '#lib/links.ts';
import { finalizeEvent, randomSecret } from '#lib/utils/nostr/event.ts';
import { signAs } from '#lib/utils/nostr/signer.ts';
import { COMMENT_RELAYS, PROFILE_RELAYS } from '#modules/apps/relays.ts';
import { zapRequestTags, type Anchor } from '#modules/apps/social-tags.ts';
import { socialHub } from '#modules/apps/utils/social-hub.ts';
import { pairedSigner } from '#modules/apps/utils/compose.ts';
import { ZapError, addressUrl, checkedInvoice, invoiceUrl, payParams, satsRange, type PayParams } from '#modules/apps/utils/lnurl.ts';

export { ZapError, satsRange };
export type { PayParams };

/** Relays a zap receipt is asked to land on: the catalog relay, where the app's zaps are read, then a few the Android app reads. */
function receiptRelays(): string[] {
  return [...new Set([CATALOG_RELAY_URL, ...COMMENT_RELAYS.slice(0, 4)].map(normalizeURL))];
}

/** The payee's Lightning address from their kind 0, read from the page's store or else from the relays. */
export async function lightningAddress(payee: string): Promise<string> {
  const hub = socialHub();
  const read = () => {
    const profile = hub.store.getReplaceable(0, payee);
    return (profile ? getProfileContent(profile) : undefined)?.lud16?.trim() ?? '';
  };
  if (read()) return read();
  await hub.restore([{ kinds: [0], authors: [payee] }]);
  if (read()) return read();
  const urls = [...new Set([CATALOG_RELAY_URL, ...PROFILE_RELAYS].map(normalizeURL))];
  await new Promise<void>((resolve) => {
    const stop = hub.watch(urls, [{ kinds: [0], authors: [payee], limit: 1 }], {
      answered() {},
      done() {
        queueMicrotask(stop);
        resolve();
      },
    });
  });
  const address = read();
  if (!address) throw new ZapError('This app’s publisher has no Lightning address yet, so it cannot be zapped.');
  return address;
}

/** The payee's name from their kind 0 in the page's store, once it has been read. '' when it has none. */
export function payeeName(payee: string): string {
  const profile = socialHub().store.getReplaceable(0, payee);
  const content = profile ? getProfileContent(profile) : undefined;
  return content?.display_name?.trim() || content?.name?.trim() || '';
}

/** What the payee's Lightning server takes. */
export async function payRequest(address: string): Promise<PayParams> {
  const url = addressUrl(address);
  if (!url) throw new ZapError('The publisher’s Lightning address is not valid.');
  let body: unknown;
  try {
    const res = await fetch(url, { headers: { accept: 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!res.ok) throw new Error(String(res.status));
    body = await res.json();
  } catch {
    throw new ZapError('Could not reach the publisher’s Lightning server. Try again in a moment.');
  }
  return payParams(body);
}

export interface Zap {
  invoice: string;
  /** The key the zap is from: the signed-in key, or a throwaway one for a guest. */
  from: string;
  guest: boolean;
}

/**
 * Signs a zap request, with the signed-in key or a throwaway one for a guest, and asks the server for an invoice for it.
 * The invoice is checked to be for exactly `sats` before it is returned.
 */
export async function zapInvoice(anchor: Anchor, payee: string, params: PayParams, sats: number, note: string): Promise<Zap> {
  const amountMsat = sats * 1000;
  const template = {
    kind: 9734,
    created_at: Math.floor(Date.now() / 1000),
    tags: zapRequestTags(anchor, payee, amountMsat, receiptRelays()),
    content: note.trim().slice(0, 280),
  };
  const paired = await pairedSigner();
  let request: NostrEvent;
  if (paired) {
    try {
      request = await signAs(paired.signer, paired.user, template) as NostrEvent;
    } catch (err) {
      throw new ZapError(err instanceof Error && err.message ? `Could not sign: ${err.message}` : 'Signing was cancelled.');
    }
  } else {
    request = finalizeEvent(template, randomSecret()) as NostrEvent;
  }
  let body: unknown;
  try {
    const res = await fetch(invoiceUrl(params, amountMsat, JSON.stringify(request)), { headers: { accept: 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer' });
    body = await res.json();
  } catch {
    throw new ZapError('Could not get an invoice from the Lightning server. Try again in a moment.');
  }
  return { invoice: checkedInvoice(body, amountMsat), from: request.pubkey, guest: !paired };
}

interface WebLN {
  enable(): Promise<void>;
  sendPayment(invoice: string): Promise<unknown>;
}

/** True when the browser has a WebLN wallet, such as Alby. */
export function hasWebLN(): boolean {
  return Boolean((globalThis as { webln?: WebLN }).webln);
}

/** Pays with the browser's WebLN wallet. Throws when it refuses or is cancelled. */
export async function payWithWebLN(invoice: string): Promise<void> {
  const webln = (globalThis as { webln?: WebLN }).webln;
  if (!webln) throw new ZapError('No Lightning wallet in this browser.');
  try {
    await webln.enable();
    await webln.sendPayment(invoice);
  } catch (err) {
    throw new ZapError(err instanceof Error && err.message ? `The wallet did not pay: ${err.message}` : 'The wallet did not pay.');
  }
}

/**
 * Calls `onPaid` when the zap receipt for this invoice reaches the relays, which is how a payment made in another app
 * is noticed. The receipt shows in the zap row at once, since it goes into the page's store. Returns the way to stop.
 */
export function watchReceipt(anchor: Anchor, payee: string, invoice: string, onPaid: () => void): () => void {
  const hub = socialHub();
  const filters = [{ kinds: [9735], '#p': [payee], '#a': [anchor.coordinate], since: Math.floor(Date.now() / 1000) - 120 }];
  const check = () => {
    const paid = hub.store.getByFilters({ kinds: [9735] }).some((event) => event.tags.some((tag) => tag[0] === 'bolt11' && tag[1]?.toLowerCase() === invoice));
    if (paid) onPaid();
  };
  const stopListening = hub.listen(check);
  const stopWatching = hub.watch(receiptRelays(), filters, { answered() {}, done() {} });
  return () => {
    stopListening();
    stopWatching();
  };
}
