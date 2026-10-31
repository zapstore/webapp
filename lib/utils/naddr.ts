import { bech32Decode, npubDecode, npubEncode } from './npub.ts';

export interface Address {
  kind: number;
  pubkey: string;
  identifier: string;
}

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/** The type-length-value records of an `nprofile` or `naddr`, by type. */
function records(data: Uint8Array): Map<number, Uint8Array[]> {
  const out = new Map<number, Uint8Array[]>();
  for (let at = 0; at + 2 <= data.length;) {
    const type = data[at]!;
    const length = data[at + 1]!;
    if (at + 2 + length > data.length) break;
    out.set(type, [...(out.get(type) ?? []), data.slice(at + 2, at + 2 + length)]);
    at += 2 + length;
  }
  return out;
}

/** The address in an `naddr` of the given kind, or null when it is not one, does not decode, or is another kind. */
export function addressOf(raw: string, kind: number): Address | null {
  const decoded = bech32Decode(raw.trim().replace(/^nostr:/i, ''));
  if (decoded?.hrp !== 'naddr') return null;
  const found = records(decoded.data);
  const author = found.get(2)?.[0];
  const number = found.get(3)?.[0];
  if (!author || author.length !== 32 || !number || number.length !== 4) return null;
  const k = ((number[0]! << 24) | (number[1]! << 16) | (number[2]! << 8) | number[3]!) >>> 0;
  if (k !== kind) return null;
  const identifier = new TextDecoder().decode(found.get(0)?.[0] ?? new Uint8Array());
  return { kind, pubkey: hex(author), identifier };
}

/** The 64-hex pubkey in an `nprofile`, or '' when it is not one. */
export function nprofileKey(raw: string): string {
  const decoded = bech32Decode(raw.trim().replace(/^nostr:/i, ''));
  if (decoded?.hrp !== 'nprofile') return '';
  const key = records(decoded.data).get(0)?.[0];
  return key?.length === 32 ? hex(key) : '';
}

/**
 * Where a pasted `npub`, `nprofile`, `naddr` (a stack or an app), or link to our own site goes, or ''
 * when the text is an ordinary search.
 */
export function jumpTo(raw: string): string {
  const text = raw.trim().replace(/^nostr:/i, '');
  if (!text || /\s/.test(text)) return '';
  const own = /^https?:\/\/(?:www\.)?zapstore\.dev(\/(?:apps|stacks|profile)\/[^\s?#]+)/i.exec(text);
  if (own) return own[1]!.replace(/\/$/, '');
  const pubkey = npubDecode(text) || nprofileKey(text);
  if (pubkey) return `/profile/${npubEncode(pubkey)}`;
  const stack = addressOf(text, 30267);
  if (stack) return `/stacks/${npubEncode(stack.pubkey)}/${encodeURIComponent(stack.identifier)}`;
  const app = addressOf(text, 32267);
  return app ? `/apps/${encodeURIComponent(app.identifier)}` : '';
}
