// Tags for what the browser writes about an app: a comment, a reply, a zap request. They match the Android app's
// `Social` (iolite) and product/specs/catalog.md, so a comment or zap written here reads the same on both.
// Pure, so tests and the browser import them alike.

export const APP_KIND = '32267';
const COMMENT_KIND = '1111';

/** The app a comment or zap is written on: `32267:<catalog-pubkey>:<app-id>`. */
export interface Anchor {
  coordinate: string;
  pubkey: string;
  appId: string;
}

/** What a reply answers. */
export interface CommentParent {
  id: string;
  pubkey: string;
}

/** Splits a write coordinate into its parts, or null when it is not one. */
export function parseAnchor(coordinate: string): Anchor | null {
  const [kind, pubkey, ...rest] = coordinate.split(':');
  const appId = rest.join(':');
  if (kind !== APP_KIND || !/^[0-9a-f]{64}$/.test(pubkey ?? '') || !appId) return null;
  return { coordinate, pubkey: pubkey!, appId };
}

/**
 * A NIP-22 comment. A top-level comment's parent is the app; a reply's parent is the comment it answers. The app id is
 * always in `i`, and a top-level comment names the version it was written on in `v`.
 */
export function commentTags(anchor: Anchor, parent?: CommentParent, version = ''): string[][] {
  const tags = [
    ['A', anchor.coordinate],
    ['K', APP_KIND],
    ['P', anchor.pubkey],
    ...(parent
      ? [['e', parent.id], ['k', COMMENT_KIND], ['p', parent.pubkey]]
      : [['a', anchor.coordinate], ['k', APP_KIND], ['p', anchor.pubkey]]),
    ['i', anchor.appId],
  ];
  if (!parent && version.trim()) tags.push(['v', version.trim()]);
  return tags;
}

/**
 * A NIP-57 zap request for the app. It carries the `a` tag only: the recipient's Lightning server writes the receipt.
 * `recipient` is the C1 owner or else the catalog key, and the receipt lands on `relays`.
 */
export function zapRequestTags(anchor: Anchor, recipient: string, amountMsat: number, relays: string[]): string[][] {
  if (!(amountMsat > 0)) throw new Error('amount must be positive');
  if (!relays.length) throw new Error('a zap request needs relays');
  return [['relays', ...relays], ['amount', String(amountMsat)], ['p', recipient], ['a', anchor.coordinate]];
}
