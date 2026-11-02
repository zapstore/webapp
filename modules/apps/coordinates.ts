import { tagValue } from '#modules/apps/tags.ts';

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

/** Zapstore's publishing key until the catalog key rotates. */
export const zapstorePubkey = '78ce6faa72264387284e647ba6938995735ec8c7d5c5a65737e55130f026307d';

/**
 * Addresses for comments, zaps, and reports, one per known pubkey: the catalog key, the kind 32267
 * signer, the active C1 owner, and the pre-rotation Zapstore key. A repeated or malformed key is dropped.
 * See product/specs/catalog.md, Comments, zaps, and reports.
 */
export function appCoordinates(catalogPubkey: string, ident: string, listingPubkey: string, ownerPubkey = ''): string[] {
  const seen = new Set<string>();
  const coordinates: string[] = [];
  const add = (pubkey: string) => {
    const key = pubkey.trim().toLowerCase();
    if (!PUBKEY.test(key) || seen.has(key)) return;
    seen.add(key);
    coordinates.push(`32267:${key}:${ident}`);
  };
  add(catalogPubkey);
  add(listingPubkey);
  add(ownerPubkey);
  add(zapstorePubkey);
  return coordinates;
}

/**
 * The active C1 proof: the newest proof that is not revoked and has not
 * expired, a tie keeping the lowest event id. Its pubkey receives zaps; a
 * delegation tag is not a recipient. Null when none is active.
 */
export function activeProof(proofs: ProofCandidate[], now: number): ProofCandidate | null {
  const active = proofs.filter((proof) => {
    if (proof.tags.some((tag) => Array.isArray(tag) && tag[0] === 'revoked')) return false;
    const expiry = Number(tagValue(proof.tags, 'expiry'));
    return Number.isFinite(expiry) && expiry > now && PUBKEY.test(proof.pubkey.trim().toLowerCase());
  });
  active.sort((a, b) => b.createdAt - a.createdAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return active[0] ?? null;
}

/** The pubkey of the active C1 proof, or ''. */
export function proofOwner(proofs: ProofCandidate[], now: number): string {
  return activeProof(proofs, now)?.pubkey.trim().toLowerCase() ?? '';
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
