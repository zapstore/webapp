// Plain helpers for reading comments and zap receipts. Browser-safe, so tests and pages can import them.

import { nprofileKey } from '../../lib/utils/naddr.ts';
import { npubDecode } from '../../lib/utils/npub.ts';
import type { ActivityItem, SearchHit, StackCard } from './types.ts';

const NOTE_MAX = 280;

/** The app id in a `32267:<pubkey>:<app-id>` coordinate. */
export function appOfCoordinate(coordinate: string): string {
  const [kind, pubkey, ...id] = coordinate.split(':');
  return kind === '32267' && pubkey && id.length ? id.join(':') : '';
}

/** The amount in a BOLT11 invoice's human-readable part, in whole sats. 0 when there is none or it is not an invoice. */
export function invoiceSats(invoice: string): number {
  const match = /^ln(?:bc|tbs|tb|bcrt)(\d+)([munp]?)1/i.exec(invoice.trim());
  if (!match) return 0;
  const value = Number(match[1]);
  const sats = { '': value * 1e8, m: value * 1e5, u: value * 1e2, n: value / 10, p: value / 1e4 }[match[2]!.toLowerCase() as '' | 'm' | 'u' | 'n' | 'p'];
  return Number.isFinite(sats) ? Math.floor(sats) : 0;
}

const ENTITY = /(?:nostr:)?((?:npub|nprofile|note|nevent|naddr)1[023456789acdefghjklmnpqrstuvwxyz]{20,})/g;

/** The pubkeys a note names with an `npub` or `nprofile`. */
export function mentionsIn(text: string): string[] {
  const out = new Set<string>();
  for (const match of text.matchAll(ENTITY)) {
    const pubkey = pubkeyOf(match[1]!);
    if (pubkey) out.add(pubkey);
  }
  return [...out];
}

function pubkeyOf(bech: string): string {
  return bech.startsWith('npub1') ? npubDecode(bech) : bech.startsWith('nprofile1') ? nprofileKey(bech) : '';
}

/**
 * A note on one flat line: whitespace collapsed, a mention as the name when the name is known, other long
 * Nostr entities cut short, and capped.
 */
export function notePreview(text: string, names: Record<string, string> = {}): string {
  const flat = text
    .replace(ENTITY, (_, bech: string) => {
      const name = names[pubkeyOf(bech)];
      return name ? name : `${bech.slice(0, 9)}…${bech.slice(-4)}`;
    })
    .replace(/\s+/g, ' ')
    .trim();
  return flat.length > NOTE_MAX ? `${flat.slice(0, NOTE_MAX - 1).trimEnd()}…` : flat;
}

/** A release row of the Releases list, as an entry the feed can mix in with comments, zaps and stacks. */
export function releaseItem(hit: SearchHit): ActivityItem[] {
  if (!hit.version || !hit.releasedAt) return [];
  return [{
    id: `release:${hit.ident}:${hit.version}`,
    createdAt: hit.releasedAt,
    app: { ident: hit.ident, name: hit.name, icon: hit.icon },
    who: { name: '', picture: '', npub: '' },
    text: '',
    sats: 0,
    release: { version: hit.version, summary: hit.summary, ...(hit.author ? { author: { name: hit.author.name, picture: hit.author.picture } } : {}) },
  }];
}

/** A stack its curator published or changed, as an entry. A stack always has an app, or it is not a card. */
export function stackItem(stack: StackCard): ActivityItem[] {
  const first = stack.apps[0];
  if (!first) return [];
  return [{
    id: stack.eventId,
    createdAt: stack.createdAt,
    app: first,
    who: stack.curator,
    text: '',
    sats: 0,
    stack: { name: stack.name, href: `/stacks/${stack.curator.npub}/${encodeURIComponent(stack.id)}`, apps: stack.apps, count: stack.count },
  }];
}
