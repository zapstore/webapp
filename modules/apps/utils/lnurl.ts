// LNURL-pay for zaps (LUD-06, LUD-16, NIP-57), kept pure so tests can run it. The browser asks the payee's Lightning
// server, which must allow Nostr zaps, and checks every field before it trusts it.

import { invoiceSats } from '#modules/apps/activity.ts';

/** What a payee's Lightning server says it will take. Amounts are millisats. */
export interface PayParams {
  callback: string;
  minSendable: number;
  maxSendable: number;
  /** The key that signs the zap receipt. */
  nostrPubkey: string;
  commentAllowed: number;
}

/** A failure with a sentence for the person. */
export class ZapError extends Error {}

/** The well-known URL of a Lightning address, `name@domain`. Null when it is not one, or its host is not a public name. */
export function addressUrl(address: string): string | null {
  const match = /^([a-z0-9._+-]+)@([a-z0-9.-]+\.[a-z]{2,})$/i.exec(address.trim());
  if (!match) return null;
  const [, name, domain] = match;
  return `https://${domain!.toLowerCase()}/.well-known/lnurlp/${encodeURIComponent(name!.toLowerCase())}`;
}

/** Checks a server's pay request. Throws a {@link ZapError} saying what is wrong. */
export function payParams(body: unknown): PayParams {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  if (b.status === 'ERROR') throw new ZapError(typeof b.reason === 'string' && b.reason ? b.reason : 'The Lightning server refused.');
  if (b.tag !== 'payRequest') throw new ZapError('That is not a Lightning pay address.');
  if (b.allowsNostr !== true || typeof b.nostrPubkey !== 'string' || !/^[0-9a-f]{64}$/i.test(b.nostrPubkey)) {
    throw new ZapError('This Lightning server does not take Nostr zaps.');
  }
  const callback = typeof b.callback === 'string' ? b.callback : '';
  if (!callback.startsWith('https://')) throw new ZapError('The Lightning server gave an unsafe address.');
  const min = Number(b.minSendable);
  const max = Number(b.maxSendable);
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= 0 || min > max) throw new ZapError('The Lightning server gave no usable amounts.');
  return { callback, minSendable: Math.max(1000, min), maxSendable: max, nostrPubkey: b.nostrPubkey.toLowerCase(), commentAllowed: Number(b.commentAllowed) > 0 ? Number(b.commentAllowed) : 0 };
}

/** The sats a server accepts, rounded to whole sats inside its limits. */
export function satsRange(params: PayParams): { min: number; max: number } {
  return { min: Math.ceil(params.minSendable / 1000), max: Math.floor(params.maxSendable / 1000) };
}

/** The callback URL that asks for an invoice for `amountMsat`, carrying the signed zap request. */
export function invoiceUrl(params: PayParams, amountMsat: number, zapRequest: string): string {
  const url = new URL(params.callback);
  if (url.protocol !== 'https:') throw new ZapError('The Lightning server gave an unsafe address.');
  url.searchParams.set('amount', String(amountMsat));
  url.searchParams.set('nostr', zapRequest);
  return url.href;
}

/** The invoice a server sent back, once it is checked to be for exactly what was asked. */
export function checkedInvoice(body: unknown, amountMsat: number): string {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  if (b.status === 'ERROR') throw new ZapError(typeof b.reason === 'string' && b.reason ? b.reason : 'The Lightning server refused.');
  const pr = typeof b.pr === 'string' ? b.pr.trim().toLowerCase() : '';
  if (!pr.startsWith('ln')) throw new ZapError('The Lightning server sent no invoice.');
  if (invoiceSats(pr) !== Math.floor(amountMsat / 1000) || amountMsat % 1000 !== 0) throw new ZapError('The invoice is for a different amount than you chose. Nothing was paid.');
  return pr;
}
