import { tagValue } from '#modules/apps/tags.ts';

/** Catalog key. It signs the indexer slot. */
export const CATALOG_PUBKEY = '78ce6faa72264387284e647ba6938995735ec8c7d5c5a65737e55130f026307d';

const PUBKEY = /^[0-9a-f]{64}$/;

export interface ProofCandidate {
  id: string;
  pubkey: string;
  createdAt: number;
  tags: unknown[];
}

export interface AssetCertificate {
  id: string;
  pubkey: string;
  cert: string;
  date: number;
}

/**
 * Addresses for one app. At most three: the catalog key, the latest listing
 * signer, and the delegate or else the C1 owner. Repeats are dropped.
 * See product/specs/catalog.md, Comments, zaps, and reports.
 */
export function appCoordinates(ident: string, pubkeys: string[]): string[] {
  const seen = new Set<string>();
  const coordinates: string[] = [];
  const add = (pubkey: string) => {
    const key = pubkey.trim().toLowerCase();
    if (!PUBKEY.test(key) || seen.has(key)) return;
    seen.add(key);
    coordinates.push(`32267:${key}:${ident}`);
  };
  add(CATALOG_PUBKEY);
  for (const pubkey of pubkeys) add(pubkey);
  return coordinates;
}

/**
 * The pubkey a client queries for the active proof: its delegate when that
 * tag is a pubkey, otherwise the proof owner. Newest active proof wins; a
 * tie keeps the lowest event id. A revocation or an expiry at or before now
 * is inactive.
 */
export function referencePubkey(proofs: ProofCandidate[], now: number): string {
  const active = proofs.filter((proof) => {
    if (proof.tags.some((tag) => Array.isArray(tag) && tag[0] === 'revoked')) return false;
    const expiry = Number(tagValue(proof.tags, 'expiry'));
    return Number.isFinite(expiry) && expiry > now;
  });
  active.sort((a, b) => b.createdAt - a.createdAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const best = active[0];
  if (!best) return '';
  const delegate = tagValue(best.tags, 'delegation').trim().toLowerCase();
  if (PUBKEY.test(delegate)) return delegate;
  const owner = best.pubkey.trim().toLowerCase();
  return PUBKEY.test(owner) ? owner : '';
}

/**
 * The indexer asset's certificate, or the earliest other asset when the
 * indexer has not published one.
 */
export function certificateHash(catalogPubkey: string, assets: AssetCertificate[]): string {
  const valid = assets.filter((asset) => PUBKEY.test(asset.cert.trim().toLowerCase()));
  const catalog = valid.filter((asset) => asset.pubkey.toLowerCase() === catalogPubkey.toLowerCase());
  const pool = catalog.length ? catalog : valid;
  const newestFirst = catalog.length > 0;
  pool.sort((a, b) => {
    const byDate = newestFirst ? b.date - a.date : a.date - b.date;
    if (byDate !== 0) return byDate;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  return pool[0]?.cert.trim().toLowerCase() ?? '';
}

/** Sum zap receipts that name the same app on more than one coordinate. */
export function rankedZapApps(rows: { address: string; n: number }[]): string[] {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const ident = row.address.split(':').slice(2).join(':');
    if (!ident || row.n <= 0) continue;
    totals.set(ident, (totals.get(ident) ?? 0) + row.n);
  }
  return [...totals.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([ident]) => ident);
}
